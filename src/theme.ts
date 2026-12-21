import type {
  BgColor,
  Mood,
  PageFont,
  PageTheme,
  TextColor,
} from '../shared/types';

export interface ThemeStyle {
  label: string;
  group: 'light' | 'dark';
  swatch: string;
  accentDot: string;
  isDark: boolean;
}

export const THEME_STYLES: Record<PageTheme, ThemeStyle> = {
  // 10 Light / Paper themes
  default: {
    label: 'Paper',
    group: 'light',
    swatch: 'bg-[#F8FAFC] border-[#CBD5E1]',
    accentDot: 'bg-[#0F766E]',
    isDark: false,
  },
  'warm-paper': {
    label: 'Linen',
    group: 'light',
    swatch: 'bg-[#F9F8F4] border-[#D1CCC0]',
    accentDot: 'bg-[#0F766E]',
    isDark: false,
  },
  sage: {
    label: 'Mineral',
    group: 'light',
    swatch: 'bg-[#F4F7F6] border-[#BCCEC8]',
    accentDot: 'bg-[#0F766E]',
    isDark: false,
  },
  lavender: {
    label: 'Chalk',
    group: 'light',
    swatch: 'bg-[#F4F5F7] border-[#C4CAD6]',
    accentDot: 'bg-[#334155]',
    isDark: false,
  },
  sandstone: {
    label: 'Sandstone',
    group: 'light',
    swatch: 'bg-[#FAF6F0] border-[#D0C0AA]',
    accentDot: 'bg-[#B45309]',
    isDark: false,
  },
  moss: {
    label: 'Botanical',
    group: 'light',
    swatch: 'bg-[#F6F7F2] border-[#C2CCB0]',
    accentDot: 'bg-[#3F6212]',
    isDark: false,
  },
  ocean: {
    label: 'Harbor',
    group: 'light',
    swatch: 'bg-[#F3F8FA] border-[#B4CFD9]',
    accentDot: 'bg-[#0E7490]',
    isDark: false,
  },
  terracotta: {
    label: 'Oxblood',
    group: 'light',
    swatch: 'bg-[#FAF6F5] border-[#CEBBB6]',
    accentDot: 'bg-[#7F1D1D]',
    isDark: false,
  },
  newsprint: {
    label: 'Newsprint',
    group: 'light',
    swatch: 'bg-[#F3F2EE] border-[#B8B4A8]',
    accentDot: 'bg-[#18181B]',
    isDark: false,
  },
  nordic: {
    label: 'Nordic',
    group: 'light',
    swatch: 'bg-[#F4F7FA] border-[#B5C7D9]',
    accentDot: 'bg-[#1D4E5F]',
    isDark: false,
  },

  // 5 Dark themes
  midnight: {
    label: 'Ink Dark',
    group: 'dark',
    swatch: 'bg-[#0F1419] border-[#334352]',
    accentDot: 'bg-[#2DD4BF]',
    isDark: true,
  },
  charcoal: {
    label: 'Graphite',
    group: 'dark',
    swatch: 'bg-[#141416] border-[#3F3F46]',
    accentDot: 'bg-[#E4E4E7]',
    isDark: true,
  },
  'forest-night': {
    label: 'Pine Night',
    group: 'dark',
    swatch: 'bg-[#0E1714] border-[#304D42]',
    accentDot: 'bg-[#6EE7B7]',
    isDark: true,
  },
  espresso: {
    label: 'Espresso',
    group: 'dark',
    swatch: 'bg-[#171311] border-[#463B34]',
    accentDot: 'bg-[#E09F5A]',
    isDark: true,
  },
  abyss: {
    label: 'Deep Sea',
    group: 'dark',
    swatch: 'bg-[#0D161C] border-[#2E4758]',
    accentDot: 'bg-[#5EEAD4]',
    isDark: true,
  },
};

export const FONT_CLASSES: Record<PageFont, { label: string; className: string }> = {
  sans: { label: 'Sans', className: 'font-sans' },
  serif: { label: 'Serif', className: 'font-serif' },
  mono: { label: 'Mono', className: 'font-mono' },
};

// Compliant single-palette tonal covers (zero purple/indigo/cyan-blue slop gradients)
export const COVER_GRADIENTS = [
  { name: 'Sea Mist', value: 'from-[#E6F4F1] to-[#F1F5F9]' },
  { name: 'Deep Tide', value: 'from-[#0F766E] to-[#134E4A]' },
  { name: 'Slate Wash', value: 'from-[#E2E8F0] to-[#F8FAFC]' },
  { name: 'Charcoal', value: 'from-[#1E293B] to-[#0F172A]' },
  { name: 'Warm Stone', value: 'from-[#E7E5E4] to-[#F5F5F4]' },
  { name: 'Pine Shadow', value: 'from-[#115E59] to-[#0F172A]' },
] as const;

export const COVER_SOLIDS = [
  { name: 'Cloud', value: 'bg-[#E2E8F0]' },
  { name: 'Stone', value: 'bg-[#CBD5E1]' },
  { name: 'Teal Mist', value: 'bg-[#CCFBF1]' },
  { name: 'Deep Teal', value: 'bg-[#0F766E]' },
  { name: 'Slate', value: 'bg-[#334155]' },
  { name: 'Obsidian', value: 'bg-[#0F172A]' },
] as const;

export const ICON_PRESETS = [
  '📓', '📝', '🌿', '☀️', '🌙', '☕', '🪴', '📚',
  '💭', '🎯', '🏔️', '🌊', '🎵', '📌', '🗂️', '🧭',
] as const;

export const MOOD_META: Record<Mood, { emoji: string; label: string }> = {
  calm: { emoji: '', label: 'Calm' },
  happy: { emoji: '', label: 'Upbeat' },
  focused: { emoji: '', label: 'Focused' },
  grateful: { emoji: '', label: 'Grateful' },
  reflective: { emoji: '', label: 'Reflective' },
  energized: { emoji: '', label: 'Energized' },
  tired: { emoji: '', label: 'Low energy' },
};

export const TEXT_COLOR_CLASSES: Record<TextColor, string> = {
  default: 'text-ink',
  gray: 'text-ink-muted',
  brown: 'text-ink-muted',
  orange: 'text-[#B45309]',
  amber: 'text-[#B45309]',
  green: 'text-accent',
  blue: 'text-accent',
  purple: 'text-ink',
  rose: 'text-danger',
};

export const BG_COLOR_CLASSES: Record<BgColor, string> = {
  none: '',
  gray: 'bg-surface',
  brown: 'bg-surface',
  orange: 'bg-surface',
  amber: 'bg-accent-soft',
  green: 'bg-accent-soft',
  blue: 'bg-accent-soft',
  purple: 'bg-surface',
  rose: 'bg-danger-soft',
};
