import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  GanttChart,
  GripVertical,
  Kanban,
  Palette,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  createShortId,
  WIDGET_STYLES,
  type GanttBlock,
  type KanbanBlock,
  type TimelineBlock,
  type TimelineStatus,
  type WidgetStyle,
} from '../../shared/types';
import { useResponsive } from '../responsive';

// ---------------------------------------------------------------------------
// Shared Unique Widget Style System (strictly under Tamara's single palette)
// ---------------------------------------------------------------------------
interface WidgetStyleTokens {
  label: string;
  desc: string;
  shell: string;
  headerTitle: string;
  card: string;
  barRadius: string;
  barFill: string;
  badge: string;
  rowPadding: string;
}

const WIDGET_STYLE_TOKENS: Record<WidgetStyle, WidgetStyleTokens> = {
  minimal: {
    label: 'Plain',
    desc: 'Flat hairline frame',
    shell: 'rounded-lg border border-line bg-canvas p-4',
    headerTitle: 'font-semibold text-sm text-ink',
    card: 'rounded-md border border-line bg-canvas',
    barRadius: 'rounded-sm',
    barFill: 'bg-accent text-accent-ink',
    badge: 'rounded-sm bg-accent-soft text-accent',
    rowPadding: 'py-2.5 px-3',
  },
  editorial: {
    label: 'Editorial',
    desc: 'Ruled Swiss ledger',
    shell:
      'rounded-none border-t-2 border-t-ink border-x border-b border-line bg-canvas p-4 sm:p-5',
    headerTitle: 'font-display text-base font-semibold tracking-tight text-ink',
    card: 'rounded-none border-b border-line bg-transparent',
    barRadius: 'rounded-none',
    barFill: 'bg-ink text-canvas',
    badge: 'rounded-none border border-line-strong text-ink-muted',
    rowPadding: 'py-3 px-2',
  },
  blueprint: {
    label: 'Ledger',
    desc: 'Ruled table & tabular dates',
    shell: 'rounded-md border border-line-strong bg-canvas p-4',
    headerTitle: 'font-mono text-xs font-semibold tracking-tight text-ink',
    card: 'rounded-sm border border-line-strong bg-canvas',
    barRadius: 'rounded-sm',
    barFill: 'bg-accent text-accent-ink',
    badge: 'rounded-sm font-mono bg-surface text-ink-muted border border-line',
    rowPadding: 'py-2 px-2.5',
  },
  elevated: {
    label: 'Raised',
    desc: 'Elevated card surface',
    shell: 'rounded-lg border border-line bg-elevated shadow-sm p-4 sm:p-5',
    headerTitle: 'font-semibold text-sm text-ink',
    card: 'rounded-md border border-line bg-canvas',
    barRadius: 'rounded-md',
    barFill: 'bg-accent text-accent-ink',
    badge: 'rounded-sm bg-accent-soft text-accent font-medium',
    rowPadding: 'py-2.5 px-3',
  },
  glass: {
    label: 'Tinted',
    desc: 'Soft neutral container',
    shell: 'rounded-lg border border-line bg-surface p-4',
    headerTitle: 'font-semibold text-sm text-ink',
    card: 'rounded-md border border-line bg-elevated',
    barRadius: 'rounded-md',
    barFill: 'bg-accent-soft border border-accent/40 text-accent',
    badge: 'rounded-sm bg-surface text-ink-muted border border-line',
    rowPadding: 'py-2.5 px-3',
  },
  compact: {
    label: 'Compact',
    desc: 'High-density layout',
    shell: 'rounded-md border border-line bg-canvas p-3',
    headerTitle: 'font-semibold text-xs text-ink',
    card: 'rounded-sm border border-line bg-surface/50',
    barRadius: 'rounded-sm',
    barFill: 'bg-accent text-accent-ink',
    badge: 'rounded-sm bg-accent-soft text-accent',
    rowPadding: 'py-1.5 px-2.5',
  },
};

function getTokens(style?: WidgetStyle): WidgetStyleTokens {
  return WIDGET_STYLE_TOKENS[style ?? 'minimal'];
}

interface WidgetStylePickerProps {
  value: WidgetStyle;
  onChange: (style: WidgetStyle) => void;
}

function WidgetStylePicker({ value, onChange }: WidgetStylePickerProps) {
  const [open, setOpen] = useState(false);
  const { layout } = useResponsive();
  const isPhone = layout.mode === 'phone';

  const optionsList = (
    <div className="space-y-1">
      {WIDGET_STYLES.map((key) => {
        const t = WIDGET_STYLE_TOKENS[key];
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => {
              onChange(key);
              setOpen(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-md flex items-center justify-between gap-2 transition-colors ${
              active
                ? 'bg-accent-soft text-accent'
                : 'hover:bg-surface-hover text-ink'
            }`}
          >
            <div className="min-w-0">
              <div className="text-xs font-medium leading-tight">{t.label}</div>
              <div className="text-[11px] text-ink-subtle truncate">
                {t.desc}
              </div>
            </div>
            {active && <Check className="w-4 h-4 shrink-0" />}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Change widget style"
        title="Change widget style"
        className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors ${
          open
            ? 'bg-accent-soft text-accent'
            : 'text-ink-muted hover:text-ink hover:bg-surface-hover'
        }`}
      >
        <Palette className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">
          {WIDGET_STYLE_TOKENS[value].label}
        </span>
      </button>

      {open &&
        (isPhone ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Widget style settings"
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 animate-fade-in"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-xl border border-line-strong bg-elevated text-ink shadow-lg p-4 space-y-3 animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Widget style</span>
                <button
                  type="button"
                  aria-label="Close style settings"
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {optionsList}
            </div>
          </div>
        ) : (
          <div className="absolute right-0 top-full mt-1.5 z-40 w-52 rounded-lg border border-line-strong bg-elevated shadow-md p-1.5 space-y-1 animate-scale-in">
            <div className="px-2 py-1 text-[11px] font-medium text-ink-subtle">
              Widget style
            </div>
            {optionsList}
          </div>
        ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. KANBAN WIDGET — Drag-and-drop cards + 6 Unique Styles
// ---------------------------------------------------------------------------
interface KanbanWidgetProps {
  block: KanbanBlock;
  readOnly?: boolean;
  onChange: (updated: KanbanBlock) => void;
}

export function KanbanWidget({
  block,
  readOnly = false,
  onChange,
}: KanbanWidgetProps) {
  const [newCardText, setNewCardText] = useState<Record<string, string>>({});
  const [draggedCard, setDraggedCard] = useState<{
    colId: string;
    cardId: string;
  } | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const kanbanDragRef = useRef<{
    active: boolean;
    colId: string;
    cardId: string;
    overColId: string | null;
  }>({ active: false, colId: '', cardId: '', overColId: null });

  const { layout } = useResponsive();
  const styleKey: WidgetStyle = block.widgetStyle ?? 'minimal';
  const tokens = getTokens(styleKey);

  const kanbanGridClass =
    layout.kanbanColumns === 1
      ? 'grid-cols-1'
      : layout.kanbanColumns === 2
        ? 'grid-cols-2'
        : 'grid-cols-3';

  const moveCard = (sourceColId: string, cardId: string, targetColId: string) => {
    if (!targetColId || sourceColId === targetColId) return;
    const sourceCol = block.columns.find((c) => c.id === sourceColId);
    const card = sourceCol?.cards.find((c) => c.id === cardId);
    if (!card) return;
    onChange({
      ...block,
      columns: block.columns.map((col) => {
        if (col.id === sourceColId) {
          return {
            ...col,
            cards: col.cards.filter((c) => c.id !== card.id),
          };
        }
        if (col.id === targetColId) {
          return { ...col, cards: [...col.cards, card] };
        }
        return col;
      }),
    });
  };

  // Pointer-event Kanban card drag (works on both Mobile Touch & Desktop Mouse)
  useEffect(() => {
    if (!draggedCard) return;

    const handleMove = (e: PointerEvent) => {
      if (!kanbanDragRef.current.active) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const colEl = el?.closest<HTMLElement>(
        `[data-kanban-board="${block.id}"][data-kanban-col-id]`
      );
      const colId = colEl?.dataset['kanbanColId'] ?? null;
      if (colId !== kanbanDragRef.current.overColId) {
        kanbanDragRef.current.overColId = colId;
        setDragOverCol(colId);
      }
    };

    const handleUp = () => {
      if (!kanbanDragRef.current.active) return;
      const { colId, cardId, overColId } = kanbanDragRef.current;
      kanbanDragRef.current = {
        active: false,
        colId: '',
        cardId: '',
        overColId: null,
      };
      setDraggedCard(null);
      setDragOverCol(null);
      if (overColId && overColId !== colId) {
        moveCard(colId, cardId, overColId);
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  });

  const addCard = (colId: string) => {
    const title = (newCardText[colId] ?? '').trim();
    if (!title) return;
    onChange({
      ...block,
      columns: block.columns.map((col) =>
        col.id === colId
          ? {
              ...col,
              cards: [
                ...col.cards,
                { id: createShortId('card'), title, tag: 'task' },
              ],
            }
          : col
      ),
    });
    setNewCardText((prev) => ({ ...prev, [colId]: '' }));
  };

  const deleteCard = (colId: string, cardId: string) => {
    onChange({
      ...block,
      columns: block.columns.map((col) =>
        col.id === colId
          ? { ...col, cards: col.cards.filter((c) => c.id !== cardId) }
          : col
      ),
    });
  };

  const addColumn = () => {
    onChange({
      ...block,
      columns: [
        ...block.columns,
        { id: createShortId('col'), title: 'New column', cards: [] },
      ],
    });
  };

  return (
    <div className={`my-2 space-y-3.5 transition-all ${tokens.shell}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Kanban className="w-4 h-4 text-accent shrink-0" />
          {readOnly ? (
            <span className={`truncate ${tokens.headerTitle}`}>
              {block.title || 'Kanban board'}
            </span>
          ) : (
            <input
              type="text"
              value={block.title}
              onChange={(e) => onChange({ ...block, title: e.target.value })}
              aria-label="Kanban board title"
              className={`bg-transparent outline-none flex-1 min-w-0 ${tokens.headerTitle}`}
              placeholder="Kanban board"
            />
          )}
        </div>
        {!readOnly && (
          <div className="flex items-center gap-1 shrink-0">
            <WidgetStylePicker
              value={styleKey}
              onChange={(widgetStyle) => onChange({ ...block, widgetStyle })}
            />
            <button
              type="button"
              onClick={addColumn}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Column</span>
            </button>
          </div>
        )}
      </div>

      <div
        className={`grid ${kanbanGridClass} gap-3 overflow-x-auto ${
          draggedCard ? 'select-none' : ''
        }`}
      >
        {block.columns.map((col) => (
          <div
            key={col.id}
            data-kanban-board={block.id}
            data-kanban-col-id={col.id}
            className={`p-2.5 flex flex-col gap-2 min-h-[120px] transition-colors ${tokens.card} ${
              dragOverCol === col.id && draggedCard?.colId !== col.id
                ? '!border-accent bg-accent-soft/25'
                : ''
            }`}
          >
            <div className="flex items-center justify-between gap-1 px-1">
              {readOnly ? (
                <span className="text-xs font-semibold text-ink truncate">
                  {col.title}
                </span>
              ) : (
                <input
                  type="text"
                  value={col.title}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      columns: block.columns.map((c) =>
                        c.id === col.id ? { ...c, title: e.target.value } : c
                      ),
                    })
                  }
                  aria-label="Column title"
                  className="text-xs font-semibold bg-transparent outline-none w-full text-ink"
                />
              )}
              <span className={`text-[11px] px-1.5 py-0.5 ${tokens.badge}`}>
                {col.cards.length}
              </span>
            </div>

            <div className="space-y-1.5 flex-1">
              {col.cards.map((card) => {
                const isThisCardDragged = draggedCard?.cardId === card.id;
                return (
                  <div
                    key={card.id}
                    className={`group/card border border-line bg-surface/60 text-xs flex items-start gap-2 transition-colors ${
                      isThisCardDragged
                        ? 'opacity-45 border-accent bg-accent-soft/40'
                        : readOnly
                          ? ''
                          : 'hover:border-line-strong'
                    } ${tokens.barRadius} ${tokens.rowPadding}`}
                  >
                    {!readOnly && (
                      <button
                        type="button"
                        aria-label="Drag card to another column"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          kanbanDragRef.current = {
                            active: true,
                            colId: col.id,
                            cardId: card.id,
                            overColId: col.id,
                          };
                          setDraggedCard({ colId: col.id, cardId: card.id });
                          setDragOverCol(col.id);
                        }}
                        className="p-1 -ml-1 text-ink-subtle hover:text-ink cursor-grab active:cursor-grabbing touch-none select-none shrink-0"
                        title="Drag to move column"
                      >
                        <GripVertical className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="leading-snug text-ink break-words">
                        {card.title}
                      </div>
                      {card.tag && (
                        <span
                          className={`inline-block text-[10px] px-1.5 py-0.5 ${tokens.badge}`}
                        >
                          {card.tag}
                        </span>
                      )}
                    </div>
                    {!readOnly && (
                      <button
                        type="button"
                        aria-label="Delete card"
                        onClick={() => deleteCard(col.id, card.id)}
                        className="opacity-100 md:opacity-0 md:group-hover/card:opacity-100 p-1 text-ink-subtle hover:text-danger transition-opacity duration-150 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {!readOnly && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addCard(col.id);
                }}
                className="pt-1"
              >
                <input
                  type="text"
                  value={newCardText[col.id] ?? ''}
                  onChange={(e) =>
                    setNewCardText((prev) => ({
                      ...prev,
                      [col.id]: e.target.value,
                    }))
                  }
                  placeholder="+ Add card"
                  className="w-full text-xs bg-transparent px-2 py-1.5 rounded-md border border-dashed border-line text-ink placeholder:text-ink-subtle outline-none focus:border-accent"
                />
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. TIMELINE WIDGET — 6 Unique Styles
// ---------------------------------------------------------------------------
interface TimelineWidgetProps {
  block: TimelineBlock;
  readOnly?: boolean;
  onChange: (updated: TimelineBlock) => void;
}

const NEXT_STATUS: Record<TimelineStatus, TimelineStatus> = {
  planned: 'in_progress',
  in_progress: 'done',
  done: 'planned',
};

const STATUS_STYLE: Record<TimelineStatus, { label: string; badge: string }> = {
  planned: { label: 'Planned', badge: 'bg-surface text-ink-muted' },
  in_progress: { label: 'In progress', badge: 'bg-accent-soft text-accent' },
  done: { label: 'Done', badge: 'bg-accent text-accent-ink' },
};

export function TimelineWidget({
  block,
  readOnly = false,
  onChange,
}: TimelineWidgetProps) {
  const styleKey: WidgetStyle = block.widgetStyle ?? 'editorial';
  const tokens = getTokens(styleKey);

  const addMilestone = () => {
    onChange({
      ...block,
      items: [
        ...block.items,
        {
          id: createShortId('tl'),
          date: new Date().toISOString().slice(0, 10),
          title: 'New milestone',
          description: '',
          status: 'planned',
        },
      ],
    });
  };

  return (
    <div className={`my-2 space-y-4 transition-all ${tokens.shell}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Calendar className="w-4 h-4 text-accent shrink-0" />
          {readOnly ? (
            <span className={`truncate ${tokens.headerTitle}`}>
              {block.title || 'Timeline'}
            </span>
          ) : (
            <input
              type="text"
              value={block.title}
              onChange={(e) => onChange({ ...block, title: e.target.value })}
              aria-label="Timeline title"
              className={`bg-transparent outline-none flex-1 min-w-0 ${tokens.headerTitle}`}
              placeholder="Timeline"
            />
          )}
        </div>
        {!readOnly && (
          <div className="flex items-center gap-1 shrink-0">
            <WidgetStylePicker
              value={styleKey}
              onChange={(widgetStyle) => onChange({ ...block, widgetStyle })}
            />
            <button
              type="button"
              onClick={addMilestone}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Milestone</span>
            </button>
          </div>
        )}
      </div>

      <div className="relative pl-5 space-y-2.5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-line-strong">
        {block.items.map((item) => {
          const st = STATUS_STYLE[item.status];
          return (
            <div
              key={item.id}
              className={`group/tl relative space-y-1.5 ${tokens.card} ${tokens.rowPadding}`}
            >
              <span className="absolute -left-[22px] top-3.5 bg-canvas rounded-full">
                {item.status === 'done' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                ) : item.status === 'in_progress' ? (
                  <Clock className="w-3.5 h-3.5 text-accent" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-ink-subtle" />
                )}
              </span>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {readOnly ? (
                  <span className="text-xs font-semibold text-ink">
                    {item.title}
                  </span>
                ) : (
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) =>
                      onChange({
                        ...block,
                        items: block.items.map((it) =>
                          it.id === item.id
                            ? { ...it, title: e.target.value }
                            : it
                        ),
                      })
                    }
                    className="text-xs font-semibold bg-transparent outline-none flex-1 min-w-[140px] text-ink"
                    placeholder="Milestone title"
                  />
                )}

                <div className="flex items-center gap-1.5">
                  {readOnly ? (
                    <span className="text-xs text-ink-subtle font-mono">
                      {item.date}
                    </span>
                  ) : (
                    <input
                      type="date"
                      value={item.date}
                      aria-label="Milestone date"
                      onChange={(e) =>
                        onChange({
                          ...block,
                          items: block.items.map((it) =>
                            it.id === item.id
                              ? { ...it, date: e.target.value }
                              : it
                          ),
                        })
                      }
                      className="text-xs bg-transparent text-ink-subtle outline-none font-mono"
                    />
                  )}
                  {readOnly ? (
                    <span
                      className={`px-2 py-0.5 text-[11px] font-medium ${tokens.barRadius} ${st.badge}`}
                    >
                      {st.label}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...block,
                          items: block.items.map((it) =>
                            it.id === item.id
                              ? { ...it, status: NEXT_STATUS[it.status] }
                              : it
                          ),
                        })
                      }
                      className={`px-2 py-0.5 text-[11px] font-medium transition-colors ${tokens.barRadius} ${st.badge}`}
                    >
                      {st.label}
                    </button>
                  )}
                  {!readOnly && (
                    <button
                      type="button"
                      aria-label="Delete milestone"
                      onClick={() =>
                        onChange({
                          ...block,
                          items: block.items.filter((it) => it.id !== item.id),
                        })
                      }
                      className="opacity-100 md:opacity-0 md:group-hover/tl:opacity-100 p-1 text-ink-subtle hover:text-danger transition-opacity duration-150"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {readOnly ? (
                item.description ? (
                  <p className="text-xs text-ink-muted">{item.description}</p>
                ) : null
              ) : (
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      items: block.items.map((it) =>
                        it.id === item.id
                          ? { ...it, description: e.target.value }
                          : it
                      ),
                    })
                  }
                  placeholder="Add notes..."
                  className="w-full text-xs text-ink-muted placeholder:text-ink-subtle bg-transparent outline-none"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. FIXED GANTT WIDGET — No Sliders, Clean Fixed Bars + Edit Agenda Mode
// ---------------------------------------------------------------------------
interface GanttWidgetProps {
  block: GanttBlock;
  readOnly?: boolean;
  onChange: (updated: GanttBlock) => void;
}

const DAY_MS = 86_400_000;

function parseDateMs(iso: string): number {
  const ms = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(ms) ? Date.now() : ms;
}

function formatShortDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function countDaysInclusive(startMs: number, endMs: number): number {
  return Math.max(1, Math.round((endMs - startMs) / DAY_MS) + 1);
}

export function GanttWidget({
  block,
  readOnly = false,
  onChange,
}: GanttWidgetProps) {
  const [editing, setEditing] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStart, setNewStart] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [newEnd, setNewEnd] = useState(() =>
    new Date(Date.now() + 3 * DAY_MS).toISOString().slice(0, 10)
  );

  const { layout } = useResponsive();
  const styleKey: WidgetStyle = block.widgetStyle ?? 'blueprint';
  const tokens = getTokens(styleKey);
  const isPhone = layout.mode === 'phone';

  const handleAddAgenda = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const safeEnd = newEnd < newStart ? newStart : newEnd;
    onChange({
      ...block,
      tasks: [
        ...block.tasks,
        {
          id: createShortId('gt'),
          title,
          startDate: newStart,
          endDate: safeEnd,
          progress: 100,
          color: 'sky',
        },
      ],
    });
    setNewTitle('');
  };

  // Compute global timeline bounds cleanly across all agendas
  const starts = block.tasks.map((t) => parseDateMs(t.startDate));
  const ends = block.tasks.map((t) => parseDateMs(t.endDate));
  const minMs = starts.length > 0 ? Math.min(...starts) : parseDateMs(newStart);
  const maxRaw = ends.length > 0 ? Math.max(...ends) : minMs + 6 * DAY_MS;
  const maxMs = Math.max(maxRaw + DAY_MS, minMs + 2 * DAY_MS);
  const totalSpan = maxMs - minMs;

  // Build 4 evenly-spaced calendar ticks for the axis header
  const ticks = [0, 0.33, 0.66, 1].map((ratio) =>
    formatShortDate(minMs + totalSpan * ratio)
  );

  // Optional "Today" marker position
  const todayMs = parseDateMs(new Date().toISOString().slice(0, 10));
  const todayPct =
    todayMs >= minMs && todayMs <= maxMs
      ? ((todayMs - minMs) / totalSpan) * 100
      : null;

  return (
    <div className={`my-2 space-y-4 transition-all ${tokens.shell}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <GanttChart className="w-4 h-4 text-accent shrink-0" />
          <span className={`truncate ${tokens.headerTitle}`}>
            {block.title || 'Gantt Agenda'}
          </span>
          <span className={`text-[11px] px-1.5 py-0.5 shrink-0 ${tokens.badge}`}>
            {block.tasks.length}
          </span>
        </div>

        {!readOnly && (
          <div className="flex items-center gap-1 shrink-0">
            <WidgetStylePicker
              value={styleKey}
              onChange={(widgetStyle) => onChange({ ...block, widgetStyle })}
            />
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                editing
                  ? 'bg-accent text-accent-ink'
                  : 'border border-line bg-canvas text-ink hover:bg-surface-hover'
              }`}
            >
              {editing ? (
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
          </div>
        )}
      </div>

      {/* Gantt Edit Settings: Full Modal on Mobile, Inline Panel on Tablet/Desktop */}
      {!readOnly &&
        editing &&
        (() => {
          const ganttSettingsBody = (
            <div className="space-y-4">
              {/* Chart Name & Style */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-muted">
                    Gantt name
                  </label>
                  <input
                    type="text"
                    value={block.title}
                    onChange={(e) =>
                      onChange({ ...block, title: e.target.value })
                    }
                    placeholder="Agenda title..."
                    className="w-full px-3 py-2 rounded-md border border-line bg-canvas text-xs text-ink outline-none focus:border-accent"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-ink-muted">
                    Widget style
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {WIDGET_STYLES.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onChange({ ...block, widgetStyle: key })}
                        className={`px-2.5 py-1.5 rounded-md border text-[11px] font-medium transition-colors ${
                          styleKey === key
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-line bg-canvas text-ink-muted hover:text-ink'
                        }`}
                      >
                        {WIDGET_STYLE_TOKENS[key].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Add New Agenda with Calendar Pickers */}
              <form
                onSubmit={handleAddAgenda}
                className="pt-3 border-t border-line space-y-2.5"
              >
                <div className="text-xs font-medium text-ink">Add agenda</div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Agenda name (e.g. Design sprint)"
                    className="sm:col-span-5 px-3 py-2 rounded-md border border-line bg-canvas text-xs text-ink placeholder:text-ink-subtle outline-none focus:border-accent"
                  />
                  <label className="sm:col-span-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-line bg-canvas text-xs text-ink-muted">
                    <span className="text-[10px] text-ink-subtle shrink-0">
                      Start
                    </span>
                    <input
                      type="date"
                      value={newStart}
                      onChange={(e) => {
                        setNewStart(e.target.value);
                        if (e.target.value > newEnd) setNewEnd(e.target.value);
                      }}
                      aria-label="Agenda start date"
                      className="bg-transparent outline-none text-ink w-full cursor-pointer"
                    />
                  </label>
                  <label className="sm:col-span-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-line bg-canvas text-xs text-ink-muted">
                    <span className="text-[10px] text-ink-subtle shrink-0">
                      End
                    </span>
                    <input
                      type="date"
                      value={newEnd}
                      min={newStart}
                      onChange={(e) => setNewEnd(e.target.value)}
                      aria-label="Agenda end date"
                      className="bg-transparent outline-none text-ink w-full cursor-pointer"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={!newTitle.trim()}
                    className="sm:col-span-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-md bg-accent hover:bg-accent-hover disabled:opacity-45 text-accent-ink text-xs font-medium transition-colors"
                    title="Add agenda"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="sm:hidden">Add</span>
                  </button>
                </div>
              </form>

              {/* Existing Agenda Items Editor */}
              {block.tasks.length > 0 && (
                <div className="pt-3 border-t border-line space-y-2">
                  <div className="text-xs font-medium text-ink-muted">
                    Edit agendas
                  </div>
                  <div className="space-y-2">
                    {block.tasks.map((task) => (
                      <div
                        key={`edit-${task.id}`}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                      >
                        <input
                          type="text"
                          value={task.title}
                          onChange={(e) =>
                            onChange({
                              ...block,
                              tasks: block.tasks.map((t) =>
                                t.id === task.id
                                  ? { ...t, title: e.target.value }
                                  : t
                              ),
                            })
                          }
                          className="sm:col-span-5 px-2.5 py-1.5 rounded-md border border-line bg-canvas text-xs text-ink outline-none focus:border-accent"
                        />
                        <input
                          type="date"
                          value={task.startDate}
                          aria-label={`${task.title} start date`}
                          onChange={(e) =>
                            onChange({
                              ...block,
                              tasks: block.tasks.map((t) =>
                                t.id === task.id
                                  ? {
                                      ...t,
                                      startDate: e.target.value,
                                      endDate:
                                        e.target.value > t.endDate
                                          ? e.target.value
                                          : t.endDate,
                                    }
                                  : t
                              ),
                            })
                          }
                          className="sm:col-span-3 px-2.5 py-1.5 rounded-md border border-line bg-canvas text-xs text-ink outline-none focus:border-accent"
                        />
                        <input
                          type="date"
                          value={task.endDate}
                          min={task.startDate}
                          aria-label={`${task.title} end date`}
                          onChange={(e) =>
                            onChange({
                              ...block,
                              tasks: block.tasks.map((t) =>
                                t.id === task.id
                                  ? { ...t, endDate: e.target.value }
                                  : t
                              ),
                            })
                          }
                          className="sm:col-span-3 px-2.5 py-1.5 rounded-md border border-line bg-canvas text-xs text-ink outline-none focus:border-accent"
                        />
                        <button
                          type="button"
                          aria-label={`Delete ${task.title}`}
                          onClick={() =>
                            onChange({
                              ...block,
                              tasks: block.tasks.filter(
                                (t) => t.id !== task.id
                              ),
                            })
                          }
                          className="sm:col-span-1 p-1.5 rounded-md text-ink-subtle hover:text-danger hover:bg-danger-soft justify-self-end transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );

          if (isPhone) {
            return (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Edit Gantt settings"
                className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 animate-fade-in"
                onClick={() => setEditing(false)}
              >
                <div
                  className="w-full max-w-lg max-h-[85dvh] rounded-xl border border-line-strong bg-elevated text-ink shadow-lg overflow-hidden flex flex-col animate-scale-in"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                    <span className="text-sm font-semibold">
                      Gantt settings
                    </span>
                    <button
                      type="button"
                      aria-label="Close Gantt settings"
                      onClick={() => setEditing(false)}
                      className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4">
                    {ganttSettingsBody}
                  </div>
                  <div className="px-4 py-3 border-t border-line bg-sidebar flex justify-end">
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="px-4 py-2 rounded-md bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div className="rounded-lg border border-line bg-elevated p-4 animate-fade-in">
              {ganttSettingsBody}
            </div>
          );
        })()}

      {/* Fixed Visual Gantt Chart (No Sliders) */}
      {block.tasks.length === 0 ? (
        <div className="py-8 text-center text-xs text-ink-subtle">
          No agenda items yet. Click <strong>Edit</strong> to add your first
          scheduled agenda.
        </div>
      ) : (
        <div className={`overflow-hidden ${tokens.card}`}>
          {/* Calendar Axis Row (hidden on phone where rows show date inline) */}
          {!isPhone && (
            <div className="grid grid-cols-12 border-b border-line bg-surface/60 text-[11px] font-mono text-ink-subtle">
              <div className="col-span-4 px-3 py-2 border-r border-line font-sans font-medium text-ink-muted">
                Agenda
              </div>
              <div className="col-span-8 grid grid-cols-4 px-2 py-2 tabular-nums">
                {ticks.map((label, idx) => (
                  <span
                    key={`${label}-${idx}`}
                    className={idx === 3 ? 'text-right' : ''}
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Fixed Agenda Rows (3-state responsive: stacked on phone, 12-col on tablet/desktop) */}
          <div className="divide-y divide-line">
            {block.tasks.map((task) => {
              const s = parseDateMs(task.startDate);
              const e = Math.max(parseDateMs(task.endDate), s) + DAY_MS;
              const leftPct = Math.max(0, ((s - minMs) / totalSpan) * 100);
              const widthPct = Math.max(
                6,
                Math.min(100 - leftPct, ((e - s) / totalSpan) * 100)
              );
              const days = countDaysInclusive(s, Math.max(parseDateMs(task.endDate), s));

              return (
                <div
                  key={task.id}
                  className={`grid ${
                    isPhone ? 'grid-cols-1' : 'grid-cols-12'
                  } items-center hover:bg-surface/40 transition-colors duration-150`}
                >
                  {/* Agenda Label + Date Range */}
                  <div
                    className={`${
                      isPhone
                        ? 'px-3 pt-2.5 flex items-baseline justify-between gap-2'
                        : 'col-span-4 px-3 py-2.5 border-r border-line'
                    } min-w-0`}
                  >
                    <div className="text-xs font-medium text-ink truncate">
                      {task.title}
                    </div>
                    <div className="text-[11px] text-ink-subtle font-mono tabular-nums shrink-0">
                      {formatShortDate(s)} -{' '}
                      {formatShortDate(Math.max(parseDateMs(task.endDate), s))}
                    </div>
                  </div>

                  {/* Fixed Timeline Track & Bar */}
                  <div
                    className={`${
                      isPhone ? 'h-9 px-3' : 'col-span-8 h-11 px-2'
                    } relative flex items-center`}
                  >
                    {/* Subtle vertical quarter guide lines */}
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-4">
                      <div className="border-r border-line/40" />
                      <div className="border-r border-line/40" />
                      <div className="border-r border-line/40" />
                      <div />
                    </div>

                    {/* Today indicator line */}
                    {todayPct !== null && (
                      <div
                        style={{ left: `${todayPct}%` }}
                        title="Today"
                        className="pointer-events-none absolute top-0 bottom-0 w-px bg-accent/60"
                      />
                    )}

                    {/* Fixed Gantt Bar */}
                    <div className="relative w-full h-6">
                      <div
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        title={`${task.title}: ${task.startDate} to ${task.endDate} (${days}d)`}
                        className={`absolute inset-y-0 flex items-center px-2 text-[10px] font-medium truncate ${tokens.barRadius} ${tokens.barFill}`}
                      >
                        <span className="truncate">{days}d</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
