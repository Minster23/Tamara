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
  { type: 'bullet_list', label: 'Bulleted list', hint: 'Simple bullet item' },
  { type: 'numbered_list', label: 'Numbered list', hint: 'Ordered list item' },
  { type: 'todo', label: 'To-do', hint: 'Track tasks and habits' },
  { type: 'quote', label: 'Quote', hint: 'Capture a reflection' },
  { type: 'callout', label: 'Callout', hint: 'Highlighted note box' },
  { type: 'code', label: 'Code block', hint: 'Monospace snippet' },
  { type: 'image', label: 'Image', hint: 'Upload to /media/<id>/' },
  { type: 'subpage', label: 'Sub-page', hint: 'Create a page inside this page' },
  { type: 'kanban', label: 'Kanban board', hint: 'Drag-and-drop task columns' },
  { type: 'timeline', label: 'Timeline', hint: 'Milestone tracker' },
  { type: 'gantt', label: 'Gantt chart', hint: 'Visual schedule and progress' },
  { type: 'divider', label: 'Divider', hint: 'Visual separator' },
];

interface BlockItemProps {
  block: JournalBlock;
  index: number;
  total: number;
  numberedIndex: number;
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
            ? { ...style, background: 'blue' }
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
  const [slashIndex, setSlashIndex] = useState(0);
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

  const textValue = 'text' in block ? block.text : '';
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [textValue, block.type]);

  const filteredSlashItems = BLOCK_MENU_ITEMS.filter(
    (item) =>
      item.label.toLowerCase().includes(slashFilter) ||
      item.type.includes(slashFilter)
  );

  const applySlashSelection = (type: BlockType) => {
    if (type === 'subpage') {
      onCreateSubpageBlock();
    } else {
      onChange(convertBlock({ ...block, text: '' } as JournalBlock, type));
    }
    setSlashOpen(false);
    setSlashFilter('');
    setSlashIndex(0);
  };

  const handleTextChange = (nextText: string) => {
    if (nextText.startsWith('/')) {
      setSlashOpen(true);
      setSlashFilter(nextText.slice(1).toLowerCase());
      setSlashIndex(0);
    } else if (slashOpen) {
      setSlashOpen(false);
      setSlashFilter('');
    }
    if ('text' in block) {
      onChange({ ...block, text: nextText });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (slashOpen && filteredSlashItems.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIndex((i) => (i + 1) % filteredSlashItems.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIndex(
          (i) => (i - 1 + filteredSlashItems.length) % filteredSlashItems.length
        );
        return;
      }
      if (e.key === 'Escape') {
        setSlashOpen(false);
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const chosen = filteredSlashItems[slashIndex] ?? filteredSlashItems[0];
        if (chosen) applySlashSelection(chosen.type);
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey && block.type !== 'code') {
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
            className={`w-full resize-none overflow-hidden bg-transparent outline-none focus-visible:outline-none text-2xl sm:text-[1.75rem] font-bold tracking-tight leading-snug pt-3 placeholder:text-ink-subtle ${textColorClass}`}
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
            className={`w-full resize-none overflow-hidden bg-transparent outline-none focus-visible:outline-none text-xl font-semibold tracking-tight leading-snug pt-2 placeholder:text-ink-subtle ${textColorClass}`}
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
            className={`w-full resize-none overflow-hidden bg-transparent outline-none focus-visible:outline-none text-lg font-semibold leading-snug pt-1 placeholder:text-ink-subtle ${textColorClass}`}
          />
        );
      case 'bullet_list':
        return (
          <div className="flex items-start gap-2.5">
            <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-ink-subtle shrink-0" />
            <textarea
              ref={textareaRef}
              rows={1}
              value={block.text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="List item"
              className={`w-full resize-none overflow-hidden bg-transparent outline-none focus-visible:outline-none text-base leading-7 placeholder:text-ink-subtle ${textColorClass}`}
            />
          </div>
        );
      case 'numbered_list':
        return (
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 text-sm font-medium text-ink-subtle shrink-0 min-w-[1.25rem]">
              {numberedIndex}.
            </span>
            <textarea
              ref={textareaRef}
              rows={1}
              value={block.text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="List item"
              className={`w-full resize-none overflow-hidden bg-transparent outline-none focus-visible:outline-none text-base leading-7 placeholder:text-ink-subtle ${textColorClass}`}
            />
          </div>
        );
      case 'todo':
        return (
          <div className="flex items-start gap-2.5">
            <button
              type="button"
              aria-label={block.checked ? 'Mark incomplete' : 'Mark complete'}
              onClick={() => onChange({ ...block, checked: !block.checked })}
              className={`mt-1.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                block.checked
                  ? 'bg-accent border-accent text-accent-ink'
                  : 'border-line-strong hover:border-accent'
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
              className={`w-full resize-none overflow-hidden bg-transparent outline-none focus-visible:outline-none text-base leading-7 placeholder:text-ink-subtle ${textColorClass} ${
                block.checked ? 'line-through text-ink-subtle' : ''
              }`}
            />
          </div>
        );
      case 'quote':
        return (
          <div className="border-l-2 border-accent pl-4 py-0.5">
            <textarea
              ref={textareaRef}
              rows={1}
              value={block.text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write a quote..."
              className={`w-full resize-none overflow-hidden bg-transparent outline-none focus-visible:outline-none text-base italic leading-7 text-ink-muted placeholder:text-ink-subtle ${textColorClass}`}
            />
          </div>
        );
      case 'callout':
        return (
          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-line bg-accent-soft/60">
            <input
              type="text"
              value={block.icon}
              aria-label="Callout icon"
              onChange={(e) => onChange({ ...block, icon: e.target.value })}
              className="w-7 text-lg bg-transparent outline-none text-center shrink-0"
            />
            <textarea
              ref={textareaRef}
              rows={1}
              value={block.text}
              onChange={(e) => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write a note..."
              className={`w-full resize-none overflow-hidden bg-transparent outline-none focus-visible:outline-none text-sm sm:text-base leading-relaxed placeholder:text-ink-subtle ${textColorClass}`}
            />
          </div>
        );
      case 'code':
        return (
          <div className="rounded-xl border border-line bg-surface overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-line text-xs text-ink-subtle">
              <input
                type="text"
                value={block.language}
                aria-label="Code language"
                onChange={(e) =>
                  onChange({ ...block, language: e.target.value })
                }
                className="bg-transparent outline-none font-mono w-28 text-ink-muted"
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
              className="w-full resize-none overflow-hidden bg-transparent outline-none focus-visible:outline-none p-3.5 font-mono text-xs sm:text-sm leading-relaxed text-ink"
            />
          </div>
        );
      case 'divider':
        return <hr className="my-4 border-line" />;
      case 'image':
        return (
          <div className="space-y-2 my-1">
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
                <div className="relative group/img overflow-hidden rounded-xl border border-line bg-surface">
                  <img
                    src={block.url}
                    alt={block.caption || 'Journal image'}
                    className="w-full max-h-[460px] object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5 opacity-0 group-hover/img:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-elevated/90 text-ink border border-line hover:bg-elevated"
                    >
                      Replace
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle">
                  <input
                    type="text"
                    value={block.caption}
                    onChange={(e) =>
                      onChange({ ...block, caption: e.target.value })
                    }
                    placeholder="Add a caption..."
                    className="flex-1 bg-transparent outline-none italic text-ink-muted"
                  />
                  <span className="font-mono text-[11px] truncate max-w-[220px]">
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
                className="w-full py-8 px-4 rounded-xl border border-dashed border-line-strong hover:border-accent hover:bg-surface/60 flex flex-col items-center justify-center gap-2 text-xs text-ink-muted transition-colors"
              >
                <ImagePlus className="w-5 h-5 text-ink-subtle" />
                <span className="font-medium">
                  {uploading
                    ? 'Uploading image...'
                    : 'Click or drop an image to upload'}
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
            placeholder="Write something, or type '/' for blocks & widgets..."
            className={`w-full resize-none overflow-hidden bg-transparent outline-none focus-visible:outline-none text-base leading-7 placeholder:text-ink-subtle ${textColorClass}`}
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
            className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-line bg-surface/60 hover:bg-surface-hover text-left transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-base shrink-0" aria-hidden="true">
                {block.icon || '📄'}
              </span>
              <span className="text-sm font-medium text-ink underline decoration-line-strong underline-offset-4 truncate">
                {block.title || 'Untitled sub-page'}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs text-ink-subtle shrink-0">
              <FileText className="w-3.5 h-3.5" />
              <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </button>
        );
      case 'kanban':
        return <KanbanWidget block={block} onChange={onChange} />;
      case 'timeline':
        return <TimelineWidget block={block} onChange={onChange} />;
      case 'gantt':
        return <GanttWidget block={block} onChange={onChange} />;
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
        isDropTarget ? 'ring-2 ring-accent/70' : ''
      }`}
    >
      {/* Left Hover Gutter with Drag Handle */}
      <div className="flex items-center gap-0.5 pt-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
        <button
          type="button"
          draggable
          aria-label="Drag to reorder block"
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', block.id);
            onDragStart();
          }}
          onDragEnd={onDragEnd}
          title="Drag to reorder"
          className="p-0.5 rounded hover:bg-surface-hover text-ink-subtle cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          aria-label="Add block below"
          title="Add block below"
          onClick={() => onInsertBelow('paragraph')}
          className="p-0.5 rounded hover:bg-surface-hover text-ink-subtle hover:text-ink"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <div className="relative">
          <button
            type="button"
            aria-label="Block options"
            title="Block options"
            onClick={() => setMenuOpen((v) => !v)}
            className="p-0.5 rounded hover:bg-surface-hover text-ink-subtle hover:text-ink"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>

          {menuOpen && (
            <div className="absolute left-0 top-6 z-40 w-60 rounded-xl border border-line bg-elevated text-ink shadow-xl p-2 space-y-2.5 text-xs animate-scale-in">
              <div className="flex items-center justify-between px-1 pb-1.5 border-b border-line">
                <button
                  type="button"
                  disabled={index === 0}
                  aria-label="Move block up"
                  onClick={() => {
                    onMove(-1);
                    setMenuOpen(false);
                  }}
                  className="p-1.5 rounded-md hover:bg-surface-hover disabled:opacity-30"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === total - 1}
                  aria-label="Move block down"
                  onClick={() => {
                    onMove(1);
                    setMenuOpen(false);
                  }}
                  className="p-1.5 rounded-md hover:bg-surface-hover disabled:opacity-30"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Duplicate block"
                  onClick={() => {
                    onDuplicate();
                    setMenuOpen(false);
                  }}
                  className="p-1.5 rounded-md hover:bg-surface-hover"
                  title="Duplicate"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Delete block"
                  onClick={() => {
                    onDelete();
                    setMenuOpen(false);
                  }}
                  className="p-1.5 rounded-md hover:bg-danger-soft text-danger"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <div className="px-1.5 mb-1 text-xs font-medium text-ink-subtle">
                  Turn into
                </div>
                <div className="grid grid-cols-2 gap-0.5">
                  {BLOCK_MENU_ITEMS.slice(0, 10).map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => {
                        onConvertType(item.type);
                        setMenuOpen(false);
                      }}
                      className={`text-left px-2 py-1 rounded-md hover:bg-surface-hover truncate ${
                        block.type === item.type
                          ? 'font-medium text-accent bg-accent-soft'
                          : 'text-ink-muted'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="px-1.5 mb-1 text-xs font-medium text-ink-subtle">
                  Text tone
                </div>
                <div className="flex flex-wrap gap-1 px-1">
                  {TEXT_COLORS.slice(0, 5).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateStyle({ color: c })}
                      className={`px-2 py-0.5 rounded-md border text-xs ${
                        style.color === c
                          ? 'border-accent bg-accent-soft font-medium'
                          : 'border-line'
                      } ${TEXT_COLOR_CLASSES[c]}`}
                    >
                      A
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="px-1.5 mb-1 text-xs font-medium text-ink-subtle">
                  Background
                </div>
                <div className="flex flex-wrap gap-1.5 px-1">
                  {(['none', 'gray', 'blue', 'rose'] as BgColor[]).map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      aria-label={`Background ${bg}`}
                      onClick={() => updateStyle({ background: bg })}
                      className={`w-5 h-5 rounded-md border ${
                        style.background === bg
                          ? 'border-accent ring-1 ring-accent'
                          : 'border-line'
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

        {/* Slash Command Menu with Keyboard Selection */}
        {slashOpen && filteredSlashItems.length > 0 && (
          <div className="absolute left-0 top-full mt-1 z-40 w-64 max-h-72 overflow-y-auto rounded-xl border border-line bg-elevated text-ink shadow-xl p-1.5 animate-scale-in">
            <div className="px-2.5 py-1 text-xs font-medium text-ink-subtle">
              Insert block
            </div>
            {filteredSlashItems.map((item, idx) => (
              <button
                key={item.type}
                type="button"
                onClick={() => applySlashSelection(item.type)}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg flex flex-col transition-colors ${
                  idx === slashIndex
                    ? 'bg-accent-soft text-accent'
                    : 'hover:bg-surface-hover text-ink'
                }`}
              >
                <span className="text-xs font-medium">{item.label}</span>
                <span className="text-[11px] text-ink-subtle">{item.hint}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
