// Branded domain IDs
export type Brand<T, B extends string> = T & { readonly __brand: B };

export type PageId = Brand<string, 'PageId'>;
export type BlockId = Brand<string, 'BlockId'>;
export type MediaId = Brand<string, 'MediaId'>;

export const asPageId = (id: string): PageId => id as PageId;
export const asBlockId = (id: string): BlockId => id as BlockId;
export const asMediaId = (id: string): MediaId => id as MediaId;

// Const registries (no TypeScript enums)
export const BLOCK_TYPES = [
  'paragraph',
  'heading_1',
  'heading_2',
  'heading_3',
  'bullet_list',
  'numbered_list',
  'todo',
  'quote',
  'callout',
  'code',
  'divider',
  'image',
  'subpage',
  'kanban',
  'timeline',
  'gantt',
] as const;

export type BlockType = (typeof BLOCK_TYPES)[number];

export const PAGE_FONTS = ['sans', 'serif', 'mono'] as const;
export type PageFont = (typeof PAGE_FONTS)[number];

export const PAGE_WIDTHS = ['standard', 'wide'] as const;
export type PageWidth = (typeof PAGE_WIDTHS)[number];

export const PAGE_THEMES = [
  'default',
  'warm-paper',
  'sage',
  'lavender',
  'sandstone',
  'moss',
  'ocean',
  'terracotta',
  'newsprint',
  'nordic',
  'midnight',
  'charcoal',
  'forest-night',
  'espresso',
  'abyss',
] as const;
export type PageTheme = (typeof PAGE_THEMES)[number];

// Responsive Viewport Schema (phone < 640px, tablet 640-1023px, desktop >= 1024px)
export const VIEWPORT_MODES = ['phone', 'tablet', 'desktop'] as const;
export type ViewportMode = (typeof VIEWPORT_MODES)[number];

export const RESPONSIVE_BREAKPOINTS = {
  phoneMax: 639,
  tabletMin: 640,
  tabletMax: 1023,
  desktopMin: 1024,
} as const;

export interface ResponsiveLayoutSchema {
  mode: ViewportMode;
  width: number;
  sidebarVariant: 'drawer' | 'overlay' | 'pinned';
  stylePanelVariant: 'sheet' | 'overlay' | 'docked';
  kanbanColumns: 1 | 2 | 3;
  showBottomNav: boolean;
  isTouchLayout: boolean;
}

export function resolveViewportMode(width: number): ViewportMode {
  if (width <= RESPONSIVE_BREAKPOINTS.phoneMax) return 'phone';
  if (width <= RESPONSIVE_BREAKPOINTS.tabletMax) return 'tablet';
  return 'desktop';
}

export function buildResponsiveSchema(
  width: number,
  overrideMode?: ViewportMode | 'auto'
): ResponsiveLayoutSchema {
  const mode: ViewportMode =
    overrideMode && overrideMode !== 'auto'
      ? overrideMode
      : resolveViewportMode(width);

  switch (mode) {
    case 'phone':
      return {
        mode: 'phone',
        width,
        sidebarVariant: 'drawer',
        stylePanelVariant: 'sheet',
        kanbanColumns: 1,
        showBottomNav: true,
        isTouchLayout: true,
      };
    case 'tablet':
      return {
        mode: 'tablet',
        width,
        sidebarVariant: 'overlay',
        stylePanelVariant: 'overlay',
        kanbanColumns: 2,
        showBottomNav: false,
        isTouchLayout: true,
      };
    case 'desktop':
      return {
        mode: 'desktop',
        width,
        sidebarVariant: 'pinned',
        stylePanelVariant: 'docked',
        kanbanColumns: 3,
        showBottomNav: false,
        isTouchLayout: false,
      };
    default: {
      const _exhaustive: never = mode;
      throw new Error(`Unhandled viewport mode: ${String(_exhaustive)}`);
    }
  }
}

export const TEXT_COLORS = [
  'default',
  'gray',
  'brown',
  'orange',
  'amber',
  'green',
  'blue',
  'purple',
  'rose',
] as const;
export type TextColor = (typeof TEXT_COLORS)[number];

export const BG_COLORS = [
  'none',
  'gray',
  'brown',
  'orange',
  'amber',
  'green',
  'blue',
  'purple',
  'rose',
] as const;
export type BgColor = (typeof BG_COLORS)[number];

export const MOODS = [
  'calm',
  'happy',
  'focused',
  'grateful',
  'reflective',
  'energized',
  'tired',
] as const;
export type Mood = (typeof MOODS)[number];

// BYOK AI Providers
export const AI_PROVIDERS = [
  'gemini',
  'openai',
  'anthropic',
  'openrouter',
  'custom',
] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];

export const PROVIDER_META: Record<
  AiProvider,
  {
    label: string;
    defaultModel: string;
    defaultBaseUrl: string;
    models: readonly string[];
    placeholderKey: string;
  }
> = {
  gemini: {
    label: 'Google Gemini',
    defaultModel: 'gemini-2.5-flash',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    placeholderKey: 'AIza...',
  },
  openai: {
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    defaultBaseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1', 'o3-mini'],
    placeholderKey: 'sk-...',
  },
  anthropic: {
    label: 'Anthropic Claude',
    defaultModel: 'claude-sonnet-4-20250514',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    models: [
      'claude-sonnet-4-20250514',
      'claude-3-7-sonnet-latest',
      'claude-3-5-haiku-latest',
    ],
    placeholderKey: 'sk-ant-...',
  },
  openrouter: {
    label: 'OpenRouter',
    defaultModel: 'openai/gpt-4o-mini',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    models: [
      'openai/gpt-4o-mini',
      'anthropic/claude-3.5-sonnet',
      'google/gemini-2.5-flash',
      'meta-llama/llama-3.3-70b-instruct',
    ],
    placeholderKey: 'sk-or-...',
  },
  custom: {
    label: 'Custom (OpenAI-Compatible)',
    defaultModel: 'llama3.2',
    defaultBaseUrl: 'http://localhost:11434/v1',
    models: ['llama3.2', 'deepseek-chat', 'qwen2.5'],
    placeholderKey: 'Optional API key...',
  },
};

export const AI_ACTIONS = [
  'continue',
  'summarize',
  'reflect',
  'polish',
  'custom',
] as const;
export type AiAction = (typeof AI_ACTIONS)[number];

export interface AiConfig {
  provider: AiProvider;
  configured: boolean;
  maskedKey: string | null;
  model: string;
  baseUrl: string;
}

export interface UpdateAiConfigInput {
  provider?: AiProvider;
  apiKey?: string | null;
  model?: string;
  baseUrl?: string;
}

export interface AiGenerateInput {
  action: AiAction;
  prompt?: string;
  pageTitle?: string;
  pageText?: string;
}

export interface AiGenerateResponse {
  text: string;
  provider: AiProvider;
  model: string;
}

export interface AiTestInput {
  provider?: AiProvider;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

export interface AiTestResponse {
  ok: true;
  provider: AiProvider;
  model: string;
  latencyMs: number;
  message: string;
}

export interface UserPreferences {
  defaultTheme: PageTheme;
  defaultFont: PageFont;
  defaultWidth: PageWidth;
}

// Productivity Widget Types
export const WIDGET_STYLES = [
  'minimal',
  'editorial',
  'blueprint',
  'elevated',
  'glass',
  'compact',
] as const;
export type WidgetStyle = (typeof WIDGET_STYLES)[number];

export interface KanbanCard {
  id: string;
  title: string;
  tag: string;
}

export interface KanbanColumn {
  id: string;
  title: string;
  cards: KanbanCard[];
}

export const TIMELINE_STATUSES = ['planned', 'in_progress', 'done'] as const;
export type TimelineStatus = (typeof TIMELINE_STATUSES)[number];

export interface TimelineItem {
  id: string;
  date: string;
  title: string;
  description: string;
  status: TimelineStatus;
}

export interface GanttTask {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  progress: number;
  color: 'amber' | 'emerald' | 'sky' | 'violet' | 'rose';
}

export interface BlockStyle {
  color: TextColor;
  background: BgColor;
}

interface BaseBlock {
  id: BlockId;
  style?: BlockStyle;
}

export interface TextBlock extends BaseBlock {
  type:
    | 'paragraph'
    | 'heading_1'
    | 'heading_2'
    | 'heading_3'
    | 'bullet_list'
    | 'numbered_list'
    | 'quote';
  text: string;
}

export interface TodoBlock extends BaseBlock {
  type: 'todo';
  text: string;
  checked: boolean;
}

export interface CalloutBlock extends BaseBlock {
  type: 'callout';
  icon: string;
  text: string;
}

export interface CodeBlock extends BaseBlock {
  type: 'code';
  language: string;
  text: string;
}

export interface DividerBlock extends BaseBlock {
  type: 'divider';
}

export interface ImageBlock extends BaseBlock {
  type: 'image';
  mediaId?: MediaId;
  url: string;
  caption: string;
}

export interface SubpageBlock extends BaseBlock {
  type: 'subpage';
  targetPageId: PageId;
  title: string;
  icon: string;
}

export interface KanbanBlock extends BaseBlock {
  type: 'kanban';
  title: string;
  widgetStyle?: WidgetStyle;
  columns: KanbanColumn[];
}

export interface TimelineBlock extends BaseBlock {
  type: 'timeline';
  title: string;
  widgetStyle?: WidgetStyle;
  items: TimelineItem[];
}

export interface GanttBlock extends BaseBlock {
  type: 'gantt';
  title: string;
  widgetStyle?: WidgetStyle;
  tasks: GanttTask[];
}

export type JournalBlock =
  | TextBlock
  | TodoBlock
  | CalloutBlock
  | CodeBlock
  | DividerBlock
  | ImageBlock
  | SubpageBlock
  | KanbanBlock
  | TimelineBlock
  | GanttBlock;

export const COVER_ASPECT_RATIOS = [
  '3:1',
  '21:9',
  '16:9',
  '4:1',
  '4:3',
  '1:1',
] as const;
export type CoverAspectRatio = (typeof COVER_ASPECT_RATIOS)[number];

export type PageCover =
  | { type: 'none' }
  | { type: 'gradient'; value: string; aspectRatio?: CoverAspectRatio }
  | { type: 'solid'; value: string; aspectRatio?: CoverAspectRatio }
  | {
      type: 'image';
      value: string;
      mediaId?: MediaId;
      aspectRatio?: CoverAspectRatio;
    };

export interface PageDecoration {
  icon: string;
  iconMediaId?: MediaId;
  iconRatio?: '1:1' | '4:3' | '3:4' | '16:9';
  cover: PageCover;
  font: PageFont;
  width: PageWidth;
  theme: PageTheme;
  mood: Mood | null;
  tags: string[];
}

export interface PageContent {
  version: 1;
  blocks: JournalBlock[];
}

export interface MediaAsset {
  id: MediaId;
  pageId: PageId | null;
  filename: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface JournalPageSummary {
  id: PageId;
  title: string;
  parentId: PageId | null;
  isFavorite: boolean;
  journalDate: string | null;
  decoration: PageDecoration;
  createdAt: string;
  updatedAt: string;
}

export interface JournalPage extends JournalPageSummary {
  content: PageContent;
  media: MediaAsset[];
}

export interface CreatePageInput {
  title?: string;
  parentId?: PageId | null;
  journalDate?: string | null;
  decoration?: PageDecoration;
  content?: PageContent;
}

export interface UpdatePageInput {
  title?: string;
  parentId?: PageId | null;
  isFavorite?: boolean;
  journalDate?: string | null;
  decoration?: PageDecoration;
  content?: PageContent;
}

export const DEFAULT_BLOCK_STYLE: BlockStyle = {
  color: 'default',
  background: 'none',
};

export function createShortId(prefix = 'id'): string {
  const rand =
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rand}`;
}

export function createBlockId(): BlockId {
  return asBlockId(createShortId('blk'));
}

function addDaysIso(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function createBlock(type: BlockType, text = ''): JournalBlock {
  const id = createBlockId();
  switch (type) {
    case 'paragraph':
    case 'heading_1':
    case 'heading_2':
    case 'heading_3':
    case 'bullet_list':
    case 'numbered_list':
    case 'quote':
      return { id, type, text, style: { ...DEFAULT_BLOCK_STYLE } };
    case 'todo':
      return {
        id,
        type: 'todo',
        text,
        checked: false,
        style: { ...DEFAULT_BLOCK_STYLE },
      };
    case 'callout':
      return {
        id,
        type: 'callout',
        icon: '✨',
        text,
        style: { color: 'default', background: 'amber' },
      };
    case 'code':
      return {
        id,
        type: 'code',
        language: 'typescript',
        text,
        style: { ...DEFAULT_BLOCK_STYLE },
      };
    case 'divider':
      return { id, type: 'divider' };
    case 'image':
      return {
        id,
        type: 'image',
        url: '',
        caption: '',
        style: { ...DEFAULT_BLOCK_STYLE },
      };
    case 'subpage':
      return {
        id,
        type: 'subpage',
        targetPageId: asPageId(''),
        title: text || 'Untitled Sub-page',
        icon: '📄',
      };
    case 'kanban':
      return {
        id,
        type: 'kanban',
        title: text || 'Kanban Board',
        widgetStyle: 'minimal',
        columns: [
          {
            id: createShortId('col'),
            title: 'To Do',
            cards: [
              { id: createShortId('card'), title: 'Plan weekly goals', tag: 'focus' },
            ],
          },
          {
            id: createShortId('col'),
            title: 'In Progress',
            cards: [
              { id: createShortId('card'), title: 'Write daily journal', tag: 'habit' },
            ],
          },
          {
            id: createShortId('col'),
            title: 'Done',
            cards: [],
          },
        ],
      };
    case 'timeline':
      return {
        id,
        type: 'timeline',
        title: text || 'Project Timeline',
        widgetStyle: 'editorial',
        items: [
          {
            id: createShortId('tl'),
            date: addDaysIso(0),
            title: 'Kickoff Milestone',
            description: 'Outline goals and initial notes',
            status: 'done',
          },
          {
            id: createShortId('tl'),
            date: addDaysIso(3),
            title: 'Mid-week Review',
            description: 'Check progress and adjust priorities',
            status: 'in_progress',
          },
          {
            id: createShortId('tl'),
            date: addDaysIso(7),
            title: 'Wrap-up Reflection',
            description: 'Summarize outcomes and next steps',
            status: 'planned',
          },
        ],
      };
    case 'gantt':
      return {
        id,
        type: 'gantt',
        title: text || 'Gantt Agenda',
        widgetStyle: 'blueprint',
        tasks: [
          {
            id: createShortId('gt'),
            title: 'Research & Notes',
            startDate: addDaysIso(0),
            endDate: addDaysIso(3),
            progress: 100,
            color: 'emerald',
          },
          {
            id: createShortId('gt'),
            title: 'Core Execution',
            startDate: addDaysIso(2),
            endDate: addDaysIso(8),
            progress: 100,
            color: 'amber',
          },
          {
            id: createShortId('gt'),
            title: 'Review & Polish',
            startDate: addDaysIso(7),
            endDate: addDaysIso(11),
            progress: 100,
            color: 'sky',
          },
        ],
      };
    default: {
      const _exhaustive: never = type;
      throw new Error(`Unsupported block type: ${String(_exhaustive)}`);
    }
  }
}

export function createDefaultDecoration(
  prefs?: Partial<UserPreferences>
): PageDecoration {
  return {
    icon: '📓',
    cover: {
      type: 'gradient',
      value: 'from-amber-100 via-rose-100 to-indigo-100',
    },
    font: prefs?.defaultFont ?? 'sans',
    width: prefs?.defaultWidth ?? 'standard',
    theme: prefs?.defaultTheme ?? 'default',
    mood: null,
    tags: [],
  };
}

export function createDefaultContent(): PageContent {
  return {
    version: 1,
    blocks: [createBlock('paragraph', '')],
  };
}

export function extractPlainText(content: PageContent): string {
  const parts: string[] = [];
  for (const block of content.blocks) {
    switch (block.type) {
      case 'paragraph':
      case 'heading_1':
      case 'heading_2':
      case 'heading_3':
      case 'bullet_list':
      case 'numbered_list':
      case 'quote':
      case 'todo':
      case 'callout':
      case 'code':
        if (block.text.trim()) parts.push(block.text.trim());
        break;
      case 'image':
        if (block.caption.trim()) parts.push(block.caption.trim());
        break;
      case 'subpage':
        if (block.title.trim()) parts.push(block.title.trim());
        break;
      case 'kanban':
        parts.push(block.title);
        for (const col of block.columns) {
          parts.push(col.title);
          for (const card of col.cards) {
            if (card.title.trim()) parts.push(card.title.trim());
          }
        }
        break;
      case 'timeline':
        parts.push(block.title);
        for (const item of block.items) {
          if (item.title.trim()) parts.push(item.title.trim());
          if (item.description.trim()) parts.push(item.description.trim());
        }
        break;
      case 'gantt':
        parts.push(block.title);
        for (const task of block.tasks) {
          if (task.title.trim()) parts.push(task.title.trim());
        }
        break;
      case 'divider':
        break;
      default: {
        const _exhaustive: never = block;
        throw new Error(`Unhandled block type: ${String(_exhaustive)}`);
      }
    }
  }
  return parts.join('\n');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isPageDecoration(value: unknown): value is PageDecoration {
  if (!isRecord(value)) return false;
  if (typeof value['icon'] !== 'string') return false;
  if (!isRecord(value['cover'])) return false;
  const coverType = value['cover']['type'];
  if (
    coverType !== 'none' &&
    coverType !== 'gradient' &&
    coverType !== 'solid' &&
    coverType !== 'image'
  ) {
    return false;
  }
  if (!PAGE_FONTS.includes(value['font'] as PageFont)) return false;
  if (!PAGE_WIDTHS.includes(value['width'] as PageWidth)) return false;
  if (!PAGE_THEMES.includes(value['theme'] as PageTheme)) return false;
  if (value['mood'] !== null && !MOODS.includes(value['mood'] as Mood)) {
    return false;
  }
  if (
    !Array.isArray(value['tags']) ||
    !value['tags'].every((t) => typeof t === 'string')
  ) {
    return false;
  }
  return true;
}

export function isPageContent(value: unknown): value is PageContent {
  if (!isRecord(value)) return false;
  if (value['version'] !== 1) return false;
  if (!Array.isArray(value['blocks'])) return false;
  return value['blocks'].every((b) => {
    if (!isRecord(b)) return false;
    if (typeof b['id'] !== 'string') return false;
    return BLOCK_TYPES.includes(b['type'] as BlockType);
  });
}
