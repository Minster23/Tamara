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
} from './api/client';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { JournalEditorPage } from './pages/JournalEditorPage';

export function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [pages, setPages] = useState<JournalPageSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiRefreshTick, setAiRefreshTick] = useState(0);
  const [editorTheme, setEditorTheme] = useState<PageTheme>('default');
  const [preferences, setPreferences] = useState<UserPreferences>({
    defaultTheme: 'default',
    defaultFont: 'sans',
    defaultWidth: 'standard',
  });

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
        setEditorTheme(p.defaultTheme);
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

  return (
    <div
      data-theme={editorTheme}
      className="h-screen w-screen flex overflow-hidden bg-canvas text-ink transition-colors duration-200"
    >
      {/* Mobile backdrop when sidebar is open on small screens */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/30 md:hidden animate-fade-in"
        />
      )}

      {sidebarOpen && (
        <div className="fixed inset-y-0 left-0 z-40 md:static md:z-auto h-full">
          <Sidebar
            pages={pages}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onCreatePage={(parentId) => void handleCreatePage(parentId ?? null)}
            onDeletePage={(id) => void handleDeletePage(id)}
            onOpenSettings={() => setSettingsOpen(true)}
            onCloseMobile={() => {
              if (window.innerWidth < 768) setSidebarOpen(false);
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
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-sm font-medium transition-colors"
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
              preferences={preferences}
              aiRefreshTick={aiRefreshTick}
              onToggleSidebar={() => setSidebarOpen((v) => !v)}
              onOpenSettings={() => setSettingsOpen(true)}
              onPageSummaryChange={handlePageSummaryChange}
              onRefreshPages={async () => {
                await loadPageList(searchQuery);
              }}
              onThemeChange={setEditorTheme}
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
