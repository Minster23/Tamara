# ARCHITECTURE.md

## 1. High-Level Overview

**Tamara** is a fullstack single-user / local-first AI journaling application built with:

- **Frontend**: React 19 + React Router v7 + Vite + TypeScript + Tailwind CSS v4.
- **Backend**: Express + TypeScript running on Node.js 24 (`node:sqlite` `DatabaseSync`, SQLite 3.55+).
- **AI Integration**: Bring-your-own-key (**BYOK**) for **all providers** (Google Gemini, OpenAI, Anthropic Claude, OpenRouter, and Custom OpenAI-compatible endpoints) configured in a unified Gear Settings modal and stored locally in SQLite `settings`.
- **Persistence**:
  - Structured journal pages and decorations stored as **JSON** inside SQLite `STRICT` tables (`data/journal.db`).
  - Uploaded media files (cover images, inline journal photos, attachments) stored on disk at **`/media/<id>/<filename>`** and registered in the SQLite `media` table.

```mermaid
flowchart LR
    UI["Vite + React + Tailwind UI"] -->|"REST JSON (/api/pages)"| API["Express API Server"]
    UI -->|"Multipart Upload (/api/media/upload)"| API
    UI -->|"GET /media/:id/:file"| Static["Express Static /media"]
    API -->|"node:sqlite (WAL, STRICT, FTS5)"| DB[("data/journal.db")]
    API -->|"fs.writeFile / fs.rm"| Disk[("media/<id>/<file>")]
    Static --> Disk
```

## 2. SQLite Database Schema (`data/journal.db`)

Every connection initializes:
```sql
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA busy_timeout = 5000;
PRAGMA synchronous = NORMAL;
```

### 2.1 `pages` Table
Stores every journal page, its JSON block document, its JSON decoration config, and plain-text extract for FTS5 indexing.

```sql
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
```

### 2.2 `media` Table
Registers every uploaded file saved under `/media/<id>/`.

```sql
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
```

### 2.3 `settings` Table
Stores local app configuration such as the user's Gemini API key, selected Gemini model, and dashboard drag-and-drop widget order.

```sql
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;
```

### 2.4 `pages_fts` Full-Text Search Index
External-content FTS5 virtual table synced with `pages` via triggers:

```sql
CREATE VIRTUAL TABLE IF NOT EXISTS pages_fts USING fts5(
  title,
  plain_text,
  content='pages',
  content_rowid='rowid'
);
```
Synchronized with `AFTER INSERT`, `AFTER DELETE`, and `AFTER UPDATE` triggers on `pages`.

## 3. JSON Document & Decoration Format

Every page is persisted and exchanged in JSON with two structured JSON payloads:

### 3.1 `PageDecoration` (`decoration_json`)
```json
{
  "icon": "📓",
  "cover": {
    "type": "gradient",
    "value": "from-amber-200 via-rose-200 to-indigo-200"
  },
  "font": "serif",
  "width": "standard",
  "theme": "warm-paper",
  "mood": "calm",
  "tags": ["daily", "reflection"]
}
```
- `cover.type`: `"none" | "gradient" | "solid" | "image"` (when `"image"`, `value` is `/media/<id>/<filename>` and `mediaId` links to `media.id`).
- `font`: `"sans" | "serif" | "mono"`.
- `width`: `"standard" | "wide"`.
- `theme`: 15 curated single-palette themes — 10 light (`"default"`, `"warm-paper"`, `"sage"`, `"lavender"`, `"sandstone"`, `"moss"`, `"ocean"`, `"terracotta"`, `"newsprint"`, `"nordic"`) and 5 dark (`"midnight"`, `"charcoal"`, `"forest-night"`, `"espresso"`, `"abyss"`).

### 3.3 Responsive Viewport Schema (`ResponsiveLayoutSchema`)
Tamara resolves viewport width dynamically into 3 distinct layout modes (`data-viewport="phone|tablet|desktop"`):
- **`phone` (`<= 639px`)**: Slide-over sidebar drawer, full-screen style sheet & settings modal, 1-column Kanban & stacked Gantt rows, compact top bar + 5-action bottom navigation bar (44px+ touch targets).
- **`tablet` (`640px – 1023px`)**: Collapsible overlay sidebar & overlay right style drawer, 2-column Kanban reflow, side-by-side Gantt timeline, medium `px-8` margins.
- **`desktop` (`>= 1024px`)**: Pinned side-by-side sidebar, docked right style panel, 3-column Kanban, full top bar + ancestor breadcrumbs, `px-12` margins.

### 3.2 `PageContent` (`content_json`)
```json
{
  "version": 1,
  "blocks": [
    {
      "id": "blk_...",
      "type": "heading_1",
      "text": "Morning Reflections",
      "style": { "color": "default", "background": "none" }
    },
    {
      "id": "blk_...",
      "type": "todo",
      "text": "Write daily gratitude list",
      "checked": true
    },
    {
      "id": "blk_...",
      "type": "callout",
      "icon": "✨",
      "text": "Remember to take a walk outside.",
      "style": { "color": "default", "background": "amber" }
    },
    {
      "id": "blk_...",
      "type": "image",
      "mediaId": "550e8400-e29b-41d4-a716-446655440000",
      "url": "/media/550e8400-e29b-41d4-a716-446655440000/sunset.jpg",
      "caption": "Evening sky from the balcony"
    }
  ]
}
```

## 4. Media Storage Architecture (`/media/<id>/`)

1. Client uploads a file via `POST /api/media/upload` (`multipart/form-data` with fields `file` and optional `pageId`).
2. Server generates `id = crypto.randomUUID()`.
3. Server sanitizes the original filename (stripping path segments and unsafe characters, preserving extension).
4. Server creates `<project_root>/media/<id>/` and writes the file to `<project_root>/media/<id>/<filename>`.
5. Server registers `storage_path = "/media/<id>/<filename>"` in the SQLite `media` table inside a `BEGIN IMMEDIATE` transaction. If the DB insert fails, the written directory is removed so disk and SQLite never drift.
6. Express serves `<project_root>/media` at `/media`, making every asset directly accessible at `/media/<id>/<filename>`.
7. Vite dev server proxies `/api` and `/media` to the Express backend (`http://localhost:3001`).

## 5. REST API Contract

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check + SQLite version |
| `GET` | `/api/pages` | List all pages (metadata + decoration). Supports `?q=<search>` via FTS5 |
| `POST` | `/api/pages` | Create a new page with default or custom JSON content & decoration |
| `GET` | `/api/pages/:id` | Fetch full page including parsed `content` JSON, `decoration` JSON, and linked `media` |
| `PUT` | `/api/pages/:id` | Update page title, `journalDate`, `isFavorite`, `decoration`, and `content` JSON |
| `DELETE` | `/api/pages/:id` | Delete a page |
| `POST` | `/api/media/upload` | Upload media file to `/media/<id>/<filename>` and register in SQLite |
| `GET` | `/api/media` | List registered media records (optional `?pageId=<id>`) |
| `DELETE` | `/api/media/:id` | Delete media record from SQLite and remove `/media/<id>/` from disk |
| `GET` | `/api/ai/config` | Check BYOK AI configuration status for active or `?provider=` (masked key, model, base URL) |
| `PUT` | `/api/ai/config` | Save or clear BYOK provider key, model, and base URL |
| `POST` | `/api/ai/generate` | Run AI journaling actions (`continue`, `reflect`, `summarize`, `polish`, `custom`) via active BYOK provider |
| `GET` | `/api/settings/preferences` | Load default page preferences (`defaultTheme`, `defaultFont`, `defaultWidth`) |
| `PUT` | `/api/settings/preferences` | Save default page preferences |

## 6. Page-in-Page Routing, Unified Settings Modal & Productivity Widgets

- **Routes (`react-router-dom`)**:
  - `/` — Redirects to the active/first root page (`/page/:id`).
  - `/page/:pageId` — **Journal Page Editor** supporting nested sub-pages (`parent_id`), clickable ancestor breadcrumbs, inline `subpage` blocks, and a hierarchical sidebar page tree.
- **Unified Settings Modal**: Clicking any **Gear** icon opens `SettingsModal.tsx` with **AI Providers (BYOK)**, **Preferences**, and **Media Library** tabs.
- **In-Page Productivity Widgets**: `Kanban` (drag-and-drop cards across columns), `Timeline` (dated milestones with status cycle), and `Gantt` (visual date-scaled schedule & progress bars) — all draggable blocks persisted as JSON inside `pages.content_json`.

## 6. Frontend Data Flow

- **Page List & Search**: Loaded from `GET /api/pages`; search input queries `/api/pages?q=...` (FTS5).
- **Active Page & Autosave**: Editing title, blocks, or decorations updates local React state immediately for zero-lag typing and triggers a debounced (500ms) `PUT /api/pages/:id` save with a live save-status indicator (`Saved` / `Saving...` / `Error`).
- **JSON Inspector & Export**: Users can inspect the exact JSON persisted in SQLite, copy it, or download it as `<slug>.json`.
- **Media Gallery / Upload**: Uploading a cover image or image block posts to `/api/media/upload`, receives `{ id, storagePath }`, and stores the `/media/<id>/<filename>` URL inside the page's JSON.
