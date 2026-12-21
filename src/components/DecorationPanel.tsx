import { useRef, useState } from 'react';
import { Copy, Crop, ImagePlus, Trash2, Upload, X } from 'lucide-react';
import {
  COVER_ASPECT_RATIOS,
  MOODS,
  PAGE_FONTS,
  PAGE_THEMES,
  PAGE_WIDTHS,
  type CoverAspectRatio,
  type MediaAsset,
  type MediaId,
  type PageDecoration,
  type PageTheme,
} from '../../shared/types';
import {
  COVER_GRADIENTS,
  COVER_SOLIDS,
  FONT_CLASSES,
  ICON_PRESETS,
  MOOD_META,
  THEME_STYLES,
} from '../theme';
import { useResponsive } from '../responsive';
import {
  COVER_RATIO_OPTIONS,
  ICON_RATIO_OPTIONS,
  ImageCropModal,
} from './ImageCropModal';
import { isImageIcon } from './PageIcon';

interface DecorationPanelProps {
  open: boolean;
  activeTheme: PageTheme;
  decoration: PageDecoration;
  media: MediaAsset[];
  onClose: () => void;
  onChange: (decoration: PageDecoration) => void;
  onChangeGlobalTheme: (theme: PageTheme) => void;
  onUploadCover: (file: File, aspectRatio: CoverAspectRatio) => Promise<void>;
  onUploadIcon: (
    file: File,
    ratio: '1:1' | '4:3' | '3:4' | '16:9'
  ) => Promise<void>;
  onDeleteMedia: (id: MediaId) => Promise<void>;
}

interface CropState {
  target: 'cover' | 'icon';
  src: string;
  fileName: string;
  revokeOnClose: boolean;
}

export function DecorationPanel({
  open,
  activeTheme,
  decoration,
  media,
  onClose,
  onChange,
  onChangeGlobalTheme,
  onUploadCover,
  onUploadIcon,
  onDeleteMedia,
}: DecorationPanelProps) {
  const coverFileRef = useRef<HTMLInputElement>(null);
  const iconFileRef = useRef<HTMLInputElement>(null);
  const [cropState, setCropState] = useState<CropState | null>(null);
  const { layout } = useResponsive();

  if (!open) return null;

  const lightThemes = PAGE_THEMES.filter(
    (k) => THEME_STYLES[k].group === 'light'
  );
  const darkThemes = PAGE_THEMES.filter(
    (k) => THEME_STYLES[k].group === 'dark'
  );
  const coverRatio: CoverAspectRatio =
    decoration.cover.type !== 'none' && decoration.cover.aspectRatio
      ? decoration.cover.aspectRatio
      : '3:1';
  const iconIsImg = isImageIcon(decoration.icon);

  const panelClass =
    layout.stylePanelVariant === 'sheet'
      ? 'fixed inset-0 z-40 w-full bg-sidebar text-ink h-full overflow-y-auto p-5 space-y-6 animate-fade-in'
      : layout.stylePanelVariant === 'overlay'
        ? 'fixed inset-y-0 right-0 z-40 w-80 border-l border-line-strong bg-sidebar text-ink h-full overflow-y-auto p-5 space-y-6 shadow-lg animate-fade-in'
        : 'w-76 shrink-0 border-l border-line bg-sidebar text-ink h-full overflow-y-auto p-5 space-y-6 animate-fade-in';

  const closeCrop = () => {
    if (cropState?.revokeOnClose) URL.revokeObjectURL(cropState.src);
    setCropState(null);
  };

  const handleSelectFile = (
    target: 'cover' | 'icon',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCropState({
      target,
      src: URL.createObjectURL(file),
      fileName: file.name,
      revokeOnClose: true,
    });
  };

  return (
    <>
      {layout.stylePanelVariant === 'overlay' && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/35 animate-fade-in"
        />
      )}
      <aside className={panelClass}>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-sm text-ink">Page style</h2>
          <button
            type="button"
            aria-label="Close style panel"
            onClick={onClose}
            className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 15 Global Themes (applied to ALL pages) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between text-xs font-medium text-ink-subtle">
            <span>Theme (all pages)</span>
            <span>15</span>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] text-ink-subtle">Light (10)</div>
            <div className="grid grid-cols-2 gap-1.5">
              {lightThemes.map((themeKey) => {
                const t = THEME_STYLES[themeKey];
                const active = activeTheme === themeKey;
                return (
                  <button
                    key={themeKey}
                    type="button"
                    onClick={() => onChangeGlobalTheme(themeKey)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-md border text-xs font-medium transition-colors ${
                      active
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-canvas text-ink-muted hover:text-ink hover:bg-surface-hover'
                    }`}
                  >
                    <span
                      className={`relative w-4 h-4 rounded-sm border shrink-0 flex items-center justify-center ${t.swatch}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${t.accentDot}`}
                      />
                    </span>
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] text-ink-subtle">Dark (5)</div>
            <div className="grid grid-cols-2 gap-1.5">
              {darkThemes.map((themeKey) => {
                const t = THEME_STYLES[themeKey];
                const active = activeTheme === themeKey;
                return (
                  <button
                    key={themeKey}
                    type="button"
                    onClick={() => onChangeGlobalTheme(themeKey)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-md border text-xs font-medium transition-colors ${
                      active
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-canvas text-ink-muted hover:text-ink hover:bg-surface-hover'
                    }`}
                  >
                    <span
                      className={`relative w-4 h-4 rounded-sm border shrink-0 flex items-center justify-center ${t.swatch}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${t.accentDot}`}
                      />
                    </span>
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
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
                className={`py-2 px-2 rounded-md border text-xs transition-colors ${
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
                className={`py-1.5 px-3 rounded-md border text-xs capitalize transition-colors ${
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

        {/* Header Cover + Crop & Aspect Ratio */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-subtle">
              Header cover
            </span>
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
            ref={coverFileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleSelectFile('cover', e)}
          />
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => coverFileRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-md border border-dashed border-line-strong hover:border-accent hover:bg-surface-hover text-xs font-medium text-ink-muted hover:text-ink transition-colors"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Upload &amp; crop</span>
            </button>
            {decoration.cover.type === 'image' && (
              <button
                type="button"
                onClick={() =>
                  setCropState({
                    target: 'cover',
                    src:
                      decoration.cover.type === 'image'
                        ? decoration.cover.value
                        : '',
                    fileName: 'cover.webp',
                    revokeOnClose: false,
                  })
                }
                title="Crop existing cover"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md border border-line bg-canvas text-xs font-medium text-ink hover:bg-surface-hover"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Crop</span>
              </button>
            )}
          </div>

          {/* Header Ratio Selector */}
          {decoration.cover.type !== 'none' && (
            <div className="space-y-1">
              <div className="text-[11px] text-ink-subtle">Header ratio</div>
              <div className="grid grid-cols-3 gap-1">
                {COVER_ASPECT_RATIOS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      if (decoration.cover.type === 'none') return;
                      onChange({
                        ...decoration,
                        cover: { ...decoration.cover, aspectRatio: r },
                      });
                    }}
                    className={`py-1 rounded-md border text-[11px] font-mono transition-colors ${
                      coverRatio === r
                        ? 'border-accent bg-accent-soft text-accent font-medium'
                        : 'border-line bg-canvas text-ink-muted hover:text-ink'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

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
                    cover: {
                      type: 'gradient',
                      value: g.value,
                      aspectRatio: coverRatio,
                    },
                  })
                }
                className={`h-9 rounded-md bg-gradient-to-r ${g.value} border ${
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
                    cover: {
                      type: 'solid',
                      value: s.value,
                      aspectRatio: coverRatio,
                    },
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

        {/* Icon: Local Upload + Crop + Emoji */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-subtle">Icon</span>
            <div className="flex items-center gap-1">
              {iconIsImg && (
                <button
                  type="button"
                  onClick={() =>
                    setCropState({
                      target: 'icon',
                      src: decoration.icon,
                      fileName: 'icon.webp',
                      revokeOnClose: false,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-line bg-canvas text-[11px] font-medium text-ink hover:bg-surface-hover"
                >
                  <Crop className="w-3 h-3" />
                  <span>Crop</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => iconFileRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-accent hover:bg-accent-hover text-accent-ink text-[11px] font-medium"
              >
                <Upload className="w-3 h-3" />
                <span>Local file</span>
              </button>
            </div>
          </div>

          <input
            ref={iconFileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleSelectFile('icon', e)}
          />

          <div className="grid grid-cols-8 gap-1">
            {ICON_PRESETS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() =>
                  onChange({
                    ...decoration,
                    icon: emoji,
                    iconMediaId: undefined,
                    iconRatio: '1:1',
                  })
                }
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
                  className={`inline-flex items-center px-2.5 py-1 rounded-sm border text-xs transition-colors duration-150 ${
                    active
                      ? 'border-accent bg-accent-soft text-accent font-medium'
                      : 'border-line bg-canvas text-ink-muted hover:text-ink'
                  }`}
                >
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
              Uploaded covers, icons, and inline images appear here.
            </p>
          ) : (
            <div className="space-y-2">
              {media.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 p-2 rounded-md border border-line bg-canvas text-xs"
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
                    onClick={() =>
                      navigator.clipboard.writeText(item.storagePath)
                    }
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

      <ImageCropModal
        open={cropState !== null}
        title={
          cropState?.target === 'icon'
            ? 'Crop & set ratio for page icon'
            : 'Crop & set ratio for header cover'
        }
        imageSrc={cropState?.src ?? null}
        fileName={cropState?.fileName ?? 'image.webp'}
        ratioOptions={
          cropState?.target === 'icon'
            ? ICON_RATIO_OPTIONS
            : COVER_RATIO_OPTIONS
        }
        initialRatio={
          cropState?.target === 'icon'
            ? (decoration.iconRatio ?? '1:1')
            : coverRatio
        }
        outputMaxWidth={cropState?.target === 'icon' ? 512 : 1600}
        onCancel={closeCrop}
        onConfirm={async (croppedFile, ratioVal) => {
          if (cropState?.target === 'icon') {
            await onUploadIcon(
              croppedFile,
              ratioVal as '1:1' | '4:3' | '3:4' | '16:9'
            );
          } else {
            await onUploadCover(croppedFile, ratioVal as CoverAspectRatio);
          }
          closeCrop();
        }}
      />
    </>
  );
}
