import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  GanttChart,
  Kanban,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  createShortId,
  type GanttBlock,
  type GanttTask,
  type KanbanBlock,
  type TimelineBlock,
  type TimelineStatus,
} from '../../shared/types';

// ---------------------------------------------------------------------------
// 1. KANBAN WIDGET (with drag-and-drop cards across columns)
// ---------------------------------------------------------------------------
interface KanbanWidgetProps {
  block: KanbanBlock;
  isDark: boolean;
  onChange: (updated: KanbanBlock) => void;
}

export function KanbanWidget({ block, isDark, onChange }: KanbanWidgetProps) {
  const [newCardText, setNewCardText] = useState<Record<string, string>>({});
  const [draggedCard, setDraggedCard] = useState<{
    colId: string;
    cardId: string;
  } | null>(null);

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

  const moveCardToColumn = (targetColId: string) => {
    if (!draggedCard || draggedCard.colId === targetColId) {
      setDraggedCard(null);
      return;
    }
    const sourceCol = block.columns.find((c) => c.id === draggedCard.colId);
    const card = sourceCol?.cards.find((c) => c.id === draggedCard.cardId);
    if (!card) {
      setDraggedCard(null);
      return;
    }
    onChange({
      ...block,
      columns: block.columns.map((col) => {
        if (col.id === draggedCard.colId) {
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
    setDraggedCard(null);
  };

  const addColumn = () => {
    onChange({
      ...block,
      columns: [
        ...block.columns,
        { id: createShortId('col'), title: 'New Column', cards: [] },
      ],
    });
  };

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 ${
        isDark
          ? 'bg-stone-900/80 border-stone-800'
          : 'bg-stone-50/90 border-stone-200'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Kanban className="w-4 h-4 text-amber-600 shrink-0" />
          <input
            type="text"
            value={block.title}
            onChange={(e) => onChange({ ...block, title: e.target.value })}
            className="font-semibold text-sm bg-transparent outline-none flex-1"
            placeholder="Kanban Board"
          />
        </div>
        <button
          type="button"
          onClick={addColumn}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium hover:bg-stone-500/15 text-stone-500"
        >
          <Plus className="w-3 h-3" />
          <span>Column</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 overflow-x-auto">
        {block.columns.map((col) => (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              moveCardToColumn(col.id);
            }}
            className={`rounded-xl border p-2.5 flex flex-col gap-2 min-h-[140px] ${
              isDark
                ? 'bg-stone-950/70 border-stone-800'
                : 'bg-white border-stone-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-1 px-1">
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
                className="text-xs font-semibold bg-transparent outline-none w-full"
              />
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-stone-500/15 text-stone-500">
                {col.cards.length}
              </span>
            </div>

            <div className="space-y-1.5 flex-1">
              {col.cards.map((card) => (
                <div
                  key={card.id}
                  draggable
                  onDragStart={(e) => {
                    e.stopPropagation();
                    e.dataTransfer.effectAllowed = 'move';
                    setDraggedCard({ colId: col.id, cardId: card.id });
                  }}
                  onDragEnd={() => setDraggedCard(null)}
                  className={`group/card rounded-lg border p-2 text-xs cursor-grab active:cursor-grabbing flex items-start justify-between gap-2 ${
                    isDark
                      ? 'bg-stone-900 border-stone-800'
                      : 'bg-stone-50 border-stone-200/80 hover:border-amber-400/70'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="leading-snug break-words">{card.title}</div>
                    {card.tag && (
                      <span className="inline-block text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700">
                        {card.tag}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCard(col.id, card.id)}
                    className="opacity-0 group-hover/card:opacity-100 p-0.5 text-stone-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addCard(col.id);
              }}
              className="flex items-center gap-1 pt-1"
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
                className="flex-1 text-xs bg-transparent px-2 py-1 rounded border border-dashed border-stone-500/25 outline-none"
              />
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. TIMELINE WIDGET
// ---------------------------------------------------------------------------
interface TimelineWidgetProps {
  block: TimelineBlock;
  isDark: boolean;
  onChange: (updated: TimelineBlock) => void;
}

const NEXT_STATUS: Record<TimelineStatus, TimelineStatus> = {
  planned: 'in_progress',
  in_progress: 'done',
  done: 'planned',
};

const STATUS_STYLE: Record<
  TimelineStatus,
  { label: string; badge: string }
> = {
  planned: { label: 'Planned', badge: 'bg-stone-500/15 text-stone-500' },
  in_progress: { label: 'In Progress', badge: 'bg-amber-500/20 text-amber-700' },
  done: { label: 'Done', badge: 'bg-emerald-500/20 text-emerald-700' },
};

export function TimelineWidget({
  block,
  isDark,
  onChange,
}: TimelineWidgetProps) {
  const addMilestone = () => {
    onChange({
      ...block,
      items: [
        ...block.items,
        {
          id: createShortId('tl'),
          date: new Date().toISOString().slice(0, 10),
          title: 'New Milestone',
          description: '',
          status: 'planned',
        },
      ],
    });
  };

  return (
    <div
      className={`rounded-2xl border p-4 space-y-4 ${
        isDark
          ? 'bg-stone-900/80 border-stone-800'
          : 'bg-stone-50/90 border-stone-200'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
          <input
            type="text"
            value={block.title}
            onChange={(e) => onChange({ ...block, title: e.target.value })}
            className="font-semibold text-sm bg-transparent outline-none flex-1"
            placeholder="Timeline"
          />
        </div>
        <button
          type="button"
          onClick={addMilestone}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium hover:bg-stone-500/15 text-stone-500"
        >
          <Plus className="w-3 h-3" />
          <span>Milestone</span>
        </button>
      </div>

      <div className="relative pl-5 space-y-3 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5 before:bg-stone-500/20">
        {block.items.map((item) => {
          const st = STATUS_STYLE[item.status];
          return (
            <div
              key={item.id}
              className={`group/tl relative rounded-xl border p-3 space-y-1.5 ${
                isDark
                  ? 'bg-stone-950/70 border-stone-800'
                  : 'bg-white border-stone-200/80'
              }`}
            >
              {/* Timeline dot */}
              <span className="absolute -left-[22px] top-3.5 bg-white dark:bg-stone-950 rounded-full">
                {item.status === 'done' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                ) : item.status === 'in_progress' ? (
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-stone-400" />
                )}
              </span>

              <div className="flex flex-wrap items-center justify-between gap-2">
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
                  className="text-xs font-semibold bg-transparent outline-none flex-1 min-w-[140px]"
                  placeholder="Milestone title"
                />

                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={item.date}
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
                    className="text-[11px] bg-transparent text-stone-400 outline-none"
                  />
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
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${st.badge}`}
                  >
                    {st.label}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...block,
                        items: block.items.filter((it) => it.id !== item.id),
                      })
                    }
                    className="opacity-0 group-hover/tl:opacity-100 p-0.5 text-stone-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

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
                placeholder="Add notes or details..."
                className="w-full text-xs text-stone-500 bg-transparent outline-none"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. GANTT CHART WIDGET
// ---------------------------------------------------------------------------
interface GanttWidgetProps {
  block: GanttBlock;
  isDark: boolean;
  onChange: (updated: GanttBlock) => void;
}

const GANTT_COLORS: Record<GanttTask['color'], string> = {
  amber: 'bg-amber-500',
  emerald: 'bg-emerald-500',
  sky: 'bg-sky-500',
  violet: 'bg-violet-500',
  rose: 'bg-rose-500',
};

const GANTT_COLOR_ORDER: GanttTask['color'][] = [
  'amber',
  'emerald',
  'sky',
  'violet',
  'rose',
];

function parseDateMs(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? Date.now() : ms;
}

export function GanttWidget({ block, isDark, onChange }: GanttWidgetProps) {
  const addTask = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextWeek = new Date(Date.now() + 4 * 86400000)
      .toISOString()
      .slice(0, 10);
    const nextColor =
      GANTT_COLOR_ORDER[block.tasks.length % GANTT_COLOR_ORDER.length] ??
      'amber';
    onChange({
      ...block,
      tasks: [
        ...block.tasks,
        {
          id: createShortId('gt'),
          title: 'New Task',
          startDate: today,
          endDate: nextWeek,
          progress: 0,
          color: nextColor,
        },
      ],
    });
  };

  // Compute global timeline bounds
  const starts = block.tasks.map((t) => parseDateMs(t.startDate));
  const ends = block.tasks.map((t) => parseDateMs(t.endDate));
  const minMs = starts.length > 0 ? Math.min(...starts) : Date.now();
  const maxMs =
    ends.length > 0 ? Math.max(...ends, minMs + 86400000) : minMs + 7 * 86400000;
  const totalSpan = Math.max(maxMs - minMs, 86400000);

  const minLabel = new Date(minMs).toISOString().slice(5, 10);
  const midLabel = new Date(minMs + totalSpan / 2).toISOString().slice(5, 10);
  const maxLabel = new Date(maxMs).toISOString().slice(5, 10);

  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 ${
        isDark
          ? 'bg-stone-900/80 border-stone-800'
          : 'bg-stone-50/90 border-stone-200'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <GanttChart className="w-4 h-4 text-amber-600 shrink-0" />
          <input
            type="text"
            value={block.title}
            onChange={(e) => onChange({ ...block, title: e.target.value })}
            className="font-semibold text-sm bg-transparent outline-none flex-1"
            placeholder="Gantt Chart"
          />
        </div>
        <button
          type="button"
          onClick={addTask}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium hover:bg-stone-500/15 text-stone-500"
        >
          <Plus className="w-3 h-3" />
          <span>Task</span>
        </button>
      </div>

      {/* Date axis header */}
      <div className="grid grid-cols-12 gap-2 text-[10px] font-mono text-stone-400 px-1">
        <div className="col-span-5">Task &amp; Dates</div>
        <div className="col-span-7 flex justify-between">
          <span>{minLabel}</span>
          <span>{midLabel}</span>
          <span>{maxLabel}</span>
        </div>
      </div>

      {/* Task rows */}
      <div className="space-y-2">
        {block.tasks.map((task) => {
          const s = parseDateMs(task.startDate);
          const e = Math.max(parseDateMs(task.endDate), s + 86400000 * 0.5);
          const leftPct = Math.max(0, ((s - minMs) / totalSpan) * 100);
          const widthPct = Math.max(
            6,
            Math.min(100 - leftPct, ((e - s) / totalSpan) * 100)
          );

          return (
            <div
              key={task.id}
              className={`group/gt grid grid-cols-12 gap-2 items-center rounded-xl border px-2.5 py-2 ${
                isDark
                  ? 'bg-stone-950/70 border-stone-800'
                  : 'bg-white border-stone-200/80'
              }`}
            >
              <div className="col-span-5 space-y-1 min-w-0">
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={task.title}
                    onChange={(ev) =>
                      onChange({
                        ...block,
                        tasks: block.tasks.map((t) =>
                          t.id === task.id
                            ? { ...t, title: ev.target.value }
                            : t
                        ),
                      })
                    }
                    className="text-xs font-medium bg-transparent outline-none flex-1 min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...block,
                        tasks: block.tasks.filter((t) => t.id !== task.id),
                      })
                    }
                    className="opacity-0 group-hover/gt:opacity-100 p-0.5 text-stone-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-stone-400">
                  <input
                    type="date"
                    value={task.startDate}
                    onChange={(ev) =>
                      onChange({
                        ...block,
                        tasks: block.tasks.map((t) =>
                          t.id === task.id
                            ? { ...t, startDate: ev.target.value }
                            : t
                        ),
                      })
                    }
                    className="bg-transparent outline-none w-[86px]"
                  />
                  <span>→</span>
                  <input
                    type="date"
                    value={task.endDate}
                    onChange={(ev) =>
                      onChange({
                        ...block,
                        tasks: block.tasks.map((t) =>
                          t.id === task.id
                            ? { ...t, endDate: ev.target.value }
                            : t
                        ),
                      })
                    }
                    className="bg-transparent outline-none w-[86px]"
                  />
                </div>
              </div>

              {/* Visual Gantt Bar + Progress */}
              <div className="col-span-7 space-y-1">
                <div className="relative h-6 rounded-lg bg-stone-500/10 overflow-hidden">
                  <div
                    style={{
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                    }}
                    className={`absolute top-1 bottom-1 rounded-md ${GANTT_COLORS[task.color]} bg-opacity-30 overflow-hidden`}
                  >
                    <div
                      style={{ width: `${task.progress}%` }}
                      className={`h-full ${GANTT_COLORS[task.color]}`}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-stone-400">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={task.progress}
                    onChange={(ev) =>
                      onChange({
                        ...block,
                        tasks: block.tasks.map((t) =>
                          t.id === task.id
                            ? { ...t, progress: Number(ev.target.value) }
                            : t
                        ),
                      })
                    }
                    className="flex-1 accent-amber-600 h-1"
                  />
                  <span className="font-mono w-7 text-right">
                    {task.progress}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
