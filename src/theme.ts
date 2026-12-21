import type {
  BgColor,
  Mood,
  PageFont,
  PageTheme,
  TextColor,
} from '../shared/types';

export interface ThemeStyle {
  label: string;
  swatch: string;
  isDark: boolean;
}

export const THEME_STYLES: Record<PageTheme, ThemeStyle> = {
  default: {
    label: 'Paper Light',
    swatch: 'bg-[#FCFDFF] border-[#DCE1EA]',
    isDark: false,
  },
  'warm-paper': {
    label: 'Warm Linen',
    swatch: 'bg-[#F8F6F1] border-[#DDD7CB]',
    isDark: false,
  },
  sage: {
    label: 'Mist Sage',
    swatch: 'bg-[#F3F7F5] border-[#D3DFD9]',
    isDark: false,
  },
  lavender: {
    label: 'Soft Slate',
    swatch: 'bg-[#F5F6FA] border-[#D8DCE9]',
    isDark: false,
  },
  midnight: {
    label: 'Midnight Ink',
    swatch: 'bg-[#171B24] border-[#313847]',
    isDark: true,
  },
};

export const FONT_CLASSES: Record<PageFont, { label: string; className: string }> = {
  sans: { label: 'Sans', className: 'font-sans' },
  serif: { label: 'Serif', className: 'font-serif' },
  mono: { label: 'Mono', className: 'font-mono' },
};

// Restrained single-palette tonal covers (no loud rainbow gradients)
export const COVER_GRADIENTS = [
  { name: 'Morning Mist', value: 'from-slate-100 via-slate-200 to-blue-100' },
  { name: 'Cobalt Wash', value: 'from-slate-200 via-indigo-100 to-slate-100' },
  { name: 'Deep Slate', value: 'from-slate-700 via-slate-800 to-slate-900' },
  { name: 'Steel Horizon', value: 'from-slate-300 via-slate-200 to-zinc-100' },
  { name: 'Twilight Ink', value: 'from-slate-800 via-indigo-950 to-slate-900' },
  { name: 'Quiet Cloud', value: 'from-zinc-100 via-slate-100 to-slate-200' },
] as const;

export const COVER_SOLIDS = [
  { name: 'Soft Mist', value: 'bg-slate-200' },
  { name: 'Steel', value: 'bg-slate-400' },
  { name: 'Slate', value: 'bg-slate-700' },
  { name: 'Ink', value: 'bg-slate-900' },
  { name: 'Cobalt', value: 'bg-[#335CD6]' },
  { name: 'Deep Navy', value: 'bg-[#1E2B4A]' },
] as const;

export const ICON_PRESETS = [
  '📓', '📝', '✨', '🌿', '☀️', '🌙', '☕', '🪴',
  '📚', '💭', '🎯', '🏔️', '🌊', '🎵', '📌', '🗂️',
] as const;

export const MOOD_META: Record<Mood, { emoji: string; label: string }> = {
  calm: { emoji: '😌', label: 'Calm' },
  happy: { emoji: '😊', label: 'Happy' },
  focused: { emoji: '🎯', label: 'Focused' },
  grateful: { emoji: '🙏', label: 'Grateful' },
  reflective: { emoji: '🪞', label: 'Reflective' },
  energized: { emoji: '⚡', label: 'Energized' },
  tired: { emoji: '🌙', label: 'Tired' },
};

export const TEXT_COLOR_CLASSES: Record<TextColor, string> = {
  default: 'text-ink',
  gray: 'text-ink-muted',
  brown: 'text-stone-600',
  orange: 'text-amber-700',
  amber: 'text-amber-600',
  green: 'text-emerald-700',
  blue: 'text-accent',
  purple: 'text-indigo-600',
  rose: 'text-danger',
};

export const BG_COLOR_CLASSES: Record<BgColor, string> = {
  none: '',
  gray: 'bg-surface',
  brown: 'bg-surface',
  orange: 'bg-accent-soft/70',
  amber: 'bg-accent-soft',
  green: 'bg-surface',
  blue: 'bg-accent-soft',
  purple: 'bg-accent-soft/80',
  rose: 'bg-danger-soft',
};
