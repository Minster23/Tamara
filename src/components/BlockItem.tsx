import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronRight,
  Copy,
  FileText,
  GripVertical,
  ImagePlus,
  MoreHorizontal,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  BG_COLORS,
  createBlock,
  DEFAULT_BLOCK_STYLE,
  TEXT_COLORS,
  type BgColor,
  type BlockType,
  type JournalBlock,
  type MediaAsset,
  type PageId,
  type TextColor,
} from '../../shared/types';
import { BG_COLOR_CLASSES, TEXT_COLOR_CLASSES } from '../theme';
import {
  GanttWidget,
  KanbanWidget,
  TimelineWidget,
} from './ProductivityWidgets';

export const BLOCK_MENU_ITEMS: ReadonlyArray<{
  type: BlockType;
  label: string;
  hint: string;
}> = [
  { type: 'paragraph', label: 'Text', hint: 'Plain journal paragraph' },
  { type: 'heading_1', label: 'Heading 1', hint: 'Large section title' },
  { type: 'heading_2', label: 'Heading 2', hint: 'Medium section title' },
  { type: 'heading_3', label: 'Heading 3', hint: 'Small section title' },
  { type: 'bullet_list', label: 'Bulleted List', hint: 'Simple bullet item' },
  { type: 'numbered_list', label: 'Numbered List', hint: 'Ordered list item' },
  { type: 'todo', label: 'To-do Checklist', hint: 'Track tasks & habits' },
  { type: 'quote', label: 'Quote', hint: 'Capture a reflection' },
  { type: 'callout', label: 'Callout', hint: 'Highlighted note box' },
  { type: 'code', label: 'Code Block', hint: 'Monospace snippet' },
  { type: 'image', label: 'Image / Media', hint: 'Upload to /media/<id>/' },
  { type: 'subpage', label: 'Sub-page', hint: 'Create a page inside this page' },
  { type: 'kanban', label: 'Kanban Board', hint: 'Drag-and-drop task columns' },
  { type: 'timeline', label: 'Timeline', hint: 'Milestone & event tracker' },
  { type: 'gantt', label: 'Gantt Chart', hint: 'Visual schedule & progress bars' },
  { type: 'divider', label: 'Divider', hint: 'Visual separator' },
];

interface BlockItemProps {
  block: JournalBlock;
  index: number;
  total: number;
  numberedIndex: number;
  isDark: boolean;
  autoFocus: boolean;
  isDragging: boolean;
  isDropTarget: boolean;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  onDragEnd: () => void;
  onChange: (updated: JournalBlock) => void;
  onInsertBelow: (type?: BlockType) => void;
  onConvertType: (type: BlockType) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMove: (direction: -1 | 1) => void;
  onUploadImage: (file: File) => Promise<MediaAsset>;
  onOpenSubpage: (targetPageId: PageId) => void;
  onCreateSubpageBlock: () => void;
}

function convertBlock(block: JournalBlock, newType: BlockType): JournalBlock {
  const existingText =
    'text' in block
      ? block.text
      : block.type === 'image'
        ? block.caption
        : '';
  const style = block.style ?? { ...DEFAULT_BLOCK_STYLE };

  switch (newType) {
    case 'paragraph':
    case 'heading_1':
    case 'heading_2':
    case 'heading_3':
    case 'bullet_list':
    case 'numbered_list':
    case 'quote':
      return { id: block.id, type: newType, text: existingText, style };
    case 'todo':
      return {
        id: block.id,
        type: 'todo',
        text: existingText,
        checked: block.type === 'todo' ? block.checked : false,
        style,
      };
    case 'callout':
      return {
        id: block.id,
        type: 'callout',
        icon: block.type === 'callout' ? block.icon : '✨',
        text: existingText,
        style:
          style.background === 'none'
            ? { ...style, background: 'amber' }
            : style,
      };
    case 'code':
      return {
        id: block.id,
        type: 'code',
        language: block.type === 'code' ? block.language : 'typescript',
        text: existingText,
        style,
      };
    case 'divider':
      return { id: block.id, type: 'divider' };
    case 'image':
      return {
        id: block.id,
        type: 'image',
        url: block.type === 'image' ? block.url : '',
        mediaId: block.type === 'image' ? block.mediaId : undefined,
        caption: existingText,
        style,
      };
    case 'subpage':
    case 'kanban':
    case 'timeline':
    case 'gantt': {
      const fresh = createBlock(newType, existingText);
      fresh.id = block.id;
      return fresh;
    }
    default: {
      const _exhaustive: never = newType;
      throw new Error(`Unhandled block type: ${String(_exhaustive)}`);
    }
  }
}

export function BlockItem({
  block,
  index,
  total,
  numberedIndex,
  isDark,
  autoFocus,
  isDragging,
  isDropTarget,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onChange,
  onInsertBelow,
  onConvertType,
  onDelete,
  onDuplicate,
  onMove,
  onUploadImage,
  onOpenSubpage,
  onCreateSubpageBlock,
}: BlockItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashFilter, setSlashFilter] = useState('');
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const style = block.style ?? DEFAULT_BLOCK_STYLE;
  const textColorClass = TEXT_COLOR_CLASSES[style.color];
  const bgColorClass = BG_COLOR_CLASSES[style.background];

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [autoFocus]);

  // Auto-resize textarea height
  const textValue = 'text' in block ? block.text : '';
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [textValue, block.type]);

  const handleTextChange = (nextText: string) => {
    if (nextText.startsWith('/')) {
      setSlashOpen(true);
      setSlashFilter(nextText.slice(1).toLowerCase());
    } else if (slashOpen) {
      setSlashOpen(false);
      setSlashFilter('');
    }
    if ('text' in block) {
      onChange({ ...block, text: nextText });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape' && slashOpen) {
      setSlashOpen(false);
      return;
    }

    if (e.key === 'Enter' && !e.shiftKey && block.type !== 'code') {
      if (slashOpen) {
        e.preventDefault();
        const filtered = BLOCK_MENU_ITEMS.filter(
          (item) =>
            item.label.toLowerCase().includes(slashFilter) ||
            item.type.includes(slashFilter)
        );
        const first = filtered[0];
        if (first) {
          onChange(convertBlock({ ...block, text: '' } as JournalBlock, first.type));
        }
        setSlashOpen(false);
        setSlashFilter('');
        return;
      }

      e.preventDefault();
      const nextType: BlockType =
        block.type === 'bullet_list' ||
        block.type === 'numbered_list' ||
        block.type === 'todo'
          ? block.type
          : 'paragraph';
      onInsertBelow(nextType);
      return;
    }

    if (e.key === 'Backspace' && textValue === '' && total > 1) {
      e.preventDefault();
      onDelete();
    }
  };

  const updateStyle = (patch: Partial<{ color: TextColor; background: BgColor }>) => {
    onChange({
      ...block,
      style: { ...style, ...patch },
    });
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const asset = await onUploadImage(file);
      if (block.type === 'image') {
        onChange({
          ...block,
          mediaId: asset.id,
          url: asset.storagePath,
          caption: block.caption || file.name,
        });
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const filteredSlashItems = BLOCK_MENU_ITEMS.filter(
    (item) =>
      item.label.toLowerCase().includes(slashFilter) ||
      item.type.includes(slashFilter)
  );

  const renderContent = () => {
    switch (block.type) {
      case 'heading_1':
        return (
          <textarea
            ref={textareaRef}
            rows={1}
            value={block.text}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Heading 1"
            className={`w-full resize-none overflow-hidden bg-transparent outline-none text-2xl sm:text-3xl font-bold tracking-tight leading-snug ${textColorClass}`}
          />
        );
      case 'heading_2':
        return (
          <textarea
            ref={textareaRef}
            rows={1}
            value={block.text}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Heading 2"
            className={`w-full resize-none overflow-hidden bg-transparent outline-none text-xl sm:text-2xl font-semibold tracking-tight leading-snug ${textColorClass}`}
          />
        );
      case 'heading_3':
        return (
          <textarea
            ref={textareaRef}
            rows={1}
            value={block.text}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Heading 3"
            className={`w-full resize-none overflow-hidden bg-transparent outline-none text-lg font-semibold leading-snug ${textColorClass}`}
          />
        );
      case 'bullet_list':
        return (
          <div className="flex items-start gap-2.5">
            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
            <textarea
              ref={textareaRef}
              rows={1}
              value={block.text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="List item"
              className={`w-full resize-none overflow-hidden bg-transparent outline-none text-base leading-relaxed ${textColorClass}`}
            />
          </div>
        );
      case 'numbered_list':
        return (
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 text-sm font-medium opacity-60 shrink-0 min-w-[1.25rem]">
              {numberedIndex}.
            </span>
            <textarea
              ref={textareaRef}
              rows={1}
              value={block.text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="List item"
              className={`w-full resize-none overflow-hidden bg-transparent outline-none text-base leading-relaxed ${textColorClass}`}
            />
          </div>
        );
      case 'todo':
        return (
          <div className="flex items-start gap-2.5">
            <button
              type="button"
              onClick={() => onChange({ ...block, checked: !block.checked })}
              className={`mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                block.checked
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : isDark
                    ? 'border-stone-600 hover:border-stone-400'
                    : 'border-stone-400 hover:border-stone-600'
              }`}
            >
              {block.checked && <Check className="w-3 h-3 stroke-[3]" />}
            </button>
            <textarea
              ref={textareaRef}
              rows={1}
              value={block.text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="To-do item"
              className={`w-full resize-none overflow-hidden bg-transparent outline-none text-base leading-relaxed ${textColorClass} ${
                block.checked ? 'line-through opacity-55' : ''
              }`}
            />
          </div>
        );
      case 'quote':
        return (
          <div className="border-l-[3px] border-amber-500/70 pl-4 py-0.5">
            <textarea
              ref={textareaRef}
              rows={1}
              value={block.text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write a quote or reflection..."
              className={`w-full resize-none overflow-hidden bg-transparent outline-none text-base italic leading-relaxed ${textColorClass}`}
            />
          </div>
        );
      case 'callout':
        return (
          <div
            className={`flex items-start gap-3 p-3.5 rounded-xl border ${
              isDark ? 'border-stone-800' : 'border-stone-200/80'
            } ${bgColorClass || (isDark ? 'bg-stone-900' : 'bg-amber-50/70')}`}
          >
            <input
              type="text"
              value={block.icon}
              onChange={(e) => onChange({ ...block, icon: e.target.value })}
              className="w-7 text-xl bg-transparent outline-none text-center shrink-0"
              title="Callout icon"
            />
            <textarea
              ref={textareaRef}
              rows={1}
              value={block.text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write a callout note..."
              className={`w-full resize-none overflow-hidden bg-transparent outline-none text-sm sm:text-base leading-relaxed ${textColorClass}`}
            />
          </div>
        );
      case 'code':
        return (
          <div
            className={`rounded-xl border overflow-hidden ${
              isDark
                ? 'bg-stone-900 border-stone-800'
                : 'bg-stone-900 text-stone-100 border-stone-800'
            }`}
          >
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-stone-800 text-[11px] text-stone-400">
              <input
                type="text"
                value={block.language}
                onChange={(e) =>
                  onChange({ ...block, language: e.target.value })
                }
                className="bg-transparent outline-none font-mono uppercase tracking-wider w-28"
                placeholder="language"
              />
              <span>Code</span>
            </div>
            <textarea
              ref={textareaRef}
              rows={2}
              value={block.text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="// Write code..."
              className="w-full resize-none overflow-hidden bg-transparent outline-none p-3 font-mono text-xs sm:text-sm leading-relaxed text-stone-100"
            />
          </div>
        );
      case 'divider':
        return <hr className="my-3 border-stone-500/20" />;
      case 'image':
        return (
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileUpload(file);
              }}
            />
            {block.url ? (
              <figure className="space-y-1.5">
                <div className="relative group/img overflow-hidden rounded-xl border border-stone-500/15">
                  <img
                    src={block.url}
                    alt={block.caption || 'Journal image'}
                    className="w-full max-h-[460px] object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-0 group-hover/img:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-black/65 text-white hover:bg-black/80"
                    >
                      Replace
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-stone-400">
                  <input
                    type="text"
                    value={block.caption}
                    onChange={(e) =>
                      onChange({ ...block, caption: e.target.value })
                    }
                    placeholder="Add a caption..."
                    className="flex-1 bg-transparent outline-none italic"
                  />
                  <span className="font-mono text-[10px] opacity-70 truncate max-w-[220px]">
                    {block.url}
                  </span>
                </div>
              </figure>
            ) : (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files[0];
                  if (file) void handleFileUpload(file);
                }}
                className={`w-full py-8 px-4 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 text-xs transition-colors ${
                  isDark
                    ? 'border-stone-700 hover:bg-stone-900 text-stone-400'
                    : 'border-stone-300 hover:bg-stone-100/70 text-stone-500'
                }`}
              >
                <ImagePlus className="w-6 h-6 opacity-70" />
                <span className="font-medium">
                  {uploading
                    ? 'Uploading to /media/<id>/...'
                    : 'Click or drop an image to upload to /media/<id>/'}
                </span>
              </button>
            )}
          </div>
        );
      case 'paragraph':
        return (
          <textarea
            ref={textareaRef}
            rows={1}
            value={block.text}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type '/' for commands (Kanban, Timeline, Gantt, Sub-page...)"
            className={`w-full resize-none overflow-hidden bg-transparent outline-none text-base leading-relaxed ${textColorClass}`}
          />
        );
      case 'subpage':
        return (
          <button
            type="button"
            onClick={() => {
              if (block.targetPageId) {
                onOpenSubpage(block.targetPageId);
              } else {
                onCreateSubpageBlock();
              }
            }}
            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
              isDark
                ? 'bg-stone-900/70 border-stone-800 hover:bg-stone-800/80'
                : 'bg-stone-50 border-stone-200 hover:bg-stone-100/90'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-lg shrink-0">{block.icon || '📄'}</span>
              <span className="text-sm font-medium underline decoration-stone-400/50 underline-offset-4 truncate">
                {block.title || 'Untitled Sub-page'}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs text-stone-400 shrink-0">
              <FileText className="w-3.5 h-3.5" />
              <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </button>
        );
      case 'kanban':
        return (
          <KanbanWidget block={block} isDark={isDark} onChange={onChange} />
        );
      case 'timeline':
        return (
          <TimelineWidget block={block} isDark={isDark} onChange={onChange} />
        );
      case 'gantt':
        return (
          <GanttWidget block={block} isDark={isDark} onChange={onChange} />
        );
      default: {
        const _exhaustive: never = block;
        throw new Error(`Unhandled block type: ${String(_exhaustive)}`);
      }
    }
  };

  return (
    <div
      onDragOver={onDragOver}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      className={`group relative flex items-start gap-1.5 rounded-lg px-2 py-1 -mx-2 transition-all ${
        block.type !== 'callout' ? bgColorClass : ''
      } ${isDragging ? 'opacity-40' : ''} ${
        isDropTarget ? 'ring-2 ring-amber-500/70' : ''
      }`}
    >
      {/* Left Hover Gutter with Drag Handle */}
      <div className="flex items-center gap-0.5 pt-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
        <button
          type="button"
          draggable
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', block.id);
            onDragStart();
          }}
          onDragEnd={onDragEnd}
          title="Drag to reorder block"
          className="p-0.5 rounded hover:bg-stone-500/15 text-stone-400 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title="Add block below"
          onClick={() => onInsertBelow('paragraph')}
          className="p-0.5 rounded hover:bg-stone-500/15 text-stone-400"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <div className="relative">
          <button
            type="button"
            title="Block options"
            onClick={() => setMenuOpen((v) => !v)}
            className="p-0.5 rounded hover:bg-stone-500/15 text-stone-400"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>

          {menuOpen && (
            <div
              className={`absolute left-0 top-6 z-40 w-60 rounded-xl border shadow-xl p-2 space-y-2 text-xs ${
                isDark
                  ? 'bg-stone-900 border-stone-700 text-stone-100'
                  : 'bg-white border-stone-200 text-stone-800'
              }`}
            >
              <div className="flex items-center justify-between px-1.5 py-1 border-b border-stone-500/15">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => {
                    onMove(-1);
                    setMenuOpen(false);
                  }}
                  className="p-1 rounded hover:bg-stone-500/15 disabled:opacity-30"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === total - 1}
                  onClick={() => {
                    onMove(1);
                    setMenuOpen(false);
                  }}
                  className="p-1 rounded hover:bg-stone-500/15 disabled:opacity-30"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicate();
                    setMenuOpen(false);
                  }}
                  className="p-1 rounded hover:bg-stone-500/15"
                  title="Duplicate"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete();
                    setMenuOpen(false);
                  }}
                  className="p-1 rounded hover:bg-rose-500/15 text-rose-500"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Turn Into */}
              <div>
                <div className="px-1.5 mb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  Turn into
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {BLOCK_MENU_ITEMS.slice(0, 10).map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => {
                        onConvertType(item.type);
                        setMenuOpen(false);
                      }}
                      className={`text-left px-2 py-1 rounded hover:bg-stone-500/15 truncate ${
                        block.type === item.type ? 'font-semibold text-amber-600' : ''
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Text Color */}
              <div>
                <div className="px-1.5 mb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  Text color
                </div>
                <div className="flex flex-wrap gap-1 px-1">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateStyle({ color: c })}
                      className={`px-1.5 py-0.5 rounded border text-[11px] capitalize ${
                        style.color === c
                          ? 'border-amber-500 font-semibold'
                          : 'border-stone-500/20'
                      } ${TEXT_COLOR_CLASSES[c]}`}
                    >
                      A
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Highlight */}
              <div>
                <div className="px-1.5 mb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  Highlight
                </div>
                <div className="flex flex-wrap gap-1 px-1">
                  {BG_COLORS.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      title={bg}
                      onClick={() => updateStyle({ background: bg })}
                      className={`w-5 h-5 rounded border ${
                        style.background === bg
                          ? 'border-amber-500 ring-1 ring-amber-500'
                          : 'border-stone-500/25'
                      } ${BG_COLOR_CLASSES[bg]}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Block Body */}
      <div className="relative flex-1 min-w-0">
        {renderContent()}

        {/* Slash Command Menu */}
        {slashOpen && filteredSlashItems.length > 0 && (
          <div
            className={`absolute left-0 top-full mt-1 z-40 w-64 max-h-72 overflow-y-auto rounded-xl border shadow-xl p-1.5 ${
              isDark
                ? 'bg-stone-900 border-stone-700 text-stone-100'
                : 'bg-white border-stone-200 text-stone-800'
            }`}
          >
            <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
              Insert block
            </div>
            {filteredSlashItems.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => {
                  if (item.type === 'subpage') {
                    onCreateSubpageBlock();
                  } else {
                    onChange(
                      convertBlock(
                        { ...block, text: '' } as JournalBlock,
                        item.type
                      )
                    );
                  }
                  setSlashOpen(false);
                  setSlashFilter('');
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-stone-500/15 flex flex-col"
              >
                <span className="text-xs font-medium">{item.label}</span>
                <span className="text-[11px] text-stone-400">{item.hint}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
