# AGENT.md

This document defines the rules, context, and operational conventions for AI coding agents working on **Tamara**, a fullstack AI-powered Notion-like journaling web application.

## 1. Project Summary

- **Goal**: A local-first, fullstack Notion-like journaling app (**Tamara**) where users can create, nest (page-in-page), decorate, and drag-and-drop rich blocks and productivity widgets (**Kanban**, **Timeline**, **Gantt**), connect **any AI provider (BYOK)** — Google Gemini, OpenAI, Anthropic Claude, OpenRouter, or Custom OpenAI-compatible endpoints — from a unified Gear Settings modal, persist page data as JSON in SQLite, and upload media stored on disk under `/media/<id>/` with paths registered in SQLite.
- **Frontend**: Vite + React 19 + React Router v7 + TypeScript + Tailwind CSS v4 (`src/`).
- **Backend**: Node.js (v24+) + Express + TypeScript + built-in `node:sqlite` (`server/`).
- **Shared Contracts**: Strict TypeScript types and runtime guards shared between frontend and backend (`shared/`).
- **Database**: SQLite 3.55+ stored at `data/journal.db` (outside any publicly served directory).
- **Media Storage**: Files saved under `media/<id>/<filename>` and served at `/media/<id>/<filename>`, with metadata and paths registered in the `media` SQLite table.

## 2. Core Invariants (Must Never Be Violated)

### SQLite Rules
1. **Per-connection pragmas**: Always execute `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`, `PRAGMA busy_timeout = 5000`, and `PRAGMA synchronous = NORMAL` when opening the database.
2. **STRICT tables & constraints**: All tables must use `STRICT` and enforce invariants with `CHECK` constraints (including `CHECK (json_valid(content_json))` and `CHECK (json_valid(decoration_json))`).
3. **Parameterized queries only**: Never build SQL strings with user input concatenation. Always use `?` or named parameter bindings.
4. **Explicit write transactions**: Use `BEGIN IMMEDIATE` for multi-statement writes to prevent `SQLITE_BUSY` upgrade failures.
5. **FTS5 synchronization**: Keep `pages_fts` synchronized via triggers and run an initial rebuild if attaching to pre-existing data.
6. **Database location**: Never store `journal.db` (or WAL/SHM files) inside `public/`, `dist/`, or `media/`.

### TypeScript Rules
1. **Strict mode**: `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, `isolatedModules: true`.
2. **No `any` and no `enum`**: Use `unknown` with type guards and `as const` objects instead of `enum`.
3. **Branded IDs**: Use branded types (`PageId`, `BlockId`, `MediaId`) across domain boundaries to avoid ID mix-ups.
4. **Discriminated unions**: Model all editor blocks and API states as discriminated unions with exhaustive `switch` checks.
5. **Type-only imports**: Use `import type { ... }` for types.

### AI & Security Rules
1. Never return the raw Gemini API key from `/api/ai/config`; always return a masked preview (`maskedKey`).
2. Store user API keys and widget layout preferences in the `settings` SQLite `STRICT` table (`data/journal.db`), which is gitignored.

### Media Storage Rules
1. Every uploaded media asset receives a unique `MediaId` (UUID v4).
2. Files are written to `<project_root>/media/<id>/<sanitized_filename>` (ensuring no path traversal).
3. Every saved file must be registered in the SQLite `media` table with `storage_path` (`/media/<id>/<filename>`), `mime_type`, `size_bytes`, and optional `page_id`.
4. Deleting a media record must also clean up its `<project_root>/media/<id>/` directory on disk.

## 3. Directory Layout

```text
.
├── AGENT.md              # Agent operating rules (this file)
├── ARCHITECTURE.md       # System architecture, schema, API, and data flow
├── CODE.md               # Codebase map, conventions, and extension points
├── package.json          # Workspace scripts and dependencies
├── tsconfig.json         # Root/frontend TypeScript configuration
├── tsconfig.server.json  # Server TypeScript configuration
├── vite.config.ts        # Vite + React + Tailwind CSS + API/media proxy config
├── data/                 # SQLite database files (gitignored)
│   └── journal.db
├── media/                # Uploaded media files organized by media ID
│   └── <id>/<filename>
├── shared/               # Shared domain types, JSON schemas, and guards
│   └── types.ts
├── server/               # Express API + SQLite repository + media handler
│   ├── index.ts
│   ├── db.ts
│   ├── routes/
│   │   ├── pages.ts
│   │   └── media.ts
│   └── utils/
│       └── validation.ts
└── src/                  # React + Tailwind frontend
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── api/
    │   └── client.ts
    └── components/
        ├── Sidebar.tsx
        ├── PageHeader.tsx
        ├── DecorationPanel.tsx
        ├── BlockEditor.tsx
        ├── BlockItem.tsx
        └── JsonInspectorModal.tsx
```

## 4. Standard Commands

- `npm run dev` — Run Vite frontend dev server and Express backend concurrently.
- `npm run dev:client` — Run Vite dev server only (`http://localhost:5173`).
- `npm run dev:server` — Run Express API server only (`http://localhost:3001`).
- `npm run typecheck` — Run `tsc --noEmit` for both client and server configs.
- `npm run build` — Build frontend (`dist/`) and compile server (`dist-server/`).
- `npm run start` — Serve production build + API + `/media/` from Express.

## 5. Verification Checklist

Before considering any change complete:
1. Run `npm run typecheck` and confirm zero errors.
2. Run `npm run build` and confirm clean client + server builds.
3. Verify SQLite integrity (`PRAGMA foreign_key_check`, `PRAGMA integrity_check`).
4. Test CRUD on `/api/pages`, JSON persistence/retrieval, FTS5 search, and `/api/media/upload` saving to `/media/<id>/` and registering in SQLite.
