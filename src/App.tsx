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
import { THEME_STYLES } from './theme';

export function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [pages, setPages] = useState<JournalPageSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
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
    void getPreferences().then(setPreferences).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPageList(searchQuery);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [searchQuery, loadPageList]);

  const handleCreatePage = async (parentId: PageId | null = null) => {
    const created = await createPage({
      title: parentId ? 'Untitled Sub-page' : 'Untitled Page',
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

  const isDarkSidebar = THEME_STYLES[editorTheme].isDark;
  const firstPage = pages.find((p) => !p.parentId) ?? pages[0];

  return (
    <div className="h-screen w-screen flex overflow-hidden">
      {sidebarOpen && (
        <Sidebar
          pages={pages}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onCreatePage={(parentId) => void handleCreatePage(parentId ?? null)}
          onDeletePage={(id) => void handleDeletePage(id)}
          onOpenSettings={() => setSettingsOpen(true)}
          isDark={isDarkSidebar}
        />
      )}

      <Routes>
        <Route
          path="/"
          element={
            !loaded ? (
              <div className="flex-1 flex items-center justify-center text-sm text-stone-400">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                Loading Tamara...
              </div>
            ) : firstPage ? (
              <Navigate to={`/page/${firstPage.id}`} replace />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 text-stone-500">
                <p className="text-sm">No pages in Tamara yet.</p>
                <button
                  type="button"
                  onClick={() => void handleCreatePage(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Your First Page</span>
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
