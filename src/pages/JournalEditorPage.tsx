import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Braces,
  CheckCircle2,
  ChevronRight,
  FilePlus2,
  Loader2,
  Palette,
  PanelLeft,
  Settings,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  asPageId,
  createBlock,
  createBlockId,
  createDefaultDecoration,
  type JournalPage,
  type JournalPageSummary,
  type MediaAsset,
  type MediaId,
  type PageContent,
  type PageDecoration,
  type PageId,
  type PageTheme,
  type UserPreferences,
} from '../../shared/types';
import {
  createPage,
  deleteMedia,
  getPage,
  updatePage,
  uploadMedia,
} from '../api/client';
import { BlockEditor } from '../components/BlockEditor';
import { DecorationPanel } from '../components/DecorationPanel';
import { InlinePageAi } from '../components/InlinePageAi';
import { JsonInspectorModal } from '../components/JsonInspectorModal';
import { PageHeader } from '../components/PageHeader';
import { FONT_CLASSES, THEME_STYLES } from '../theme';

type SaveStatus = 'saved' | 'saving' | 'error';

interface JournalEditorPageProps {
  pages: JournalPageSummary[];
  preferences: UserPreferences;
  aiRefreshTick: number;
  onToggleSidebar: () => void;
  onOpenSettings: () => void;
  onPageSummaryChange: (summary: JournalPageSummary) => void;
  onRefreshPages: () => Promise<void>;
  onThemeChange: (theme: PageTheme) => void;
}

export function JournalEditorPage({
  pages,
  preferences,
  aiRefreshTick,
  onToggleSidebar,
  onOpenSettings,
  onPageSummaryChange,
  onRefreshPages,
  onThemeChange,
}: JournalEditorPageProps) {
  const { pageId } = useParams<{ pageId: string }>();
  const navigate = useNavigate();

  const [activePage, setActivePage] = useState<JournalPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [decorateOpen, setDecorateOpen] = useState(false);
  const [aiFocusTrigger, setAiFocusTrigger] = useState(0);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!pageId) return;
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    void getPage(asPageId(pageId))
      .then((full) => {
        if (!active) return;
        setActivePage(full);
        onThemeChange(full.decoration.theme);
        setSaveStatus('saved');
      })
      .catch((err) => {
        if (!active) return;
        setActivePage(null);
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load page');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pageId, onThemeChange]);

  // Compute breadcrumb chain from root -> ... -> current page
  const breadcrumbs = useMemo(() => {
    if (!activePage) return [];
    const map = new Map(pages.map((p) => [p.id, p]));
    const chain: Array<{ id: PageId; title: string; icon: string }> = [];
    const seen = new Set<string>();
    let currId: PageId | null = activePage.parentId;
    while (currId && !seen.has(currId)) {
      seen.add(currId);
      const node = map.get(currId);
      if (!node) break;
      chain.unshift({
        id: node.id,
        title: node.title || 'Untitled',
        icon: node.decoration.icon,
      });
      currId = node.parentId;
    }
    return chain;
  }, [activePage, pages]);

  // Child pages of the current page (for page-in-page routing strip)
  const childPages = useMemo(() => {
    if (!activePage) return [];
    return pages.filter((p) => p.parentId === activePage.id);
  }, [activePage, pages]);

  const scheduleSave = useCallback(
    (nextPage: JournalPage) => {
      setSaveStatus('saving');
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(async () => {
        try {
          const saved = await updatePage(nextPage.id, {
            title: nextPage.title,
            isFavorite: nextPage.isFavorite,
            journalDate: nextPage.journalDate,
            decoration: nextPage.decoration,
            content: nextPage.content,
          });
          setSaveStatus('saved');
          setErrorMsg(null);
          onPageSummaryChange({
            id: saved.id,
            title: saved.title,
            parentId: saved.parentId,
            isFavorite: saved.isFavorite,
            journalDate: saved.journalDate,
            decoration: saved.decoration,
            createdAt: saved.createdAt,
            updatedAt: saved.updatedAt,
          });
        } catch (err) {
          setSaveStatus('error');
          setErrorMsg(err instanceof Error ? err.message : 'Save failed');
        }
      }, 450);
    },
    [onPageSummaryChange]
  );

  const mutateActivePage = useCallback(
    (updater: (prev: JournalPage) => JournalPage) => {
      setActivePage((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (next.decoration.theme !== prev.decoration.theme) {
          onThemeChange(next.decoration.theme);
        }
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave, onThemeChange]
  );

  const handleUploadMedia = async (file: File): Promise<MediaAsset> => {
    if (!activePage) throw new Error('No active page');
    const asset = await uploadMedia(file, activePage.id);
    setActivePage((prev) =>
      prev ? { ...prev, media: [asset, ...prev.media] } : prev
    );
    return asset;
  };

  const handleUploadCover = async (file: File) => {
    try {
      const asset = await handleUploadMedia(file);
      mutateActivePage((prev) => ({
        ...prev,
        decoration: {
          ...prev.decoration,
          cover: {
            type: 'image',
            value: asset.storagePath,
            mediaId: asset.id,
          },
        },
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cover upload failed');
    }
  };

  const handleDeleteMedia = async (mediaId: MediaId) => {
    try {
      await deleteMedia(mediaId);
      setActivePage((prev) => {
        if (!prev) return prev;
        const nextDecoration: PageDecoration =
          prev.decoration.cover.type === 'image' &&
          prev.decoration.cover.mediaId === mediaId
            ? { ...prev.decoration, cover: { type: 'none' } }
            : prev.decoration;
        const next: JournalPage = {
          ...prev,
          decoration: nextDecoration,
          media: prev.media.filter((m) => m.id !== mediaId),
        };
        scheduleSave(next);
        return next;
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to delete media'
      );
    }
  };

  const handleCreateSubpage = async (replaceIndex?: number) => {
    if (!activePage) return;
    try {
      const child = await createPage({
        title: 'Untitled Sub-page',
        parentId: activePage.id,
        journalDate: new Date().toISOString().slice(0, 10),
        decoration: createDefaultDecoration(preferences),
      });

      const subpageBlock = {
        id: createBlockId(),
        type: 'subpage' as const,
        targetPageId: child.id,
        title: child.title,
        icon: child.decoration.icon,
      };

      const nextBlocks = [...activePage.content.blocks];
      if (replaceIndex !== undefined && nextBlocks[replaceIndex]) {
        nextBlocks[replaceIndex] = subpageBlock;
      } else {
        nextBlocks.push(subpageBlock);
      }

      const nextContent: PageContent = { version: 1, blocks: nextBlocks };
      await updatePage(activePage.id, { content: nextContent });
      await onRefreshPages();
      navigate(`/page/${child.id}`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to create sub-page'
      );
    }
  };

  const handleInsertAiParagraphs = (text: string) => {
    const lines = text
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    mutateActivePage((prev) => ({
      ...prev,
      content: {
        version: 1,
        blocks: [
          ...prev.content.blocks,
          ...lines.map((line) => createBlock('paragraph', line)),
        ],
      },
    }));
  };

  const handleInsertAiCallout = (text: string) => {
    const callout = createBlock('callout', text.trim());
    mutateActivePage((prev) => ({
      ...prev,
      content: {
        version: 1,
        blocks: [...prev.content.blocks, callout],
      },
    }));
  };

  const theme = THEME_STYLES[activePage?.decoration.theme ?? 'default'];
  const fontClass = activePage
    ? FONT_CLASSES[activePage.decoration.font].className
    : 'font-sans';

  return (
    <div className={`flex-1 flex min-w-0 h-full ${theme.pageBg} ${theme.text}`}>
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Top Bar with Nested Breadcrumbs */}
        <header
          className={`h-12 shrink-0 px-4 border-b flex items-center justify-between gap-3 ${theme.border} ${theme.pageBg}`}
        >
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            <button
              type="button"
              onClick={onToggleSidebar}
              title="Toggle sidebar"
              className="p-1.5 rounded-md hover:bg-stone-500/15 shrink-0"
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            {/* Breadcrumbs */}
            <nav className="flex items-center gap-1 text-xs sm:text-sm min-w-0 overflow-hidden">
              {breadcrumbs.map((crumb) => (
                <div key={crumb.id} className="flex items-center gap-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/page/${crumb.id}`)}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-stone-500/15 truncate max-w-[140px] ${theme.mutedText}`}
                  >
                    <span>{crumb.icon}</span>
                    <span className="truncate">{crumb.title}</span>
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                </div>
              ))}
              {activePage && (
                <div className="flex items-center gap-1.5 font-medium truncate">
                  <span>{activePage.decoration.icon}</span>
                  <span className="truncate">
                    {activePage.title || 'Untitled'}
                  </span>
                </div>
              )}
            </nav>
          </div>

          {activePage && (
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`hidden md:inline-flex items-center gap-1 text-xs mr-1 ${theme.mutedText}`}
              >
                {saveStatus === 'saving' && (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                )}
                {saveStatus === 'saved' && (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Saved</span>
                  </>
                )}
                {saveStatus === 'error' && (
                  <span className="text-rose-500">Save error</span>
                )}
              </span>

              <button
                type="button"
                title="Toggle favorite"
                onClick={() =>
                  mutateActivePage((prev) => ({
                    ...prev,
                    isFavorite: !prev.isFavorite,
                  }))
                }
                className="p-1.5 rounded-md hover:bg-stone-500/15"
              >
                <Star
                  className={`w-4 h-4 ${
                    activePage.isFavorite
                      ? 'text-amber-500 fill-amber-500'
                      : theme.mutedText
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => setAiFocusTrigger((n) => n + 1)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  theme.isDark
                    ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
                    : 'bg-amber-100 text-amber-800 hover:bg-amber-200/80'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask AI</span>
              </button>

              <button
                type="button"
                onClick={() => setJsonModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium hover:bg-stone-500/10 ${theme.border}`}
              >
                <Braces className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>

              <button
                type="button"
                onClick={() => setDecorateOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  decorateOpen
                    ? 'bg-amber-600 text-white'
                    : theme.isDark
                      ? 'bg-stone-800 hover:bg-stone-700 text-stone-100'
                      : 'bg-stone-900 hover:bg-stone-800 text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Decorate</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                title="Settings & Preferences"
                className="p-1.5 rounded-md hover:bg-stone-500/15"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          )}
        </header>

        {errorMsg && (
          <div className="px-4 py-2 bg-rose-500/15 border-b border-rose-500/30 text-rose-600 text-xs flex items-center justify-between">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Editor Canvas */}
        <main className={`flex-1 overflow-y-auto ${fontClass}`}>
          {loading ? (
            <div className="h-full flex items-center justify-center text-sm text-stone-400">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Loading...
            </div>
          ) : activePage ? (
            <>
              <PageHeader
                page={activePage}
                onChangeTitle={(title) =>
                  mutateActivePage((prev) => ({ ...prev, title }))
                }
                onChangeDate={(journalDate) =>
                  mutateActivePage((prev) => ({ ...prev, journalDate }))
                }
                onChangeDecoration={(decoration) =>
                  mutateActivePage((prev) => ({ ...prev, decoration }))
                }
                onUploadCover={handleUploadCover}
                onOpenDecorate={() => setDecorateOpen(true)}
              />

              <div
                className={`mx-auto px-6 sm:px-12 ${
                  activePage.decoration.width === 'wide'
                    ? 'max-w-5xl'
                    : 'max-w-3xl'
                }`}
              >
                {/* Inline Per-Page AI Assistant (scoped to this page's context) */}
                <InlinePageAi
                  page={activePage}
                  aiRefreshTick={aiRefreshTick}
                  focusTrigger={aiFocusTrigger}
                  onOpenSettings={onOpenSettings}
                  onInsertParagraphs={handleInsertAiParagraphs}
                  onInsertCallout={handleInsertAiCallout}
                />

                {/* Child Sub-pages Quick Strip */}
                {childPages.length > 0 && (
                  <div className="mb-5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      <span>Sub-pages ({childPages.length})</span>
                      <button
                        type="button"
                        onClick={() => void handleCreateSubpage()}
                        className="inline-flex items-center gap-1 hover:text-amber-600 normal-case font-medium"
                      >
                        <FilePlus2 className="w-3 h-3" />
                        <span>New sub-page</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {childPages.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => navigate(`/page/${child.id}`)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                            theme.isDark
                              ? 'border-stone-800 bg-stone-900 hover:bg-stone-800'
                              : 'border-stone-200 bg-stone-50 hover:bg-stone-100'
                          }`}
                        >
                          <span>{child.decoration.icon}</span>
                          <span>{child.title || 'Untitled'}</span>
                          <ChevronRight className="w-3 h-3 text-stone-400" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <BlockEditor
                  content={activePage.content}
                  isDark={theme.isDark}
                  onChange={(content: PageContent) =>
                    mutateActivePage((prev) => ({ ...prev, content }))
                  }
                  onUploadImage={handleUploadMedia}
                  onCreateSubpage={handleCreateSubpage}
                  onOpenSubpage={(targetId) => navigate(`/page/${targetId}`)}
                />
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-stone-400">
              Page not found.
            </div>
          )}
        </main>
      </div>

      {/* Right Drawer (Decoration only) & JSON Modal */}
      {activePage && (
        <>
          <DecorationPanel
            open={decorateOpen}
            decoration={activePage.decoration}
            media={activePage.media}
            onClose={() => setDecorateOpen(false)}
            onChange={(decoration) =>
              mutateActivePage((prev) => ({ ...prev, decoration }))
            }
            onUploadCover={handleUploadCover}
            onDeleteMedia={handleDeleteMedia}
          />

          <JsonInspectorModal
            open={jsonModalOpen}
            page={activePage}
            onClose={() => setJsonModalOpen(false)}
          />
        </>
      )}
    </div>
  );
}
