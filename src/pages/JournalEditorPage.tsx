import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Braces,
  Check,
  ChevronRight,
  FilePlus2,
  Loader2,
  MessageSquareText,
  Palette,
  PanelLeft,
  Pencil,
  Plus,
  Settings,
  Star,
} from 'lucide-react';
import {
  asPageId,
  createBlock,
  createBlockId,
  createDefaultDecoration,
  type CoverAspectRatio,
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
import { PageIcon } from '../components/PageIcon';
import { useResponsive } from '../responsive';
import { FONT_CLASSES } from '../theme';

type SaveStatus = 'saved' | 'saving' | 'error';

interface JournalEditorPageProps {
  pages: JournalPageSummary[];
  activeTheme: PageTheme;
  preferences: UserPreferences;
  aiRefreshTick: number;
  onToggleSidebar: () => void;
  onCreatePage: () => void;
  onOpenSettings: () => void;
  onPageSummaryChange: (summary: JournalPageSummary) => void;
  onRefreshPages: () => Promise<void>;
  onChangeGlobalTheme: (theme: PageTheme) => void;
}

export function JournalEditorPage({
  pages,
  activeTheme,
  preferences,
  aiRefreshTick,
  onToggleSidebar,
  onCreatePage,
  onOpenSettings,
  onPageSummaryChange,
  onRefreshPages,
  onChangeGlobalTheme,
}: JournalEditorPageProps) {
  const { pageId } = useParams<{ pageId: string }>();
  const navigate = useNavigate();
  const { layout } = useResponsive();

  const [activePage, setActivePage] = useState<JournalPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [decorateOpen, setDecorateOpen] = useState(false);
  const [mobileEditing, setMobileEditing] = useState(false);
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
        const firstBlock = full.content.blocks[0];
        const isFreshUntitled =
          full.title.startsWith('Untitled') &&
          full.content.blocks.length === 1 &&
          firstBlock?.type === 'paragraph' &&
          firstBlock.text.trim() === '';
        setMobileEditing(isFreshUntitled);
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
  }, [pageId]);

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
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave]
  );

  const handleUploadMedia = async (file: File): Promise<MediaAsset> => {
    if (!activePage) throw new Error('No active page');
    const asset = await uploadMedia(file, activePage.id);
    setActivePage((prev) =>
      prev ? { ...prev, media: [asset, ...prev.media] } : prev
    );
    return asset;
  };

  const handleUploadCover = async (
    file: File,
    aspectRatio: CoverAspectRatio
  ) => {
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
            aspectRatio,
          },
        },
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cover upload failed');
    }
  };

  const handleUploadIcon = async (
    file: File,
    ratio: '1:1' | '4:3' | '3:4' | '16:9'
  ) => {
    try {
      const asset = await handleUploadMedia(file);
      mutateActivePage((prev) => ({
        ...prev,
        decoration: {
          ...prev.decoration,
          icon: asset.storagePath,
          iconMediaId: asset.id,
          iconRatio: ratio,
        },
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Icon upload failed');
    }
  };

  const handleDeleteMedia = async (mediaId: MediaId) => {
    try {
      await deleteMedia(mediaId);
      setActivePage((prev) => {
        if (!prev) return prev;
        const nextDecoration: PageDecoration = {
          ...prev.decoration,
          ...(prev.decoration.cover.type === 'image' &&
          prev.decoration.cover.mediaId === mediaId
            ? { cover: { type: 'none' } }
            : {}),
          ...(prev.decoration.iconMediaId === mediaId
            ? { icon: '📓', iconMediaId: undefined, iconRatio: '1:1' }
            : {}),
        };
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
    if (layout.mode === 'phone') setMobileEditing(true);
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
    if (layout.mode === 'phone') setMobileEditing(true);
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

  const isReadOnly = layout.mode === 'phone' && !mobileEditing;

  const contentPadding =
    layout.mode === 'phone'
      ? 'px-4'
      : layout.mode === 'tablet'
        ? 'px-8'
        : 'px-12';

  return (
    <div className="flex-1 flex min-w-0 h-full bg-canvas text-ink">
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Responsive Top Bar (Phone: compact, Tablet: medium, Desktop: full) */}
        <header className="h-12 shrink-0 px-3 sm:px-4 border-b border-line bg-canvas flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            {layout.mode !== 'phone' && (
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-label="Toggle pages menu"
                title="Pages"
                className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors shrink-0"
              >
                <PanelLeft className="w-4 h-4" />
                {layout.mode === 'tablet' && (
                  <span className="text-xs font-medium">Pages</span>
                )}
              </button>
            )}

            <nav
              aria-label="Page hierarchy"
              className="flex items-center gap-1 text-xs sm:text-sm min-w-0 overflow-hidden"
            >
              {layout.mode !== 'phone' &&
                breadcrumbs.map((crumb) => (
                  <div
                    key={crumb.id}
                    className="flex items-center gap-1 min-w-0"
                  >
                    <button
                      type="button"
                      onClick={() => navigate(`/page/${crumb.id}`)}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors truncate max-w-[130px]"
                    >
                      <PageIcon icon={crumb.icon} size="xs" />
                      <span className="truncate">{crumb.title}</span>
                    </button>
                    <ChevronRight className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                  </div>
                ))}
              {activePage && (
                <div className="flex items-center gap-1.5 font-medium text-ink truncate">
                  <PageIcon
                    icon={activePage.decoration.icon}
                    ratio={activePage.decoration.iconRatio}
                    size="xs"
                  />
                  <span className="truncate">
                    {activePage.title || 'Untitled'}
                  </span>
                </div>
              )}
            </nav>
          </div>

          {activePage && (
            <div className="flex items-center gap-1.5 shrink-0">
              {layout.mode !== 'phone' && (
                <span className="inline-flex items-center gap-1 text-xs text-ink-subtle mr-1">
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
              )}

              {/* Mobile Edit Mode Toggle on Top Bar */}
              {layout.mode === 'phone' && (
                <button
                  type="button"
                  onClick={() => setMobileEditing((v) => !v)}
                  aria-pressed={mobileEditing}
                  className={`inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 ${
                    mobileEditing
                      ? 'bg-accent text-accent-ink hover:bg-accent-hover'
                      : 'border border-line bg-surface text-ink hover:bg-surface-hover'
                  }`}
                >
                  {mobileEditing ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Done</span>
                    </>
                  ) : (
                    <>
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </>
                  )}
                </button>
              )}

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
                className="min-h-9 min-w-9 flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
              >
                <Star
                  className={`w-4 h-4 ${
                    activePage.isFavorite
                      ? 'text-accent fill-accent'
                      : 'text-ink-subtle'
                  }`}
                />
              </button>

              {/* Tablet & Desktop actions live in the top bar; Phone uses bottom nav */}
              {layout.mode !== 'phone' && (
                <>
                  <button
                    type="button"
                    onClick={() => setAiFocusTrigger((n) => n + 1)}
                    title="Ask Page AI (Ctrl/Cmd + J)"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors duration-150"
                  >
                    <MessageSquareText className="w-3.5 h-3.5 text-accent" />
                    <span>Ask AI</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setJsonModalOpen(true)}
                    title="Inspect JSON"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
                  >
                    <Braces className="w-3.5 h-3.5" />
                    {layout.mode === 'desktop' && <span>JSON</span>}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDecorateOpen((v) => !v)}
                    title="Style page"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      decorateOpen
                        ? 'bg-accent-soft text-accent'
                        : 'text-ink-muted hover:text-ink hover:bg-surface-hover'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Style</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenSettings}
                    aria-label="Open settings"
                    title="Settings"
                    className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </>
              )}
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
                readOnly={isReadOnly}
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
                onUploadIcon={handleUploadIcon}
                onOpenDecorate={() => setDecorateOpen(true)}
              />

              <div
                className={`mx-auto ${contentPadding} ${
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
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => void handleCreateSubpage()}
                          className="inline-flex items-center gap-1 hover:text-accent transition-colors"
                        >
                          <FilePlus2 className="w-3.5 h-3.5" />
                          <span>New sub-page</span>
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {childPages.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          onClick={() => navigate(`/page/${child.id}`)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface/70 hover:bg-surface-hover text-xs font-medium text-ink transition-colors"
                        >
                          <PageIcon
                            icon={child.decoration.icon}
                            ratio={child.decoration.iconRatio}
                            size="xs"
                          />
                          <span>{child.title || 'Untitled'}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-ink-subtle" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <BlockEditor
                  content={activePage.content}
                  readOnly={isReadOnly}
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

        {/* Phone Bottom Navigation Bar (44px+ touch targets, <= 5 actions) */}
        {layout.showBottomNav && activePage && (
          <nav
            aria-label="Mobile actions"
            className="shrink-0 border-t border-line bg-sidebar px-2 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1"
          >
            <button
              type="button"
              onClick={onToggleSidebar}
              className="min-h-11 flex flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-medium text-ink-muted hover:text-ink hover:bg-surface-hover"
            >
              <PanelLeft className="w-4 h-4" />
              <span>Pages</span>
            </button>
            <button
              type="button"
              onClick={onCreatePage}
              className="min-h-11 flex flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-medium text-ink-muted hover:text-ink hover:bg-surface-hover"
            >
              <Plus className="w-4 h-4" />
              <span>New</span>
            </button>
            <button
              type="button"
              onClick={() => setAiFocusTrigger((n) => n + 1)}
              className="min-h-11 flex flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-medium text-accent hover:bg-accent-soft"
            >
              <MessageSquareText className="w-4 h-4" />
              <span>AI</span>
            </button>
            <button
              type="button"
              onClick={() => setDecorateOpen((v) => !v)}
              className={`min-h-11 flex flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-medium ${
                decorateOpen
                  ? 'bg-accent-soft text-accent'
                  : 'text-ink-muted hover:text-ink hover:bg-surface-hover'
              }`}
            >
              <Palette className="w-4 h-4" />
              <span>Style</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-11 flex flex-col items-center justify-center gap-0.5 rounded-md text-[11px] font-medium text-ink-muted hover:text-ink hover:bg-surface-hover"
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </button>
          </nav>
        )}
      </div>

      {/* Right Decoration Panel & JSON Modal */}
      {activePage && (
        <>
          <DecorationPanel
            open={decorateOpen}
            activeTheme={activeTheme}
            decoration={activePage.decoration}
            media={activePage.media}
            onClose={() => setDecorateOpen(false)}
            onChange={(decoration) =>
              mutateActivePage((prev) => ({ ...prev, decoration }))
            }
            onChangeGlobalTheme={onChangeGlobalTheme}
            onUploadCover={handleUploadCover}
            onUploadIcon={handleUploadIcon}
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
