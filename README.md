# Tamara

**Tamara** is a local-first, AI-powered Notion-like journaling and productivity workspace built with **Vite + React + Tailwind CSS + TypeScript** and **Express + SQLite (`node:sqlite`)**.

Every journal page and its visual decoration are stored as structured **JSON** in SQLite (`STRICT` tables, WAL mode, FTS5 full-text search), and all uploaded media files are stored locally under `/media/<id>/` with their paths registered in SQLite.

---

## Features

- **Rich Block Editor & Drag-and-Drop**:
  - Slash commands (`/`) and quick-insert bar for paragraphs, headings (`H1`–`H3`), bulleted & numbered lists, checklists, quotes, callouts, code blocks, images, and dividers.
  - Drag any block by its left grip handle to reorder, or style individual blocks with text and highlight colors.
  - Built-in **JSON Inspector** to view, copy, or export any page as `.json`.
- **Page Decoration Studio**:
  - Customize paper themes (*Clean White*, *Warm Paper*, *Sage Garden*, *Lavender Mist*, *Midnight Ink*), typography (*Sans*, *Serif*, *Mono*), page width (*Standard* / *Wide*), emoji icons, journal dates, moods, tags, and gradient, solid, or uploaded cover images.
- **Page-in-Page & Deep-Link Routing**:
  - Create nested sub-pages inside any page from the sidebar tree or inline `Sub-page` blocks.
  - Navigate via hierarchical collapsible sidebar tree, clickable ancestor breadcrumbs, and deep-linked `/page/:pageId` URLs.
- **In-Page Productivity Widgets**:
  - **Kanban Board** — Drag-and-drop cards across columns, add/edit columns and cards.
  - **Timeline** — Chronological milestones with date pickers, notes, and status cycles (*Planned*, *In Progress*, *Done*).
  - **Gantt Chart** — Proportional visual schedule bars across task date ranges with live progress sliders.
- **Inline Page AI (BYOK — Bring Your Own Key)**:
  - Embedded directly inside each page with isolated per-page context and history.
  - Supports **Google Gemini**, **OpenAI**, **Anthropic Claude**, **OpenRouter**, and **Custom OpenAI-Compatible** endpoints (e.g., Ollama, LM Studio, DeepSeek, Groq).
  - Quick actions (*Continue writing*, *Reflection prompts*, *Summarize*, *Polish*) plus custom prompts with one-click insert as blocks or callouts.
- **Unified Settings Modal (Gear Icon)**:
  - Manage BYOK AI providers (with fast connection testing), default page preferences, and the `/media/<id>/` Media Library in one modal.
- **Local SQLite + `/media/<id>/` Storage**:
  - Zero external database setup (uses Node 24's built-in `node:sqlite` with `STRICT` tables, `PRAGMA foreign_keys = ON`, WAL concurrency, and trigger-synced FTS5 search).
  - Uploaded images and covers are saved to `media/<id>/<filename>` and registered in the SQLite `media` table.

---

## Tech Stack

- **Frontend**: React 19, React Router v7, Vite 6, Tailwind CSS v4, TypeScript (strict), Lucide Icons
- **Backend**: Node.js 24+, Express, Multer, `node:sqlite` (`DatabaseSync`), TypeScript (`NodeNext`)

---

## Quick Start

### Prerequisites
- **Node.js 24+** (includes built-in `node:sqlite`)

### Install & Run (Development)
```bash
npm install
npm run dev
```
- Frontend (Vite): `http://localhost:5173`
- Backend API & `/media`: `http://localhost:3001`

### Production Build & Run
```bash
npm run typecheck
npm run build
npm run start
```
Serves both the built React app and API on `http://localhost:3001`.

---

## Project Structure

```text
.
├── AGENT.md            # AI agent conventions & invariants
├── ARCHITECTURE.md     # SQLite schema, JSON document format, & API spec
├── CODE.md             # Codebase map & extension guide
├── shared/             # Shared strict TypeScript types & runtime guards
├── server/             # Express API, SQLite DB, /media/<id>/ uploads, BYOK AI router
├── src/                # React + Tailwind UI, editor, widgets, & Settings modal
├── data/               # Local SQLite database (gitignored)
└── media/              # Uploaded media files organized by /media/<id>/ (gitignored)
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check & SQLite version |
| `GET` | `/api/pages` | List pages (supports `?q=` FTS5 full-text search) |
| `POST` | `/api/pages` | Create a page or nested sub-page (`parentId`) |
| `GET` | `/api/pages/:id` | Fetch page JSON (`decoration`, `content`, `media`) |
| `PUT` | `/api/pages/:id` | Save page title, metadata, decoration, and content JSON |
| `DELETE` | `/api/pages/:id` | Delete a page |
| `POST` | `/api/media/upload` | Save file to `/media/<id>/<filename>` and register in SQLite |
| `GET` | `/api/media` | List registered media assets |
| `DELETE` | `/api/media/:id` | Delete media record and `/media/<id>/` directory |
| `GET` / `PUT` | `/api/ai/config` | Read (masked) or update BYOK AI provider settings |
| `POST` | `/api/ai/test` | Fast connection & model verification (10s timeout) |
| `POST` | `/api/ai/generate` | Run inline Page AI generation via active BYOK provider |
| `GET` / `PUT` | `/api/settings/preferences` | Read or update default page theme, font, and width |
