# CODE.md

This guide documents the codebase structure, TypeScript type architecture, coding conventions, and extension points for **Tamara**.

## 1. Module Map

### Shared (`shared/`)
- `shared/types.ts`
  - Branded domain IDs: `PageId`, `BlockId`, `MediaId` + constructor helpers (`asPageId`, `asBlockId`, `asMediaId`).
  - `as const` enums/registries: `BLOCK_TYPES`, `PAGE_FONTS`, `PAGE_WIDTHS`, `PAGE_THEMES`, `TEXT_COLORS`, `BG_COLORS`, `MOODS`.
  - Discriminated union `JournalBlock` covering `paragraph`, `heading_1`, `heading_2`, `heading_3`, `bullet_list`, `numbered_list`, `todo`, `quote`, `callout`, `code`, `divider`, and `image`.
  - `PageDecoration`, `PageCover`, `PageContent`, `JournalPage`, `JournalPageSummary`, `MediaAsset`.
  - Helper functions: `createDefaultDecoration()`, `createDefaultContent()`, `extractPlainText(content)` for FTS5 indexing, and runtime type guards (`isPageContent`, `isPageDecoration`).

### Server (`server/`)
- `server/db.ts`
  - Opens `data/journal.db` via `node:sqlite` (`DatabaseSync`).
  - Applies mandatory PRAGMAs (`foreign_keys`, `journal_mode = WAL`, `busy_timeout`, `synchronous`).
  - Creates `pages`, `media`, `pages_fts`, indexes, and FTS5 sync triggers idempotently.
  - Seeds an initial welcome journal page if the database is empty.
  - Provides `withImmediateTransaction(fn)` wrapper using `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`.
- `server/routes/pages.ts`
  - Express router implementing `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`.
  - Validates JSON payloads via runtime guards before writing to SQLite.
  - Uses parameterized queries exclusively.
- `server/routes/media.ts`
  - Express router using `multer` (memory storage, size limit 15 MB, MIME allowlist) to receive uploads.
  - Writes files to `<project_root>/media/<id>/<sanitized_filename>` and registers the `/media/<id>/<filename>` path in SQLite `media`.
  - Handles listing (`GET /`) and cleanup (`DELETE /:id`).
- `server/routes/ai.ts`
  - Express router for `/api/ai/config` and `/api/ai/generate` supporting BYOK across Gemini, OpenAI, Anthropic, OpenRouter, and Custom OpenAI-compatible endpoints.
- `server/index.ts`
  - Wires Express JSON middleware, static `/media` route, `/api/pages`, `/api/media`, `/api/ai`, `/api/settings/preferences`, `/api/health`, and production SPA fallback.

### Frontend (`src/`)
- `src/responsive.tsx` — `ResponsiveProvider` & `useResponsive()` implementing the 3-state viewport schema (`phone` / `tablet` / `desktop`) with live resize detection and optional layout preview override.
- `src/pages/JournalEditorPage.tsx` — Deep-linked journal page editor (`/page/:pageId`) with responsive top bar / phone bottom nav, nested breadcrumbs, child sub-page strip, inline Page AI, autosave (`Saved`), and Style Panel.
- `src/components/SettingsModal.tsx` — Unified Gear-icon Settings modal with BYOK AI Providers, Preferences, and Media Library tabs.
- `src/components/ProductivityWidgets.tsx` — Interactive `KanbanWidget`, `TimelineWidget`, and `GanttWidget` persisted as JSON blocks.
- `src/components/InlinePageAi.tsx` — Per-page inline AI assistant embedded directly inside each page with isolated page-scoped context and history.
- `src/api/client.ts`
  - Typed `fetch` wrapper for all `/api/pages` and `/api/media` endpoints with explicit error handling.
- `src/components/Sidebar.tsx`
  - Page tree/list, favorites section, FTS5 search bar, new page button, and delete action.
- `src/components/PageHeader.tsx`
  - Renders the decorative cover banner (gradient, solid, or uploaded `/media/<id>/` image), emoji icon picker, journal date, mood badge, tags, and editable title.
- `src/components/DecorationPanel.tsx`
  - Slide-over / popover customization studio for page theme (`default`, `warm-paper`, `sage`, `lavender`, `midnight`), font (`sans`, `serif`, `mono`), page width, cover presets & cover image upload, icon picker, mood, and tags.
- `src/components/BlockEditor.tsx` & `src/components/BlockItem.tsx`
  - Notion-like block list with `/` slash-command menu, `+` add-block toolbar, block type conversion, text/background color decoration, checklist toggling, callout icon/color editing, image upload block (directly uploading to `/media/<id>/`), reorder (up/down), duplicate, and delete.
- `src/components/JsonInspectorModal.tsx`
  - Displays the live JSON stored in SQLite (`decoration` + `content`), with copy-to-clipboard and `.json` download.
- `src/App.tsx`
  - Top-level workspace state, debounced autosave, keyboard shortcuts, and layout shell.

## 2. Coding Conventions

1. **Strict TypeScript Everywhere**:
   - No `any`, no TypeScript `enum`, prefer `as const` objects + union types.
   - Use `import type` for type-only imports.
   - Handle `noUncheckedIndexedAccess` cleanly when indexing arrays/records.
2. **Exhaustive Switch Statements**:
   - Any switch over `JournalBlock['type']` or `PageCover['type']` must include a `default` branch assigning to `never`.
3. **Tailwind Styling**:
   - Use Tailwind utility classes with theme-aware CSS variables or theme class maps in `src/theme.ts` so page decoration themes (`warm-paper`, `sage`, `lavender`, `midnight`, `default`) apply cohesively.
4. **Error Handling**:
   - Backend routes return `{ error: string }` with appropriate HTTP status codes (`400`, `404`, `500`).
   - Frontend displays non-intrusive toast/banner feedback on save or upload failure without losing unsaved editor text.

## 3. How to Extend

- **Adding a New Block Type**:
  1. Add the type string to `BLOCK_TYPES` and add its variant to the `JournalBlock` union in `shared/types.ts`.
  2. Update `extractPlainText()` in `shared/types.ts` (TypeScript's exhaustive check will guide you).
  3. Add its renderer and slash-menu entry in `src/components/BlockItem.tsx` and `src/components/BlockEditor.tsx`.
- **Adding a New Page Theme**:
  1. Add the theme key to `PAGE_THEMES` in `shared/types.ts`.
  2. Add its Tailwind color classes to `THEME_STYLES` in `src/theme.ts`.
  3. It will automatically appear in `DecorationPanel.tsx`.
