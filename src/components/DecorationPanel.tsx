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

  const isDark = THEME_STYLES[decoration.theme].isDark;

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
    <aside
      className={`w-80 shrink-0 border-l h-full overflow-y-auto p-5 space-y-6 ${
        isDark
          ? 'bg-stone-900 border-stone-800 text-stone-100'
          : 'bg-white border-stone-200 text-stone-900'
      }`}
    >
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-sm">Decorate Page</h2>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded hover:bg-stone-500/15"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Page Theme */}
      <section className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-stone-400">
          Paper Theme
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {PAGE_THEMES.map((themeKey) => {
            const t = THEME_STYLES[themeKey];
            const active = decoration.theme === themeKey;
            return (
              <button
                key={themeKey}
                type="button"
                onClick={() => onChange({ ...decoration, theme: themeKey })}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
                  active
                    ? 'border-amber-500 ring-1 ring-amber-500'
                    : isDark
                      ? 'border-stone-800 hover:border-stone-700'
                      : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                <span className={`w-5 h-5 rounded-full border ${t.swatch}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Typography & Width */}
      <section className="space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-stone-400">
          Typography & Layout
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {PAGE_FONTS.map((font) => (
            <button
              key={font}
              type="button"
              onClick={() => onChange({ ...decoration, font })}
              className={`py-2 px-2 rounded-lg border text-xs transition-all ${
                FONT_CLASSES[font].className
              } ${
                decoration.font === font
                  ? 'border-amber-500 ring-1 ring-amber-500 font-semibold'
                  : isDark
                    ? 'border-stone-800 hover:border-stone-700'
                    : 'border-stone-200 hover:border-stone-300'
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
              className={`py-1.5 px-3 rounded-lg border text-xs capitalize ${
                decoration.width === width
                  ? 'border-amber-500 ring-1 ring-amber-500 font-semibold'
                  : isDark
                    ? 'border-stone-800 hover:border-stone-700'
                    : 'border-stone-200 hover:border-stone-300'
              }`}
            >
              {width} width
            </button>
          ))}
        </div>
      </section>

      {/* Cover Banner */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Cover Banner
          </span>
          {decoration.cover.type !== 'none' && (
            <button
              type="button"
              onClick={() =>
                onChange({ ...decoration, cover: { type: 'none' } })
              }
              className="text-[11px] text-rose-500 hover:underline"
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
          className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-dashed text-xs font-medium transition-colors ${
            isDark
              ? 'border-stone-700 hover:bg-stone-800'
              : 'border-stone-300 hover:bg-stone-50'
          }`}
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>{uploading ? 'Uploading to /media/...' : 'Upload Cover Image'}</span>
        </button>

        <div className="grid grid-cols-3 gap-1.5">
          {COVER_GRADIENTS.map((g) => (
            <button
              key={g.name}
              type="button"
              title={g.name}
              onClick={() =>
                onChange({
                  ...decoration,
                  cover: { type: 'gradient', value: g.value },
                })
              }
              className={`h-10 rounded-lg bg-gradient-to-r ${g.value} border ${
                decoration.cover.type === 'gradient' &&
                decoration.cover.value === g.value
                  ? 'border-amber-500 ring-2 ring-amber-500'
                  : 'border-black/10'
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
              onClick={() =>
                onChange({
                  ...decoration,
                  cover: { type: 'solid', value: s.value },
                })
              }
              className={`h-7 rounded-md ${s.value} border ${
                decoration.cover.type === 'solid' &&
                decoration.cover.value === s.value
                  ? 'border-amber-500 ring-2 ring-amber-500'
                  : 'border-black/10'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Icon */}
      <section className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-stone-400">
          Page Icon
        </div>
        <div className="grid grid-cols-8 gap-1">
          {ICON_PRESETS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onChange({ ...decoration, icon: emoji })}
              className={`text-lg p-1 rounded hover:bg-stone-500/15 ${
                decoration.icon === emoji ? 'bg-amber-500/20' : ''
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
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Journal Mood
          </span>
          {decoration.mood && (
            <button
              type="button"
              onClick={() => onChange({ ...decoration, mood: null })}
              className="text-[11px] text-stone-400 hover:underline"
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
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs ${
                  active
                    ? 'border-amber-500 bg-amber-500/15 font-medium'
                    : isDark
                      ? 'border-stone-800 hover:border-stone-700'
                      : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                <span>{MOOD_META[mood].emoji}</span>
                <span>{MOOD_META[mood].label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Registered Media in SQLite */}
      <section className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-stone-400">
          Page Media ({media.length})
        </div>
        {media.length === 0 ? (
          <p className="text-xs text-stone-400">
            Uploaded cover & inline images appear here with their{' '}
            <code>/media/&lt;id&gt;/</code> paths registered in SQLite.
          </p>
        ) : (
          <div className="space-y-2">
            {media.map((item) => (
              <div
                key={item.id}
                className={`flex items-center gap-2 p-2 rounded-lg border text-xs ${
                  isDark ? 'border-stone-800 bg-stone-950' : 'border-stone-200 bg-stone-50'
                }`}
              >
                {item.mimeType.startsWith('image/') && (
                  <img
                    src={item.storagePath}
                    alt={item.filename}
                    className="w-9 h-9 rounded object-cover shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{item.filename}</div>
                  <div className="truncate text-[10px] text-stone-400 font-mono">
                    {item.storagePath}
                  </div>
                </div>
                <button
                  type="button"
                  title="Copy path"
                  onClick={() => navigator.clipboard.writeText(item.storagePath)}
                  className="p-1 rounded hover:bg-stone-500/15 text-stone-400"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Delete media"
                  onClick={() => onDeleteMedia(item.id)}
                  className="p-1 rounded hover:bg-rose-500/15 text-stone-400 hover:text-rose-500"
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
