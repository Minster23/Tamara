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
  pageBg: string;
  surfaceBg: string;
  border: string;
  text: string;
  mutedText: string;
  isDark: boolean;
}

export const THEME_STYLES: Record<PageTheme, ThemeStyle> = {
  default: {
    label: 'Clean White',
    swatch: 'bg-white border-stone-300',
    pageBg: 'bg-white',
    surfaceBg: 'bg-stone-50',
    border: 'border-stone-200',
    text: 'text-stone-900',
    mutedText: 'text-stone-500',
    isDark: false,
  },
  'warm-paper': {
    label: 'Warm Paper',
    swatch: 'bg-[#FAF6F0] border-amber-300',
    pageBg: 'bg-[#FAF6F0]',
    surfaceBg: 'bg-[#F3ECE1]',
    border: 'border-amber-200/80',
    text: 'text-stone-900',
    mutedText: 'text-stone-600',
    isDark: false,
  },
  sage: {
    label: 'Sage Garden',
    swatch: 'bg-[#F3F7F2] border-emerald-300',
    pageBg: 'bg-[#F3F7F2]',
    surfaceBg: 'bg-[#E8F0E6]',
    border: 'border-emerald-200/80',
    text: 'text-stone-900',
    mutedText: 'text-emerald-800/70',
    isDark: false,
  },
  lavender: {
    label: 'Lavender Mist',
    swatch: 'bg-[#F7F5FC] border-violet-300',
    pageBg: 'bg-[#F7F5FC]',
    surfaceBg: 'bg-[#EEEAF8]',
    border: 'border-violet-200/80',
    text: 'text-stone-900',
    mutedText: 'text-violet-800/70',
    isDark: false,
  },
  midnight: {
    label: 'Midnight Ink',
    swatch: 'bg-stone-900 border-stone-600',
    pageBg: 'bg-stone-950',
    surfaceBg: 'bg-stone-900',
    border: 'border-stone-800',
    text: 'text-stone-100',
    mutedText: 'text-stone-400',
    isDark: true,
  },
};

export const FONT_CLASSES: Record<PageFont, { label: string; className: string }> = {
  sans: { label: 'Sans', className: 'font-sans' },
  serif: { label: 'Serif', className: 'font-serif' },
  mono: { label: 'Mono', className: 'font-mono' },
};

export const COVER_GRADIENTS = [
  { name: 'Warm Sunrise', value: 'from-amber-100 via-rose-100 to-indigo-100' },
  { name: 'Morning Sage', value: 'from-emerald-100 via-teal-100 to-cyan-100' },
  { name: 'Lavender Dusk', value: 'from-violet-200 via-fuchsia-100 to-pink-100' },
  { name: 'Ocean Breeze', value: 'from-sky-200 via-blue-100 to-indigo-200' },
  { name: 'Golden Hour', value: 'from-orange-200 via-amber-100 to-yellow-100' },
  { name: 'Midnight Aurora', value: 'from-slate-900 via-indigo-900 to-purple-900' },
] as const;

export const COVER_SOLIDS = [
  { name: 'Terracotta', value: 'bg-amber-700' },
  { name: 'Forest', value: 'bg-emerald-800' },
  { name: 'Slate', value: 'bg-slate-800' },
  { name: 'Dusty Rose', value: 'bg-rose-300' },
  { name: 'Soft Sand', value: 'bg-stone-300' },
  { name: 'Periwinkle', value: 'bg-indigo-300' },
] as const;

export const ICON_PRESETS = [
  '📓', '🌿', '✨', '☀️', '🌙', '☕', '🪴', '📝',
  '🎨', '📚', '💭', '🌸', '🔥', '🏔️', '🌊', '🎵',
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
  default: '',
  gray: 'text-stone-500',
  brown: 'text-amber-800 dark:text-amber-400',
  orange: 'text-orange-600',
  amber: 'text-amber-600',
  green: 'text-emerald-600',
  blue: 'text-blue-600',
  purple: 'text-violet-600',
  rose: 'text-rose-600',
};

export const BG_COLOR_CLASSES: Record<BgColor, string> = {
  none: '',
  gray: 'bg-stone-500/10',
  brown: 'bg-amber-900/10',
  orange: 'bg-orange-500/15',
  amber: 'bg-amber-400/20',
  green: 'bg-emerald-500/15',
  blue: 'bg-sky-500/15',
  purple: 'bg-violet-500/15',
  rose: 'bg-rose-500/15',
};
