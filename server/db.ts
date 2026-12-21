import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import {
  asBlockId,
  extractPlainText,
  type PageContent,
  type PageDecoration,
} from '../shared/types.js';

export const PROJECT_ROOT = process.cwd();
export const DATA_DIR = process.env['TAMARA_DATA_DIR']
  ? path.resolve(process.env['TAMARA_DATA_DIR'])
  : path.join(PROJECT_ROOT, 'data');
export const DB_PATH = path.join(DATA_DIR, 'journal.db');
export const MEDIA_DIR = process.env['TAMARA_MEDIA_DIR']
  ? path.resolve(process.env['TAMARA_MEDIA_DIR'])
  : path.join(PROJECT_ROOT, 'media');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(MEDIA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

// Mandatory per-connection PRAGMAs per sqlite-development guidelines
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 5000;');
db.exec('PRAGMA synchronous = NORMAL;');

export function withImmediateTransaction<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS pages (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT 'Untitled',
      parent_id TEXT REFERENCES pages(id) ON DELETE SET NULL,
      is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
      journal_date TEXT,
      decoration_json TEXT NOT NULL CHECK (json_valid(decoration_json)),
      content_json TEXT NOT NULL CHECK (json_valid(content_json)),
      plain_text TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    ) STRICT;

    CREATE INDEX IF NOT EXISTS idx_pages_updated_at ON pages(updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_pages_parent_id ON pages(parent_id);
    CREATE INDEX IF NOT EXISTS idx_pages_journal_date ON pages(journal_date);

    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      page_id TEXT REFERENCES pages(id) ON DELETE SET NULL,
      filename TEXT NOT NULL,
      storage_path TEXT NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
      created_at TEXT NOT NULL
    ) STRICT;

    CREATE INDEX IF NOT EXISTS idx_media_page_id ON media(page_id);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    ) STRICT;

    CREATE VIRTUAL TABLE IF NOT EXISTS pages_fts USING fts5(
      title,
      plain_text,
      content='pages',
      content_rowid='rowid'
    );

    CREATE TRIGGER IF NOT EXISTS pages_ai AFTER INSERT ON pages BEGIN
      INSERT INTO pages_fts(rowid, title, plain_text)
      VALUES (new.rowid, new.title, new.plain_text);
    END;

    CREATE TRIGGER IF NOT EXISTS pages_ad AFTER DELETE ON pages BEGIN
      INSERT INTO pages_fts(pages_fts, rowid, title, plain_text)
      VALUES ('delete', old.rowid, old.title, old.plain_text);
    END;

    CREATE TRIGGER IF NOT EXISTS pages_au AFTER UPDATE ON pages BEGIN
      INSERT INTO pages_fts(pages_fts, rowid, title, plain_text)
      VALUES ('delete', old.rowid, old.title, old.plain_text);
      INSERT INTO pages_fts(rowid, title, plain_text)
      VALUES (new.rowid, new.title, new.plain_text);
    END;
  `);

  seedWelcomePageIfEmpty();
}

function seedWelcomePageIfEmpty(): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM pages').get() as
    | { count: number }
    | undefined;
  if (row && row.count > 0) return;

  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const id = crypto.randomUUID();

  const decoration: PageDecoration = {
    icon: '🌿',
    cover: {
      type: 'gradient',
      value: 'from-amber-100 via-rose-100 to-indigo-100',
    },
    font: 'serif',
    width: 'standard',
    theme: 'warm-paper',
    mood: 'calm',
    tags: ['welcome', 'journal', 'daily'],
  };

  const content: PageContent = {
    version: 1,
    blocks: [
      {
        id: asBlockId('blk_welcome_1'),
        type: 'callout',
        icon: '✨',
        text: 'Welcome to Tamara — your local-first AI journaling workspace! Every page and decoration is saved as JSON in SQLite, media lives in /media/<id>/, and you can drag-and-drop any block or dashboard widget.',
        style: { color: 'default', background: 'amber' },
      },
      {
        id: asBlockId('blk_welcome_2'),
        type: 'heading_2',
        text: 'What you can do here',
        style: { color: 'default', background: 'none' },
      },
      {
        id: asBlockId('blk_welcome_3'),
        type: 'todo',
        text: 'Click "Decorate" in the top bar to customize theme, cover, font, mood, and tags',
        checked: false,
        style: { color: 'default', background: 'none' },
      },
      {
        id: asBlockId('blk_welcome_4'),
        type: 'todo',
        text: 'Type "/" in any block to open the Notion-style slash command menu',
        checked: false,
        style: { color: 'default', background: 'none' },
      },
      {
        id: asBlockId('blk_welcome_5'),
        type: 'todo',
        text: 'Add an Image block or upload a Cover to save media to /media/<id>/ and register it in SQLite',
        checked: false,
        style: { color: 'default', background: 'none' },
      },
      {
        id: asBlockId('blk_welcome_6'),
        type: 'quote',
        text: 'Writing is the painting of the voice.',
        style: { color: 'brown', background: 'none' },
      },
      {
        id: asBlockId('blk_welcome_7'),
        type: 'paragraph',
        text: 'Start journaling below, or click "JSON" in the top bar to inspect the exact JSON persisted in SQLite.',
        style: { color: 'default', background: 'none' },
      },
    ],
  };

  withImmediateTransaction(() => {
    db.prepare(
      `INSERT INTO pages (
        id, title, parent_id, is_favorite, journal_date,
        decoration_json, content_json, plain_text, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      'Welcome to Tamara',
      null,
      1,
      today,
      JSON.stringify(decoration),
      JSON.stringify(content),
      extractPlainText(content),
      now,
      now
    );
  });
}

export function getSqliteVersion(): string {
  const row = db.prepare('SELECT sqlite_version() AS version').get() as
    | { version: string }
    | undefined;
  return row?.version ?? 'unknown';
}

export function getSetting(key: string): string | null {
  const row = db
    .prepare('SELECT value FROM settings WHERE key = ?')
    .get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  const now = new Date().toISOString();
  withImmediateTransaction(() => {
    db.prepare(
      `INSERT INTO settings (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    ).run(key, value, now);
  });
}

export function deleteSetting(key: string): void {
  withImmediateTransaction(() => {
    db.prepare('DELETE FROM settings WHERE key = ?').run(key);
  });
}
