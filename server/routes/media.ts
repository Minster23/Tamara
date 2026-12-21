import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { Router, type Request, type Response } from 'express';
import { db, MEDIA_DIR, withImmediateTransaction } from '../db.js';
import { asMediaId, asPageId, type MediaAsset } from '../../shared/types.js';

interface MediaRow {
  id: string;
  page_id: string | null;
  filename: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

const ALLOWED_MIME_PREFIXES = ['image/', 'audio/', 'video/'] as const;
const ALLOWED_EXACT_MIMES = new Set(['application/pdf']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB
  },
  fileFilter: (_req, file, cb) => {
    const allowed =
      ALLOWED_MIME_PREFIXES.some((prefix) => file.mimetype.startsWith(prefix)) ||
      ALLOWED_EXACT_MIMES.has(file.mimetype);
    if (!allowed) {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
      return;
    }
    cb(null, true);
  },
});

function sanitizeFilename(originalName: string): string {
  const base = path.basename(originalName);
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '');
  return cleaned || 'upload.bin';
}

function mapMediaRow(row: MediaRow): MediaAsset {
  return {
    id: asMediaId(row.id),
    pageId: row.page_id ? asPageId(row.page_id) : null,
    filename: row.filename,
    storagePath: row.storage_path,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
  };
}

export const mediaRouter = Router();

// POST /api/media/upload
// Saves file to <project_root>/media/<id>/<filename> and registers /media/<id>/<filename> in SQLite
mediaRouter.post(
  '/upload',
  upload.single('file'),
  async (req: Request, res: Response) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const rawPageId =
      typeof req.body?.['pageId'] === 'string' && req.body['pageId'].trim()
        ? req.body['pageId'].trim()
        : null;

    const mediaId = crypto.randomUUID();
    const filename = sanitizeFilename(file.originalname);
    const assetDir = path.join(MEDIA_DIR, mediaId);
    const diskPath = path.join(assetDir, filename);
    const storagePath = `/media/${mediaId}/${filename}`;
    const now = new Date().toISOString();

    try {
      await fs.mkdir(assetDir, { recursive: true });
      await fs.writeFile(diskPath, file.buffer);

      try {
        withImmediateTransaction(() => {
          db.prepare(
            `INSERT INTO media (
              id, page_id, filename, storage_path, mime_type, size_bytes, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).run(
            mediaId,
            rawPageId,
            filename,
            storagePath,
            file.mimetype,
            file.size,
            now
          );
        });
      } catch (dbErr) {
        // Keep disk and SQLite consistent if DB insert fails
        await fs.rm(assetDir, { recursive: true, force: true });
        throw dbErr;
      }

      const asset: MediaAsset = {
        id: asMediaId(mediaId),
        pageId: rawPageId ? asPageId(rawPageId) : null,
        filename,
        storagePath,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        createdAt: now,
      };

      res.status(201).json({ media: asset });
    } catch (err) {
      console.error('Failed to upload media:', err);
      res.status(500).json({ error: 'Failed to save media file' });
    }
  }
);

// GET /api/media?pageId=...
mediaRouter.get('/', (req: Request, res: Response) => {
  const pageId =
    typeof req.query['pageId'] === 'string' ? req.query['pageId'] : null;

  try {
    const rows = pageId
      ? (db
          .prepare(
            `SELECT id, page_id, filename, storage_path, mime_type, size_bytes, created_at
             FROM media WHERE page_id = ? ORDER BY created_at DESC`
          )
          .all(pageId) as unknown as MediaRow[])
      : (db
          .prepare(
            `SELECT id, page_id, filename, storage_path, mime_type, size_bytes, created_at
             FROM media ORDER BY created_at DESC`
          )
          .all() as unknown as MediaRow[]);

    res.json({ media: rows.map(mapMediaRow) });
  } catch (err) {
    console.error('Failed to list media:', err);
    res.status(500).json({ error: 'Failed to list media' });
  }
});

// DELETE /api/media/:id
mediaRouter.delete('/:id', async (req: Request, res: Response) => {
  const id = req.params['id'];
  if (!id) {
    res.status(400).json({ error: 'Missing media id' });
    return;
  }

  try {
    const existing = db
      .prepare('SELECT id FROM media WHERE id = ?')
      .get(id) as { id: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Media not found' });
      return;
    }

    withImmediateTransaction(() => {
      db.prepare('DELETE FROM media WHERE id = ?').run(id);
    });

    const assetDir = path.join(MEDIA_DIR, path.basename(id));
    await fs.rm(assetDir, { recursive: true, force: true });

    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Failed to delete media:', err);
    res.status(500).json({ error: 'Failed to delete media' });
  }
});
