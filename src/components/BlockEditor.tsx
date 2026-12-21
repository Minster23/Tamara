import { useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Code,
  FilePlus2,
  GanttChart,
  Heading2,
  ImagePlus,
  Kanban,
  List,
  Minus,
  Quote,
  Sparkles,
  Type,
} from 'lucide-react';
import {
  createBlock,
  createBlockId,
  type BlockId,
  type BlockType,
  type JournalBlock,
  type MediaAsset,
  type PageContent,
  type PageId,
} from '../../shared/types';
import { BlockItem } from './BlockItem';

interface BlockEditorProps {
  content: PageContent;
  isDark: boolean;
  onChange: (content: PageContent) => void;
  onUploadImage: (file: File) => Promise<MediaAsset>;
  onCreateSubpage: (replaceIndex?: number) => Promise<void>;
  onOpenSubpage: (targetPageId: PageId) => void;
}

const QUICK_ADD_BUTTONS: ReadonlyArray<{
  type: BlockType;
  label: string;
  icon: typeof Type;
}> = [
  { type: 'paragraph', label: 'Text', icon: Type },
  { type: 'heading_2', label: 'Heading', icon: Heading2 },
  { type: 'todo', label: 'To-do', icon: CheckSquare },
  { type: 'bullet_list', label: 'List', icon: List },
  { type: 'callout', label: 'Callout', icon: Sparkles },
  { type: 'quote', label: 'Quote', icon: Quote },
  { type: 'image', label: 'Image', icon: ImagePlus },
  { type: 'subpage', label: 'Sub-page', icon: FilePlus2 },
  { type: 'kanban', label: 'Kanban', icon: Kanban },
  { type: 'timeline', label: 'Timeline', icon: Calendar },
  { type: 'gantt', label: 'Gantt', icon: GanttChart },
  { type: 'code', label: 'Code', icon: Code },
  { type: 'divider', label: 'Divider', icon: Minus },
];

export function BlockEditor({
  content,
  isDark,
  onChange,
  onUploadImage,
  onCreateSubpage,
  onOpenSubpage,
}: BlockEditorProps) {
  const [focusedBlockId, setFocusedBlockId] = useState<BlockId | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

  const updateBlocks = (blocks: JournalBlock[]) => {
    onChange({ version: 1, blocks });
  };

  const handleDropBlock = (targetIndex: number) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDropTargetIndex(null);
      return;
    }
    const next = [...content.blocks];
    const [moved] = next.splice(draggedIndex, 1);
    if (moved) {
      next.splice(targetIndex, 0, moved);
      updateBlocks(next);
    }
    setDraggedIndex(null);
    setDropTargetIndex(null);
  };

  const handleUpdateBlock = (index: number, updated: JournalBlock) => {
    const next = [...content.blocks];
    next[index] = updated;
    updateBlocks(next);
  };

  const handleInsertBelow = (index: number, type: BlockType = 'paragraph') => {
    const newBlock = createBlock(type);
    const next = [...content.blocks];
    next.splice(index + 1, 0, newBlock);
    updateBlocks(next);
    setFocusedBlockId(newBlock.id);
  };

  const handleDeleteBlock = (index: number) => {
    if (content.blocks.length <= 1) {
      const fresh = createBlock('paragraph');
      updateBlocks([fresh]);
      setFocusedBlockId(fresh.id);
      return;
    }
    const next = content.blocks.filter((_, i) => i !== index);
    const prevBlock = next[Math.max(0, index - 1)];
    updateBlocks(next);
    if (prevBlock) setFocusedBlockId(prevBlock.id);
  };

  const handleDuplicateBlock = (index: number) => {
    const target = content.blocks[index];
    if (!target) return;
    const copy: JournalBlock = { ...target, id: createBlockId() };
    const next = [...content.blocks];
    next.splice(index + 1, 0, copy);
    updateBlocks(next);
    setFocusedBlockId(copy.id);
  };

  const handleMoveBlock = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= content.blocks.length) return;
    const next = [...content.blocks];
    const current = next[index];
    const swap = next[targetIndex];
    if (!current || !swap) return;
    next[index] = swap;
    next[targetIndex] = current;
    updateBlocks(next);
  };

  const handleConvertType = (index: number, newType: BlockType) => {
    if (newType === 'subpage') {
      void onCreateSubpage(index);
      return;
    }
    const target = content.blocks[index];
    if (!target) return;
    const existingText =
      'text' in target
        ? target.text
        : target.type === 'image'
          ? target.caption
          : '';
    const converted = createBlock(newType, existingText);
    converted.id = target.id;
    if (target.style) converted.style = target.style;
    handleUpdateBlock(index, converted);
    setFocusedBlockId(converted.id);
  };

  const handleAppendBlock = (type: BlockType) => {
    if (type === 'subpage') {
      void onCreateSubpage();
      return;
    }
    const newBlock = createBlock(type);
    updateBlocks([...content.blocks, newBlock]);
    setFocusedBlockId(newBlock.id);
  };

  let numberedCounter = 0;

  return (
    <div className="space-y-1.5 pb-24">
      {content.blocks.map((block, index) => {
        if (block.type === 'numbered_list') {
          numberedCounter += 1;
        } else {
          numberedCounter = 0;
        }

        return (
          <BlockItem
            key={block.id}
            block={block}
            index={index}
            total={content.blocks.length}
            numberedIndex={numberedCounter}
            isDark={isDark}
            autoFocus={focusedBlockId === block.id}
            isDragging={draggedIndex === index}
            isDropTarget={
              dropTargetIndex === index &&
              draggedIndex !== null &&
              draggedIndex !== index
            }
            onDragStart={() => setDraggedIndex(index)}
            onDragOver={(e) => {
              e.preventDefault();
              if (dropTargetIndex !== index) setDropTargetIndex(index);
            }}
            onDrop={() => handleDropBlock(index)}
            onDragEnd={() => {
              setDraggedIndex(null);
              setDropTargetIndex(null);
            }}
            onChange={(updated) => handleUpdateBlock(index, updated)}
            onInsertBelow={(type) => handleInsertBelow(index, type)}
            onConvertType={(type) => handleConvertType(index, type)}
            onDelete={() => handleDeleteBlock(index)}
            onDuplicate={() => handleDuplicateBlock(index)}
            onMove={(dir) => handleMoveBlock(index, dir)}
            onUploadImage={onUploadImage}
            onOpenSubpage={onOpenSubpage}
            onCreateSubpageBlock={() => void onCreateSubpage(index)}
          />
        );
      })}

      {/* Quick Insert Bar */}
      <div className="pt-6 mt-6 border-t border-stone-500/15">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
          Add block or productivity widget
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_ADD_BUTTONS.map(({ type, label, icon: Icon }) => (
            <button
              key={type}
              type="button"
              onClick={() => handleAppendBlock(type)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-colors ${
                isDark
                  ? 'border-stone-800 bg-stone-900/70 hover:bg-stone-800 text-stone-300'
                  : 'border-stone-200 bg-white/70 hover:bg-stone-100 text-stone-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5 opacity-75" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
