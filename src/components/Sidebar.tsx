import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { JournalPageSummary, PageId } from '../../shared/types';
import { PageIcon } from './PageIcon';

interface SidebarProps {
  pages: JournalPageSummary[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onCreatePage: (parentId?: PageId | null) => void;
  onDeletePage: (id: PageId) => void;
  onOpenSettings: () => void;
  onCloseMobile?: () => void;
}

export function Sidebar({
  pages,
  searchQuery,
  onSearchChange,
  onCreatePage,
  onDeletePage,
  onOpenSettings,
  onCloseMobile,
}: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const favorites = pages.filter((p) => p.isFavorite);

  const childrenMap = new Map<PageId | null, JournalPageSummary[]>();
  const pageIds = new Set(pages.map((p) => p.id));

  for (const page of pages) {
    const effectiveParent =
      searchQuery.trim() || !page.parentId || !pageIds.has(page.parentId)
        ? null
        : page.parentId;
    const list = childrenMap.get(effectiveParent) ?? [];
    list.push(page);
    childrenMap.set(effectiveParent, list);
  }

  const toggleCollapse = (id: PageId) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openPage = (url: string) => {
    navigate(url);
    onCloseMobile?.();
  };

  const renderTreeNodes = (
    parentId: PageId | null,
    depth = 0
  ): React.ReactNode => {
    const nodes = childrenMap.get(parentId) ?? [];
    return nodes.map((page) => {
      const pageUrl = `/page/${page.id}`;
      const isActive = location.pathname === pageUrl;
      const kids = childrenMap.get(page.id) ?? [];
      const hasKids = kids.length > 0;
      const isCollapsed = Boolean(collapsed[page.id]);

      return (
        <div key={page.id}>
          <div
            onClick={() => openPage(pageUrl)}
            style={{ paddingLeft: `${8 + depth * 14}px` }}
            className={`group flex items-center justify-between gap-1 rounded-lg pr-2 py-1.5 text-sm cursor-pointer transition-colors duration-150 ${
              isActive
                ? 'bg-accent-soft text-accent font-medium'
                : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                aria-label={isCollapsed ? 'Expand sub-pages' : 'Collapse sub-pages'}
                onClick={(e) => {
                  e.stopPropagation();
                  if (hasKids) toggleCollapse(page.id);
                }}
                className={`p-0.5 rounded shrink-0 transition-colors ${
                  hasKids
                    ? 'hover:bg-surface text-ink-subtle'
                    : 'opacity-0 pointer-events-none'
                }`}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
              <PageIcon
                icon={page.decoration.icon}
                ratio={page.decoration.iconRatio}
                size="xs"
              />
              <span className="truncate text-[13.5px]">
                {page.title || 'Untitled'}
              </span>
            </div>

            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
              <button
                type="button"
                aria-label="Add sub-page"
                title="Add sub-page"
                onClick={(e) => {
                  e.stopPropagation();
                  setCollapsed((prev) => ({ ...prev, [page.id]: false }));
                  onCreatePage(page.id);
                  onCloseMobile?.();
                }}
                className="p-1 rounded hover:bg-surface text-ink-subtle hover:text-ink"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Delete page"
                title="Delete page"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeletePage(page.id);
                }}
                className="p-1 rounded hover:bg-danger-soft text-ink-subtle hover:text-danger"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {hasKids && !isCollapsed && (
            <div className="space-y-0.5 mt-0.5">
              {renderTreeNodes(page.id, depth + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <aside className="w-64 shrink-0 border-r border-line bg-sidebar text-ink flex flex-col h-full select-none">
      {/* Brand header */}
      <div className="h-12 px-3.5 flex items-center justify-between border-b border-line">
        <div className="flex items-center gap-2 font-semibold text-sm tracking-tight text-ink">
          <BookOpen className="w-4 h-4 text-accent" />
          <span>Tamara</span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Settings"
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              onCreatePage(null);
              onCloseMobile?.();
            }}
            aria-label="New page"
            title="New page"
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-3">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-line bg-canvas text-xs focus-within:border-accent transition-colors">
          <Search className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search pages"
            placeholder="Search pages..."
            className="w-full bg-transparent outline-none text-ink placeholder:text-ink-subtle"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
              className="text-ink-subtle hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Page Tree */}
      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-5">
        {favorites.length > 0 && !searchQuery.trim() && (
          <div>
            <div className="px-2.5 mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
              <Star className="w-3 h-3 text-accent fill-accent" />
              <span>Favorites</span>
            </div>
            <div className="space-y-0.5">
              {favorites.map((page) => {
                const pageUrl = `/page/${page.id}`;
                const isActive = location.pathname === pageUrl;
                return (
                  <div
                    key={`fav-${page.id}`}
                    onClick={() => openPage(pageUrl)}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13.5px] cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-accent-soft text-accent font-medium'
                        : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
                    }`}
                  >
                    <PageIcon
                      icon={page.decoration.icon}
                      ratio={page.decoration.iconRatio}
                      size="xs"
                    />
                    <span className="truncate">{page.title || 'Untitled'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div className="px-2.5 mb-1.5 flex items-center justify-between text-xs font-medium text-ink-subtle">
            <span>Pages</span>
            <span>{pages.length}</span>
          </div>
          {pages.length === 0 ? (
            <p className="px-2.5 py-4 text-xs text-ink-subtle">
              {searchQuery ? 'No matching pages.' : 'No pages yet.'}
            </p>
          ) : (
            <div className="space-y-0.5">{renderTreeNodes(null, 0)}</div>
          )}
        </div>
      </div>

      {/* Bottom Action */}
      <div className="p-3 border-t border-line flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            onCreatePage(null);
            onCloseMobile?.();
          }}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New page</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          title="Settings"
          className="p-2 rounded-lg border border-line text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
