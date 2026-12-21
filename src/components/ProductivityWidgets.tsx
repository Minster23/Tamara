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
  type KanbanBlock,
  type TimelineBlock,
  type TimelineStatus,
} from '../../shared/types';

// ---------------------------------------------------------------------------
// 1. KANBAN WIDGET — Single-Palette Minimal Design
// ---------------------------------------------------------------------------
interface KanbanWidgetProps {
  block: KanbanBlock;
  onChange: (updated: KanbanBlock) => void;
}

export function KanbanWidget({ block, onChange }: KanbanWidgetProps) {
  const [newCardText, setNewCardText] = useState<Record<string, string>>({});
  const [draggedCard, setDraggedCard] = useState<{
    colId: string;
    cardId: string;
  } | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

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
    setDragOverCol(null);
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
        { id: createShortId('col'), title: 'New column', cards: [] },
      ],
    });
  };

  return (
    <div className="my-2 rounded-xl border border-line bg-surface/50 p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Kanban className="w-4 h-4 text-accent shrink-0" />
          <input
            type="text"
            value={block.title}
            onChange={(e) => onChange({ ...block, title: e.target.value })}
            aria-label="Kanban board title"
            className="font-semibold text-sm bg-transparent outline-none flex-1 text-ink"
            placeholder="Kanban board"
          />
        </div>
        <button
          type="button"
          onClick={addColumn}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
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
              if (dragOverCol !== col.id) setDragOverCol(col.id);
            }}
            onDragLeave={() => setDragOverCol(null)}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              moveCardToColumn(col.id);
            }}
            className={`rounded-xl border p-2.5 flex flex-col gap-2 min-h-[140px] bg-canvas transition-colors ${
              dragOverCol === col.id
                ? 'border-accent bg-accent-soft/30'
                : 'border-line'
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
                aria-label="Column title"
                className="text-xs font-semibold bg-transparent outline-none w-full text-ink"
              />
              <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-surface text-ink-muted">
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
                  onDragEnd={() => {
                    setDraggedCard(null);
                    setDragOverCol(null);
                  }}
                  className="group/card rounded-lg border border-line bg-surface/60 hover:border-line-strong p-2.5 text-xs cursor-grab active:cursor-grabbing flex items-start justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="leading-snug text-ink break-words">
                      {card.title}
                    </div>
                    {card.tag && (
                      <span className="inline-block text-[11px] px-1.5 py-0.5 rounded bg-accent-soft text-accent font-medium">
                        {card.tag}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Delete card"
                    onClick={() => deleteCard(col.id, card.id)}
                    className="opacity-0 group-hover/card:opacity-100 p-0.5 text-ink-subtle hover:text-danger transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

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
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. TIMELINE WIDGET — Single-Palette Minimal Design
// ---------------------------------------------------------------------------
interface TimelineWidgetProps {
  block: TimelineBlock;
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

export function TimelineWidget({ block, onChange }: TimelineWidgetProps) {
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
    <div className="my-2 rounded-xl border border-line bg-surface/50 p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Calendar className="w-4 h-4 text-accent shrink-0" />
          <input
            type="text"
            value={block.title}
            onChange={(e) => onChange({ ...block, title: e.target.value })}
            aria-label="Timeline title"
            className="font-semibold text-sm bg-transparent outline-none flex-1 text-ink"
            placeholder="Timeline"
          />
        </div>
        <button
          type="button"
          onClick={addMilestone}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Milestone</span>
        </button>
      </div>

      <div className="relative pl-5 space-y-2.5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-line-strong">
        {block.items.map((item) => {
          const st = STATUS_STYLE[item.status];
          return (
            <div
              key={item.id}
              className="group/tl relative rounded-xl border border-line bg-canvas p-3 space-y-1.5"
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

                <div className="flex items-center gap-1.5">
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
                    className="text-xs bg-transparent text-ink-subtle outline-none"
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
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors ${st.badge}`}
                  >
                    {st.label}
                  </button>
                  <button
                    type="button"
                    aria-label="Delete milestone"
                    onClick={() =>
                      onChange({
                        ...block,
                        items: block.items.filter((it) => it.id !== item.id),
                      })
                    }
                    className="opacity-0 group-hover/tl:opacity-100 p-0.5 text-ink-subtle hover:text-danger transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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
                placeholder="Add notes..."
                className="w-full text-xs text-ink-muted placeholder:text-ink-subtle bg-transparent outline-none"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. GANTT CHART WIDGET — Single-Palette Minimal Design
// ---------------------------------------------------------------------------
interface GanttWidgetProps {
  block: GanttBlock;
  onChange: (updated: GanttBlock) => void;
}

function parseDateMs(iso: string): number {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? Date.now() : ms;
}

export function GanttWidget({ block, onChange }: GanttWidgetProps) {
  const addTask = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextWeek = new Date(Date.now() + 4 * 86400000)
      .toISOString()
      .slice(0, 10);
    onChange({
      ...block,
      tasks: [
        ...block.tasks,
        {
          id: createShortId('gt'),
          title: 'New task',
          startDate: today,
          endDate: nextWeek,
          progress: 0,
          color: 'sky',
        },
      ],
    });
  };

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
    <div className="my-2 rounded-xl border border-line bg-surface/50 p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <GanttChart className="w-4 h-4 text-accent shrink-0" />
          <input
            type="text"
            value={block.title}
            onChange={(e) => onChange({ ...block, title: e.target.value })}
            aria-label="Gantt chart title"
            className="font-semibold text-sm bg-transparent outline-none flex-1 text-ink"
            placeholder="Gantt schedule"
          />
        </div>
        <button
          type="button"
          onClick={addTask}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Task</span>
        </button>
      </div>

      {/* Date Axis */}
      <div className="grid grid-cols-12 gap-2 text-[11px] font-mono text-ink-subtle px-1">
        <div className="col-span-5">Task</div>
        <div className="col-span-7 flex justify-between">
          <span>{minLabel}</span>
          <span>{midLabel}</span>
          <span>{maxLabel}</span>
        </div>
      </div>

      {/* Task Rows */}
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
              className="group/gt grid grid-cols-12 gap-3 items-center rounded-xl border border-line bg-canvas px-3 py-2.5"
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
                    className="text-xs font-medium bg-transparent outline-none flex-1 min-w-0 text-ink"
                  />
                  <button
                    type="button"
                    aria-label="Delete task"
                    onClick={() =>
                      onChange({
                        ...block,
                        tasks: block.tasks.filter((t) => t.id !== task.id),
                      })
                    }
                    className="opacity-0 group-hover/gt:opacity-100 p-0.5 text-ink-subtle hover:text-danger transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-ink-subtle">
                  <input
                    type="date"
                    value={task.startDate}
                    aria-label="Start date"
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
                    className="bg-transparent outline-none w-[90px]"
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={task.endDate}
                    aria-label="End date"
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
                    className="bg-transparent outline-none w-[90px]"
                  />
                </div>
              </div>

              {/* Monochrome-Accent Gantt Bar */}
              <div className="col-span-7 space-y-1.5">
                <div className="relative h-5 rounded-md bg-surface overflow-hidden">
                  <div
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className="absolute top-0.5 bottom-0.5 rounded bg-accent-soft border border-accent/30 overflow-hidden"
                  >
                    <div
                      style={{ width: `${task.progress}%` }}
                      className="h-full bg-accent transition-all duration-150"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-ink-subtle">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    aria-label="Task progress"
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
                    className="flex-1 accent-accent h-1"
                  />
                  <span className="font-mono w-8 text-right text-ink-muted">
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
