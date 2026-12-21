import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Braces,
  Check,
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
import { FONT_CLASSES } from '../theme';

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

  // Cmd/Ctrl + J focuses inline Page AI
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setAiFocusTrigger((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
        title: 'Untitled sub-page',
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

  const fontClass = activePage
    ? FONT_CLASSES[activePage.decoration.font].className
    : 'font-sans';

  return (
    <div className="flex-1 flex min-w-0 h-full bg-canvas text-ink">
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Quiet Single-Palette Top Bar */}
        <header className="h-12 shrink-0 px-3 sm:px-4 border-b border-line bg-canvas flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle sidebar"
              title="Toggle sidebar"
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors shrink-0"
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            <nav
              aria-label="Page hierarchy"
              className="flex items-center gap-1 text-xs sm:text-sm min-w-0 overflow-hidden"
            >
              {breadcrumbs.map((crumb) => (
                <div key={crumb.id} className="flex items-center gap-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/page/${crumb.id}`)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors truncate max-w-[130px]"
                  >
                    <span aria-hidden="true">{crumb.icon}</span>
                    <span className="truncate">{crumb.title}</span>
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                </div>
              ))}
              {activePage && (
                <div className="flex items-center gap-1.5 font-medium text-ink truncate">
                  <span aria-hidden="true">{activePage.decoration.icon}</span>
                  <span className="truncate">
                    {activePage.title || 'Untitled'}
                  </span>
                </div>
              )}
            </nav>
          </div>

          {activePage && (
            <div className="flex items-center gap-1 shrink-0">
              <span className="hidden md:inline-flex items-center gap-1 text-xs text-ink-subtle mr-2">
                {saveStatus === 'saving' && (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                )}
                {saveStatus === 'saved' && (
                  <>
                    <Check className="w-3.5 h-3.5 text-accent" />
                    <span>Saved</span>
                  </>
                )}
                {saveStatus === 'error' && (
                  <span className="text-danger">Save error</span>
                )}
              </span>

              <button
                type="button"
                aria-label="Toggle favorite"
                title="Favorite"
                onClick={() =>
                  mutateActivePage((prev) => ({
                    ...prev,
                    isFavorite: !prev.isFavorite,
                  }))
                }
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
              >
                <Star
                  className={`w-4 h-4 ${
                    activePage.isFavorite
                      ? 'text-accent fill-accent'
                      : 'text-ink-subtle'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => setAiFocusTrigger((n) => n + 1)}
                title="Ask Page AI (Ctrl/Cmd + J)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-accent" />
                <span className="hidden sm:inline">Ask AI</span>
              </button>

              <button
                type="button"
                onClick={() => setJsonModalOpen(true)}
                title="Inspect JSON"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
              >
                <Braces className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">JSON</span>
              </button>

              <button
                type="button"
                onClick={() => setDecorateOpen((v) => !v)}
                title="Decorate page"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  decorateOpen
                    ? 'bg-accent-soft text-accent'
                    : 'text-ink-muted hover:text-ink hover:bg-surface-hover'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Style</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Open settings"
                title="Settings"
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          )}
        </header>

        {errorMsg && (
          <div className="px-4 py-2 bg-danger-soft border-b border-line text-danger text-xs flex items-center justify-between">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="underline font-medium"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Editor Canvas */}
        <main className={`flex-1 overflow-y-auto ${fontClass}`}>
          {loading ? (
            <div className="h-full flex items-center justify-center text-sm text-ink-muted">
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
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
                    ? 'max-w-[960px]'
                    : 'max-w-[700px]'
                }`}
              >
                {/* Quiet Collapsible Per-Page AI */}
                <InlinePageAi
                  page={activePage}
                  aiRefreshTick={aiRefreshTick}
                  focusTrigger={aiFocusTrigger}
                  onOpenSettings={onOpenSettings}
                  onInsertParagraphs={handleInsertAiParagraphs}
                  onInsertCallout={handleInsertAiCallout}
                />

                {/* Child Sub-pages Strip */}
                {childPages.length > 0 && (
                  <div className="mb-6 space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium text-ink-subtle">
                      <span>Sub-pages ({childPages.length})</span>
                      <button
                        type="button"
                        onClick={() => void handleCreateSubpage()}
                        className="inline-flex items-center gap-1 hover:text-accent transition-colors"
                      >
                        <FilePlus2 className="w-3.5 h-3.5" />
                        <span>New sub-page</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {childPages.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => navigate(`/page/${child.id}`)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface/70 hover:bg-surface-hover text-xs font-medium text-ink transition-colors"
                        >
                          <span aria-hidden="true">{child.decoration.icon}</span>
                          <span>{child.title || 'Untitled'}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-ink-subtle" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <BlockEditor
                  content={activePage.content}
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
            <div className="h-full flex items-center justify-center text-sm text-ink-muted">
              Page not found.
            </div>
          )}
        </main>
      </div>

      {/* Right Decoration Panel & JSON Modal */}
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
