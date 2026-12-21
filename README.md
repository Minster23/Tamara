# Tamara

**Tamara** is a calm, local-first, AI-powered Notion-like journaling and productivity workspace built with **Vite + React + Tailwind CSS v4 + TypeScript** and **Express + SQLite (`node:sqlite`)**.

Every journal page and its styling are stored as structured **JSON** in SQLite (`STRICT` tables, WAL mode, FTS5 full-text search), and all uploaded media files are stored locally under `/media/<id>/` with their paths registered in SQLite.

![Tamara Workspace](docs/screenshots/workspace-journal.png)

---

## Screenshots

| Productivity Widgets (Kanban & Gantt) | Page Style & 15 Paper/Dark Themes |
| :---: | :---: |
| ![Tamara Kanban and Gantt Widgets](docs/screenshots/productivity-widgets.png) | ![Tamara Page Style and Themes](docs/screenshots/page-style-themes.png) |

---

## Features

- **Calm Single-Palette Design System**:
  - Built with Tailwind CSS v4 `@theme` OKLCH design tokens anchored to one cohesive palette across every view, modal, and widget, with harmonized paper themes (*Paper Light*, *Warm Linen*, *Mist Sage*, *Soft Slate*, *Midnight Ink*), Plus Jakarta Sans / Newsreader / JetBrains Mono typography, keyboard focus rings, and responsive mobile drawer navigation.
- **Rich Block Editor & Drag-and-Drop**:
  - Slash commands (`/`) with arrow-key navigation and grouped quick-insert bar for paragraphs, headings (`H1`–`H3`), bulleted & numbered lists, checklists, quotes, callouts, code blocks, images, and dividers.
  - Drag any block by its left grip handle to reorder, or inspect/export the page's live `.json`.
- **Page-in-Page & Deep-Link Routing**:
  - Create nested sub-pages inside any page from the collapsible sidebar tree or inline `Sub-page` blocks, with clickable ancestor breadcrumbs and `/page/:pageId` deep links.
- **In-Page Productivity Widgets**:
  - **Kanban Board** — Drag-and-drop cards across columns, add/edit columns and cards.
  - **Timeline** — Chronological milestones with dates, notes, and clickable status cycles (*Planned*, *In progress*, *Done*).
  - **Gantt Chart** — Proportional visual schedule bars across task date ranges with live progress sliders.
- **Inline Page AI (BYOK — All Providers)**:
  - Quiet, collapsible **Page AI** embedded directly inside each page (`Ctrl/Cmd + J`) with isolated per-page context and conversation history.
  - Bring Your Own Key for **Google Gemini**, **OpenAI**, **Anthropic Claude**, **OpenRouter**, and **Custom OpenAI-Compatible** endpoints (Ollama, LM Studio, DeepSeek, Groq).
  - Fast connection verification (`POST /api/ai/test`) with 10s timeout and latency display.
- **Unified Settings Modal (Gear Icon)**:
  - Manage BYOK AI providers, default page preferences, and the `/media/<id>/` Media Library in one keyboard-accessible modal (`Escape` to close).
- **Local SQLite + `/media/<id>/` Storage**:
  - Uses Node 24's built-in `node:sqlite` (`STRICT` tables, `PRAGMA foreign_keys = ON`, WAL concurrency, FTS5 triggers).
  - Uploaded images and covers are saved to `media/<id>/<filename>` and registered in the SQLite `media` table.

---

## Tech Stack

- **Frontend**: React 19, React Router v7, Vite 6, Tailwind CSS v4 (`@theme` OKLCH tokens), TypeScript (strict), Lucide Icons
- **Backend**: Node.js 24+, Express, Multer, `node:sqlite` (`DatabaseSync`), TypeScript (`NodeNext`)
- **Desktop Packaging**: Native Linux Flatpak (`io.github.minster23.Tamara`) using GTK4, Libadwaita, WebKitGTK 6, and bundled Node.js 24 (`org.gnome.Platform//51`)
- **DevOps**: Multi-stage Docker + Docker Compose, GitHub Actions CI/CD (typecheck, build, smoke test, GHCR publish)

---

## Quick Start

### Local Development (Node.js 24+)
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

### Run with Docker / Docker Compose
```bash
# Build and start Tamara with persistent ./data and ./media volumes
docker compose up --build -d

# Check logs
docker compose logs -f

# Stop container
docker compose down
```
Tamara will be available at `http://localhost:3001`. Your SQLite database (`./data/journal.db`) and uploaded media (`./media/<id>/`) persist on the host filesystem via volume mounts.

Or build and run the image directly:
```bash
docker build -t tamara .
docker run -d --name tamara -p 3001:3001 \
  -v "$(pwd)/data:/app/data" \
  -v "$(pwd)/media:/app/media" \
  tamara
```

---

## How to build Flatpak

Tamara ships with a complete Flatpak manifest ([`flatpak/io.github.minster23.Tamara.yml`](flatpak/io.github.minster23.Tamara.yml)) and a native GTK4 + Libadwaita + WebKitGTK 6 desktop shell ([`flatpak/tamara-desktop.py`](flatpak/tamara-desktop.py)) that runs the bundled Node.js 24 Express + SQLite backend locally inside the sandbox.

### 1. Install prerequisites

Make sure you have **Node.js 24+** and **Flatpak** installed, with the Flathub remote enabled, then install the GNOME 51 runtime/SDK, the Node 24 SDK extension, and Flatpak Builder:

```bash
flatpak remote-add --if-not-exists --user flathub https://dl.flathub.org/repo/flathub.flatpakrepo

flatpak install --user flathub \
  org.gnome.Platform//51 \
  org.gnome.Sdk//51 \
  org.freedesktop.Sdk.Extension.node24//26.08 \
  org.flatpak.Builder
```

> If your distro already provides a system `flatpak-builder` binary, [`flatpak/build-flatpak.sh`](flatpak/build-flatpak.sh) will use it automatically; otherwise it falls back to `flatpak run org.flatpak.Builder`.

### 2. Build and install locally

```bash
npm install
npm run flatpak:install
```

This builds the Vite frontend and TypeScript server, stages production-only dependencies, builds the Flatpak, and installs `io.github.minster23.Tamara` for your user.

### 3. Run Tamara

Launch **Tamara** from your desktop application menu, or from a terminal:

```bash
flatpak run io.github.minster23.Tamara
# or: npm run flatpak:run
```

Your SQLite database and uploaded media are stored safely inside the Flatpak sandbox data directory:
- Database: `~/.var/app/io.github.minster23.Tamara/data/tamara/data/journal.db`
- Media: `~/.var/app/io.github.minster23.Tamara/data/tamara/media/<id>/`

### 4. Build a shareable `.flatpak` bundle (optional)

```bash
npm run flatpak:bundle
```

This exports `tamara.flatpak` in the project root, which can be installed on any Linux machine with Flatpak via:

```bash
flatpak install --user tamara.flatpak
```

To build without installing locally, run `bash flatpak/build-flatpak.sh --no-install --bundle`. To uninstall Tamara later, run `flatpak uninstall --user io.github.minster23.Tamara`.

---

## CI/CD (GitHub Actions)

The workflow in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs automatically on every push and pull request to `main`:

1. **`ci` job**: Installs dependencies (`npm ci`), runs strict TypeScript checks (`npm run typecheck`), builds client & server (`npm run build`), and runs a live production smoke test verifying `/api/health`, SQLite page CRUD, `/media/<id>/` upload + static serving, and SPA routing.
2. **`docker` job**: Builds the multi-stage `Dockerfile` with Buildx caching, and on pushes to `main` or `v*` tags publishes the image to GitHub Container Registry (`ghcr.io/<owner>/<repo>:latest`).

---

## Project Structure

```text
.
├── .github/workflows/ci.yml  # GitHub Actions CI/CD pipeline
├── Dockerfile                # Multi-stage Node 24 production image
├── docker-compose.yml        # Local Docker deployment with persistent volumes
├── flatpak/                  # Flatpak manifest, GTK4/WebKit6 shell, icon, desktop & build script
├── docs/screenshots/         # Product screenshots used in README
├── AGENT.md                  # AI agent conventions & invariants
├── ARCHITECTURE.md           # SQLite schema, JSON document format, & API spec
├── CODE.md                   # Codebase map & extension guide
├── shared/                   # Shared strict TypeScript types & runtime guards
├── server/                   # Express API, SQLite DB, /media/<id>/ uploads, BYOK AI router
├── src/                      # React + Tailwind v4 UI, editor, widgets, & Settings modal
├── data/                     # Local SQLite database (gitignored)
└── media/                    # Uploaded media files under /media/<id>/ (gitignored)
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
