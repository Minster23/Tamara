import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { db, withImmediateTransaction } from '../db.js';
import {
  asMediaId,
  asPageId,
  createDefaultContent,
  createDefaultDecoration,
  extractPlainText,
  isPageContent,
  isPageDecoration,
  type JournalPage,
  type JournalPageSummary,
  type MediaAsset,
  type PageContent,
  type PageDecoration,
} from '../../shared/types.js';

interface PageRow {
  id: string;
  title: string;
  parent_id: string | null;
  is_favorite: number;
  journal_date: string | null;
  decoration_json: string;
  content_json: string;
  created_at: string;
  updated_at: string;
}

interface MediaRow {
  id: string;
  page_id: string | null;
  filename: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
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

function mapPageSummary(row: PageRow): JournalPageSummary {
  return {
    id: asPageId(row.id),
    title: row.title,
    parentId: row.parent_id ? asPageId(row.parent_id) : null,
    isFavorite: row.is_favorite === 1,
    journalDate: row.journal_date,
    decoration: JSON.parse(row.decoration_json) as PageDecoration,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapFullPage(row: PageRow, media: MediaAsset[]): JournalPage {
  return {
    ...mapPageSummary(row),
    content: JSON.parse(row.content_json) as PageContent,
    media,
  };
}

function sanitizeFtsQuery(raw: string): string {
  const tokens = raw
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/["'*^():-]/g, ''))
    .filter(Boolean);
  if (tokens.length === 0) return '';
  return tokens.map((t) => `"${t}"*`).join(' ');
}

export const pagesRouter = Router();

// GET /api/pages?q=search
pagesRouter.get('/', (req: Request, res: Response) => {
  const q = typeof req.query['q'] === 'string' ? req.query['q'] : '';
  const ftsQuery = sanitizeFtsQuery(q);

  try {
    let rows: PageRow[];
    if (ftsQuery) {
      rows = db
        .prepare(
          `SELECT p.id, p.title, p.parent_id, p.is_favorite, p.journal_date,
                  p.decoration_json, p.content_json, p.created_at, p.updated_at
           FROM pages p
           JOIN pages_fts fts ON fts.rowid = p.rowid
           WHERE pages_fts MATCH ?
           ORDER BY bm25(pages_fts), p.updated_at DESC`
        )
        .all(ftsQuery) as unknown as PageRow[];
    } else {
      rows = db
        .prepare(
          `SELECT id, title, parent_id, is_favorite, journal_date,
                  decoration_json, content_json, created_at, updated_at
           FROM pages
           ORDER BY is_favorite DESC, updated_at DESC`
        )
        .all() as unknown as PageRow[];
    }

    res.json({ pages: rows.map(mapPageSummary) });
  } catch (err) {
    console.error('Failed to list pages:', err);
    res.status(500).json({ error: 'Failed to list pages' });
  }
});

// POST /api/pages
pagesRouter.post('/', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const title =
    typeof body['title'] === 'string' && body['title'].trim()
      ? body['title'].trim()
      : 'Untitled';
  const parentId =
    typeof body['parentId'] === 'string' ? body['parentId'] : null;
  const journalDate =
    typeof body['journalDate'] === 'string'
      ? body['journalDate']
      : new Date().toISOString().slice(0, 10);

  const decoration =
    body['decoration'] !== undefined
      ? body['decoration']
      : createDefaultDecoration();
  if (!isPageDecoration(decoration)) {
    res.status(400).json({ error: 'Invalid decoration JSON format' });
    return;
  }

  const content =
    body['content'] !== undefined ? body['content'] : createDefaultContent();
  if (!isPageContent(content)) {
    res.status(400).json({ error: 'Invalid content JSON format' });
    return;
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const plainText = extractPlainText(content);

  try {
    withImmediateTransaction(() => {
      db.prepare(
        `INSERT INTO pages (
          id, title, parent_id, is_favorite, journal_date,
          decoration_json, content_json, plain_text, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        title,
        parentId,
        0,
        journalDate,
        JSON.stringify(decoration),
        JSON.stringify(content),
        plainText,
        now,
        now
      );
    });

    const created = db
      .prepare(
        `SELECT id, title, parent_id, is_favorite, journal_date,
                decoration_json, content_json, created_at, updated_at
         FROM pages WHERE id = ?`
      )
      .get(id) as unknown as PageRow;

    res.status(201).json({ page: mapFullPage(created, []) });
  } catch (err) {
    console.error('Failed to create page:', err);
    res.status(500).json({ error: 'Failed to create page' });
  }
});

// GET /api/pages/:id
pagesRouter.get('/:id', (req: Request, res: Response) => {
  const id = req.params['id'];
  if (!id) {
    res.status(400).json({ error: 'Missing page id' });
    return;
  }

  try {
    const row = db
      .prepare(
        `SELECT id, title, parent_id, is_favorite, journal_date,
                decoration_json, content_json, created_at, updated_at
         FROM pages WHERE id = ?`
      )
      .get(id) as unknown as PageRow | undefined;

    if (!row) {
      res.status(404).json({ error: 'Page not found' });
      return;
    }

    const mediaRows = db
      .prepare(
        `SELECT id, page_id, filename, storage_path, mime_type, size_bytes, created_at
         FROM media WHERE page_id = ? ORDER BY created_at DESC`
      )
      .all(id) as unknown as MediaRow[];

    res.json({ page: mapFullPage(row, mediaRows.map(mapMediaRow)) });
  } catch (err) {
    console.error('Failed to load page:', err);
    res.status(500).json({ error: 'Failed to load page' });
  }
});

// PUT /api/pages/:id
pagesRouter.put('/:id', (req: Request, res: Response) => {
  const id = req.params['id'];
  if (!id) {
    res.status(400).json({ error: 'Missing page id' });
    return;
  }

  const existing = db
    .prepare(
      `SELECT id, title, parent_id, is_favorite, journal_date,
              decoration_json, content_json, created_at, updated_at
       FROM pages WHERE id = ?`
    )
    .get(id) as unknown as PageRow | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Page not found' });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const title =
    typeof body['title'] === 'string' ? body['title'] : existing.title;
  const parentId =
    body['parentId'] === null
      ? null
      : typeof body['parentId'] === 'string'
        ? body['parentId']
        : existing.parent_id;
  const isFavorite =
    typeof body['isFavorite'] === 'boolean'
      ? body['isFavorite']
        ? 1
        : 0
      : existing.is_favorite;
  const journalDate =
    body['journalDate'] === null
      ? null
      : typeof body['journalDate'] === 'string'
        ? body['journalDate']
        : existing.journal_date;

  let decorationJson = existing.decoration_json;
  if (body['decoration'] !== undefined) {
    if (!isPageDecoration(body['decoration'])) {
      res.status(400).json({ error: 'Invalid decoration JSON format' });
      return;
    }
    decorationJson = JSON.stringify(body['decoration']);
  }

  let contentJson = existing.content_json;
  let plainText = extractPlainText(
    JSON.parse(existing.content_json) as PageContent
  );
  if (body['content'] !== undefined) {
    if (!isPageContent(body['content'])) {
      res.status(400).json({ error: 'Invalid content JSON format' });
      return;
    }
    contentJson = JSON.stringify(body['content']);
    plainText = extractPlainText(body['content']);
  }

  const now = new Date().toISOString();

  try {
    withImmediateTransaction(() => {
      db.prepare(
        `UPDATE pages
         SET title = ?, parent_id = ?, is_favorite = ?, journal_date = ?,
             decoration_json = ?, content_json = ?, plain_text = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        title,
        parentId,
        isFavorite,
        journalDate,
        decorationJson,
        contentJson,
        plainText,
        now,
        id
      );
    });

    const updated = db
      .prepare(
        `SELECT id, title, parent_id, is_favorite, journal_date,
                decoration_json, content_json, created_at, updated_at
         FROM pages WHERE id = ?`
      )
      .get(id) as unknown as PageRow;

    const mediaRows = db
      .prepare(
        `SELECT id, page_id, filename, storage_path, mime_type, size_bytes, created_at
         FROM media WHERE page_id = ? ORDER BY created_at DESC`
      )
      .all(id) as unknown as MediaRow[];

    res.json({ page: mapFullPage(updated, mediaRows.map(mapMediaRow)) });
  } catch (err) {
    console.error('Failed to update page:', err);
    res.status(500).json({ error: 'Failed to update page' });
  }
});

// DELETE /api/pages/:id
pagesRouter.delete('/:id', (req: Request, res: Response) => {
  const id = req.params['id'];
  if (!id) {
    res.status(400).json({ error: 'Missing page id' });
    return;
  }

  try {
    const info = withImmediateTransaction(() =>
      db.prepare('DELETE FROM pages WHERE id = ?').run(id)
    );

    if (info.changes === 0) {
      res.status(404).json({ error: 'Page not found' });
      return;
    }

    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Failed to delete page:', err);
    res.status(500).json({ error: 'Failed to delete page' });
  }
});
