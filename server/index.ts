import path from 'node:path';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import {
  db,
  getSetting,
  getSqliteVersion,
  initDatabase,
  MEDIA_DIR,
  PROJECT_ROOT,
  setSetting,
} from './db.js';
import { pagesRouter } from './routes/pages.js';
import { mediaRouter } from './routes/media.js';
import { aiRouter } from './routes/ai.js';
import {
  PAGE_FONTS,
  PAGE_THEMES,
  PAGE_WIDTHS,
  type PageFont,
  type PageTheme,
  type PageWidth,
  type UserPreferences,
} from '../shared/types.js';

initDatabase();

const app = express();
const PORT = Number(process.env['PORT'] ?? 3001);

app.use(express.json({ limit: '5mb' }));

// Serve uploaded media from /media/<id>/<filename>
app.use(
  '/media',
  express.static(MEDIA_DIR, {
    maxAge: '7d',
    fallthrough: false,
  })
);

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    app: 'Tamara',
    sqliteVersion: getSqliteVersion(),
  });
});

app.use('/api/pages', pagesRouter);
app.use('/api/media', mediaRouter);
app.use('/api/ai', aiRouter);

const DEFAULT_PREFERENCES: UserPreferences = {
  defaultTheme: 'default',
  defaultFont: 'sans',
  defaultWidth: 'standard',
};

// Unified user preferences stored in SQLite settings
app.get('/api/settings/preferences', (_req: Request, res: Response) => {
  const raw = getSetting('user_preferences');
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<UserPreferences>;
      const preferences: UserPreferences = {
        defaultTheme: PAGE_THEMES.includes(parsed.defaultTheme as PageTheme)
          ? (parsed.defaultTheme as PageTheme)
          : DEFAULT_PREFERENCES.defaultTheme,
        defaultFont: PAGE_FONTS.includes(parsed.defaultFont as PageFont)
          ? (parsed.defaultFont as PageFont)
          : DEFAULT_PREFERENCES.defaultFont,
        defaultWidth: PAGE_WIDTHS.includes(parsed.defaultWidth as PageWidth)
          ? (parsed.defaultWidth as PageWidth)
          : DEFAULT_PREFERENCES.defaultWidth,
      };
      res.json({ preferences });
      return;
    } catch {
      // Fallback to defaults
    }
  }
  res.json({ preferences: DEFAULT_PREFERENCES });
});

app.put('/api/settings/preferences', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Partial<UserPreferences>;
  const preferences: UserPreferences = {
    defaultTheme: PAGE_THEMES.includes(body.defaultTheme as PageTheme)
      ? (body.defaultTheme as PageTheme)
      : DEFAULT_PREFERENCES.defaultTheme,
    defaultFont: PAGE_FONTS.includes(body.defaultFont as PageFont)
      ? (body.defaultFont as PageFont)
      : DEFAULT_PREFERENCES.defaultFont,
    defaultWidth: PAGE_WIDTHS.includes(body.defaultWidth as PageWidth)
      ? (body.defaultWidth as PageWidth)
      : DEFAULT_PREFERENCES.defaultWidth,
  };
  setSetting('user_preferences', JSON.stringify(preferences));
  res.json({ preferences });
});

// Serve production Vite build when NODE_ENV=production
if (process.env['NODE_ENV'] === 'production') {
  const distDir = process.env['TAMARA_DIST_DIR']
    ? path.resolve(process.env['TAMARA_DIST_DIR'])
    : path.join(PROJECT_ROOT, 'dist');
  app.use(express.static(distDir));
  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Express error handler (including Multer errors)
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message =
    err instanceof Error ? err.message : 'Unexpected server error';
  console.error('Server error:', err);
  res.status(400).json({ error: message });
});

const HOST = process.env['HOST'];
const server = HOST
  ? app.listen(PORT, HOST, () => {
      console.log(
        `Tamara API running on http://${HOST}:${PORT} (SQLite ${getSqliteVersion()})`
      );
    })
  : app.listen(PORT, () => {
      console.log(
        `Tamara API running on http://localhost:${PORT} (SQLite ${getSqliteVersion()})`
      );
    });

function shutdown(signal: string): void {
  console.log(`Received ${signal}, shutting down Tamara...`);
  server.close(() => {
    try {
      db.close();
    } catch {
      // Ignore if already closed
    }
    process.exit(0);
  });
  setTimeout(() => {
    try {
      db.close();
    } catch {
      // Ignore if already closed
    }
    process.exit(0);
  }, 3000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
