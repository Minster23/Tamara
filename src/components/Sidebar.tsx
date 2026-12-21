import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { JournalPageSummary, PageId } from '../../shared/types';

interface SidebarProps {
  pages: JournalPageSummary[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onCreatePage: (parentId?: PageId | null) => void;
  onDeletePage: (id: PageId) => void;
  onOpenSettings: () => void;
  isDark: boolean;
}

export function Sidebar({
  pages,
  searchQuery,
  onSearchChange,
  onCreatePage,
  onDeletePage,
  onOpenSettings,
  isDark,
}: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const favorites = pages.filter((p) => p.isFavorite);

  // Build parent -> children map for nested page tree
  const childrenMap = new Map<PageId | null, JournalPageSummary[]>();
  const pageIds = new Set(pages.map((p) => p.id));

  for (const page of pages) {
    // If searching or parent was deleted/filtered out, show at root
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
            onClick={() => navigate(pageUrl)}
            style={{ paddingLeft: `${8 + depth * 14}px` }}
            className={`group flex items-center justify-between gap-1 rounded-lg pr-2 py-1.5 text-sm cursor-pointer transition-colors ${
              isActive
                ? isDark
                  ? 'bg-stone-800 text-stone-100 font-medium'
                  : 'bg-stone-200/80 text-stone-900 font-medium'
                : isDark
                  ? 'text-stone-300 hover:bg-stone-800/60'
                  : 'text-stone-700 hover:bg-stone-200/50'
            }`}
          >
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (hasKids) toggleCollapse(page.id);
                }}
                className={`p-0.5 rounded shrink-0 ${
                  hasKids
                    ? 'hover:bg-stone-500/15 text-stone-400'
                    : 'opacity-0 pointer-events-none'
                }`}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
              <span className="text-sm shrink-0">{page.decoration.icon}</span>
              <span className="truncate text-[13px]">
                {page.title || 'Untitled'}
              </span>
            </div>

            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <button
                type="button"
                title="Add sub-page inside"
                onClick={(e) => {
                  e.stopPropagation();
                  setCollapsed((prev) => ({ ...prev, [page.id]: false }));
                  onCreatePage(page.id);
                }}
                className={`p-1 rounded ${
                  isDark
                    ? 'hover:bg-stone-700 text-stone-400 hover:text-stone-200'
                    : 'hover:bg-stone-300/70 text-stone-400 hover:text-stone-700'
                }`}
              >
                <Plus className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Delete page"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeletePage(page.id);
                }}
                className={`p-1 rounded ${
                  isDark
                    ? 'hover:bg-stone-700 text-stone-400 hover:text-rose-400'
                    : 'hover:bg-stone-300/70 text-stone-400 hover:text-rose-600'
                }`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {hasKids && !isCollapsed && (
            <div className="space-y-0.5">{renderTreeNodes(page.id, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  return (
    <aside
      className={`w-64 shrink-0 border-r flex flex-col h-full select-none ${
        isDark
          ? 'bg-stone-900 border-stone-800 text-stone-100'
          : 'bg-stone-50 border-stone-200 text-stone-800'
      }`}
    >
      {/* Brand header + Gear Settings */}
      <div className="px-3.5 py-3 flex items-center justify-between border-b border-inherit">
        <div className="flex items-center gap-2 font-bold text-sm tracking-tight">
          <Sparkles className="w-4 h-4 text-amber-600" />
          <span>Tamara</span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings & Preferences"
            className={`p-1.5 rounded-md transition-colors ${
              isDark
                ? 'hover:bg-stone-800 text-stone-400 hover:text-stone-100'
                : 'hover:bg-stone-200 text-stone-500 hover:text-stone-900'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onCreatePage(null)}
            title="New page"
            className={`p-1.5 rounded-md transition-colors ${
              isDark
                ? 'hover:bg-stone-800 text-stone-300'
                : 'hover:bg-stone-200 text-stone-600'
            }`}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-3">
        <div
          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs ${
            isDark
              ? 'bg-stone-950 border-stone-800 text-stone-200'
              : 'bg-white border-stone-200 text-stone-800'
          }`}
        >
          <Search className="w-3.5 h-3.5 text-stone-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search pages..."
            className="w-full bg-transparent outline-none placeholder:text-stone-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="text-stone-400 hover:text-stone-600"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Favorites + Nested Page Tree */}
      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-4">
        {favorites.length > 0 && !searchQuery.trim() && (
          <div>
            <div className="px-2.5 mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
              <span>Favorites</span>
            </div>
            <div className="space-y-0.5">
              {favorites.map((page) => {
                const pageUrl = `/page/${page.id}`;
                const isActive = location.pathname === pageUrl;
                return (
                  <div
                    key={`fav-${page.id}`}
                    onClick={() => navigate(pageUrl)}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] cursor-pointer transition-colors ${
                      isActive
                        ? isDark
                          ? 'bg-stone-800 text-stone-100 font-medium'
                          : 'bg-stone-200/80 text-stone-900 font-medium'
                        : isDark
                          ? 'text-stone-300 hover:bg-stone-800/60'
                          : 'text-stone-700 hover:bg-stone-200/50'
                    }`}
                  >
                    <span className="shrink-0">{page.decoration.icon}</span>
                    <span className="truncate">{page.title || 'Untitled'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div className="px-2.5 mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            <span>Pages ({pages.length})</span>
          </div>
          {pages.length === 0 ? (
            <p className="px-2.5 py-4 text-xs text-stone-400">
              {searchQuery ? 'No matching pages.' : 'No pages yet.'}
            </p>
          ) : (
            <div className="space-y-0.5">{renderTreeNodes(null, 0)}</div>
          )}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="p-3 border-t border-inherit flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onCreatePage(null)}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-colors ${
            isDark
              ? 'bg-stone-800 hover:bg-stone-700 text-stone-100'
              : 'bg-stone-900 hover:bg-stone-800 text-white'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Page</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings"
          className={`p-2 rounded-lg border transition-colors ${
            isDark
              ? 'border-stone-800 hover:bg-stone-800 text-stone-300'
              : 'border-stone-200 hover:bg-stone-200/70 text-stone-600'
          }`}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
