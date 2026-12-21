import { useCallback, useEffect, useState } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { Loader2, Plus } from 'lucide-react';
import {
  createDefaultDecoration,
  type JournalPageSummary,
  type PageId,
  type PageTheme,
  type UserPreferences,
} from '../shared/types';
import {
  createPage,
  deletePage,
  getPreferences,
  listPages,
  updatePreferences,
} from './api/client';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { JournalEditorPage } from './pages/JournalEditorPage';
import { ResponsiveProvider, useResponsive } from './responsive';

function TamaraShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { layout } = useResponsive();

  const [pages, setPages] = useState<JournalPageSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(
    layout.sidebarVariant === 'pinned'
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiRefreshTick, setAiRefreshTick] = useState(0);
  const [preferences, setPreferences] = useState<UserPreferences>({
    defaultTheme: 'default',
    defaultFont: 'sans',
    defaultWidth: 'standard',
  });

  const activeTheme: PageTheme = preferences.defaultTheme;

  const handleGlobalThemeChange = useCallback(
    (nextTheme: PageTheme) => {
      setPreferences((prev) => {
        const next = { ...prev, defaultTheme: nextTheme };
        void updatePreferences(next);
        return next;
      });
    },
    []
  );

  // Sync sidebar open state when viewport crosses desktop <-> tablet/phone
  useEffect(() => {
    setSidebarOpen(layout.sidebarVariant === 'pinned');
  }, [layout.sidebarVariant]);

  const loadPageList = useCallback(async (q = '') => {
    const items = await listPages(q);
    setPages(items);
    setLoaded(true);
    return items;
  }, []);

  useEffect(() => {
    void getPreferences()
      .then((p) => {
        setPreferences(p);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPageList(searchQuery);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [searchQuery, loadPageList]);

  const handleCreatePage = async (parentId: PageId | null = null) => {
    const created = await createPage({
      title: parentId ? 'Untitled sub-page' : 'Untitled',
      parentId,
      journalDate: new Date().toISOString().slice(0, 10),
      decoration: createDefaultDecoration(preferences),
    });
    await loadPageList(searchQuery);
    navigate(`/page/${created.id}`);
  };

  const handleDeletePage = async (id: PageId) => {
    await deletePage(id);
    const remaining = await loadPageList(searchQuery);
    if (location.pathname === `/page/${id}`) {
      const next = remaining[0];
      navigate(next ? `/page/${next.id}` : '/');
    }
  };

  const handlePageSummaryChange = useCallback((summary: JournalPageSummary) => {
    setPages((prev) => prev.map((p) => (p.id === summary.id ? summary : p)));
  }, []);

  const firstPage = pages.find((p) => !p.parentId) ?? pages[0];
  const isOverlaySidebar = layout.sidebarVariant !== 'pinned';

  return (
    <div
      data-theme={activeTheme}
      data-viewport={layout.mode}
      className="h-dvh w-screen flex overflow-hidden bg-canvas text-ink transition-colors duration-150"
    >
      {/* Overlay backdrop on phone & tablet when sidebar drawer is open */}
      {sidebarOpen && isOverlaySidebar && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 animate-fade-in"
        />
      )}

      {sidebarOpen && (
        <div
          className={
            isOverlaySidebar
              ? 'fixed inset-y-0 left-0 z-40 h-full shadow-lg'
              : 'static h-full shrink-0'
          }
        >
          <Sidebar
            pages={pages}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onCreatePage={(parentId) => void handleCreatePage(parentId ?? null)}
            onDeletePage={(id) => void handleDeletePage(id)}
            onOpenSettings={() => setSettingsOpen(true)}
            onCloseMobile={() => {
              if (isOverlaySidebar) setSidebarOpen(false);
            }}
          />
        </div>
      )}

      <Routes>
        <Route
          path="/"
          element={
            !loaded ? (
              <div className="flex-1 flex items-center justify-center text-sm text-ink-muted">
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Loading Tamara...
              </div>
            ) : firstPage ? (
              <Navigate to={`/page/${firstPage.id}`} replace />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 text-ink-muted px-6 text-center">
                <div className="space-y-1">
                  <p className="text-base font-medium text-ink">
                    Your journal is empty
                  </p>
                  <p className="text-sm text-ink-muted">
                    Create your first page to begin writing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCreatePage(null)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-accent hover:bg-accent-hover text-accent-ink text-sm font-medium transition-colors duration-150"
                >
                  <Plus className="w-4 h-4" />
                  <span>New page</span>
                </button>
              </div>
            )
          }
        />
        <Route
          path="/page/:pageId"
          element={
            <JournalEditorPage
              pages={pages}
              activeTheme={activeTheme}
              preferences={preferences}
              aiRefreshTick={aiRefreshTick}
              onToggleSidebar={() => setSidebarOpen((v) => !v)}
              onCreatePage={() => void handleCreatePage(null)}
              onOpenSettings={() => setSettingsOpen(true)}
              onPageSummaryChange={handlePageSummaryChange}
              onRefreshPages={async () => {
                await loadPageList(searchQuery);
              }}
              onChangeGlobalTheme={handleGlobalThemeChange}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Unified Gear Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onPreferencesSaved={setPreferences}
        onAiConfigSaved={() => setAiRefreshTick((t) => t + 1)}
      />
    </div>
  );
}

export function App() {
  return (
    <ResponsiveProvider>
      <TamaraShell />
    </ResponsiveProvider>
  );
}
