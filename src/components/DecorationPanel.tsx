import { useRef, useState } from 'react';
import { Copy, ImagePlus, Trash2, X } from 'lucide-react';
import {
  MOODS,
  PAGE_FONTS,
  PAGE_THEMES,
  PAGE_WIDTHS,
  type MediaAsset,
  type MediaId,
  type PageDecoration,
} from '../../shared/types';
import {
  COVER_GRADIENTS,
  COVER_SOLIDS,
  FONT_CLASSES,
  ICON_PRESETS,
  MOOD_META,
  THEME_STYLES,
} from '../theme';

interface DecorationPanelProps {
  open: boolean;
  decoration: PageDecoration;
  media: MediaAsset[];
  onClose: () => void;
  onChange: (decoration: PageDecoration) => void;
  onUploadCover: (file: File) => Promise<void>;
  onDeleteMedia: (id: MediaId) => Promise<void>;
}

export function DecorationPanel({
  open,
  decoration,
  media,
  onClose,
  onChange,
  onUploadCover,
  onDeleteMedia,
}: DecorationPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await onUploadCover(file);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <aside className="w-76 shrink-0 border-l border-line bg-sidebar text-ink h-full overflow-y-auto p-5 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-sm text-ink">Page style</h2>
        <button
          type="button"
          aria-label="Close style panel"
          onClick={onClose}
          className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Paper Theme */}
      <section className="space-y-2">
        <div className="text-xs font-medium text-ink-subtle">Paper theme</div>
        <div className="grid grid-cols-1 gap-1.5">
          {PAGE_THEMES.map((themeKey) => {
            const t = THEME_STYLES[themeKey];
            const active = decoration.theme === themeKey;
            return (
              <button
                key={themeKey}
                type="button"
                onClick={() => onChange({ ...decoration, theme: themeKey })}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  active
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-canvas text-ink-muted hover:text-ink hover:bg-surface-hover'
                }`}
              >
                <span className={`w-4 h-4 rounded-full border ${t.swatch}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Typography & Width */}
      <section className="space-y-2.5">
        <div className="text-xs font-medium text-ink-subtle">
          Typography &amp; width
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {PAGE_FONTS.map((font) => (
            <button
              key={font}
              type="button"
              onClick={() => onChange({ ...decoration, font })}
              className={`py-2 px-2 rounded-lg border text-xs transition-colors ${
                FONT_CLASSES[font].className
              } ${
                decoration.font === font
                  ? 'border-accent bg-accent-soft text-accent font-semibold'
                  : 'border-line bg-canvas text-ink-muted hover:text-ink'
              }`}
            >
              <div className="text-base leading-none mb-1">Ag</div>
              <div>{FONT_CLASSES[font].label}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {PAGE_WIDTHS.map((width) => (
            <button
              key={width}
              type="button"
              onClick={() => onChange({ ...decoration, width })}
              className={`py-1.5 px-3 rounded-lg border text-xs capitalize transition-colors ${
                decoration.width === width
                  ? 'border-accent bg-accent-soft text-accent font-medium'
                  : 'border-line bg-canvas text-ink-muted hover:text-ink'
              }`}
            >
              {width}
            </button>
          ))}
        </div>
      </section>

      {/* Cover Banner */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-ink-subtle">Cover</span>
          {decoration.cover.type !== 'none' && (
            <button
              type="button"
              onClick={() =>
                onChange({ ...decoration, cover: { type: 'none' } })
              }
              className="text-xs text-danger hover:underline"
            >
              Remove
            </button>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-dashed border-line-strong hover:border-accent hover:bg-surface-hover text-xs font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>{uploading ? 'Uploading...' : 'Upload cover image'}</span>
        </button>

        <div className="grid grid-cols-3 gap-1.5">
          {COVER_GRADIENTS.map((g) => (
            <button
              key={g.name}
              type="button"
              title={g.name}
              aria-label={`Cover ${g.name}`}
              onClick={() =>
                onChange({
                  ...decoration,
                  cover: { type: 'gradient', value: g.value },
                })
              }
              className={`h-9 rounded-lg bg-gradient-to-r ${g.value} border ${
                decoration.cover.type === 'gradient' &&
                decoration.cover.value === g.value
                  ? 'border-accent ring-2 ring-accent'
                  : 'border-line'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-6 gap-1.5">
          {COVER_SOLIDS.map((s) => (
            <button
              key={s.name}
              type="button"
              title={s.name}
              aria-label={`Solid cover ${s.name}`}
              onClick={() =>
                onChange({
                  ...decoration,
                  cover: { type: 'solid', value: s.value },
                })
              }
              className={`h-7 rounded-md ${s.value} border ${
                decoration.cover.type === 'solid' &&
                decoration.cover.value === s.value
                  ? 'border-accent ring-2 ring-accent'
                  : 'border-line'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Icon */}
      <section className="space-y-2">
        <div className="text-xs font-medium text-ink-subtle">Icon</div>
        <div className="grid grid-cols-8 gap-1">
          {ICON_PRESETS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onChange({ ...decoration, icon: emoji })}
              className={`text-lg p-1 rounded-md hover:bg-surface-hover transition-colors ${
                decoration.icon === emoji ? 'bg-accent-soft' : ''
              }`}
            >
              {emoji}
            </button>
          ))}
        </div>
      </section>

      {/* Mood */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-ink-subtle">Mood</span>
          {decoration.mood && (
            <button
              type="button"
              onClick={() => onChange({ ...decoration, mood: null })}
              className="text-xs text-ink-subtle hover:text-ink hover:underline"
            >
              Clear
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MOODS.map((mood) => {
            const active = decoration.mood === mood;
            return (
              <button
                key={mood}
                type="button"
                onClick={() => onChange({ ...decoration, mood })}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs transition-colors ${
                  active
                    ? 'border-accent bg-accent-soft text-accent font-medium'
                    : 'border-line bg-canvas text-ink-muted hover:text-ink'
                }`}
              >
                <span>{MOOD_META[mood].emoji}</span>
                <span>{MOOD_META[mood].label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Page Media */}
      <section className="space-y-2">
        <div className="text-xs font-medium text-ink-subtle">
          Page media ({media.length})
        </div>
        {media.length === 0 ? (
          <p className="text-xs text-ink-subtle leading-relaxed">
            Uploaded cover and inline images appear here.
          </p>
        ) : (
          <div className="space-y-2">
            {media.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 p-2 rounded-lg border border-line bg-canvas text-xs"
              >
                {item.mimeType.startsWith('image/') && (
                  <img
                    src={item.storagePath}
                    alt={item.filename}
                    className="w-8 h-8 rounded object-cover shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-ink">
                    {item.filename}
                  </div>
                  <div className="truncate text-[10px] text-ink-subtle font-mono">
                    {item.storagePath}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Copy media path"
                  title="Copy path"
                  onClick={() => navigator.clipboard.writeText(item.storagePath)}
                  className="p-1 rounded hover:bg-surface-hover text-ink-subtle hover:text-ink"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Delete media"
                  title="Delete media"
                  onClick={() => onDeleteMedia(item.id)}
                  className="p-1 rounded hover:bg-danger-soft text-ink-subtle hover:text-danger"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </aside>
  );
}
