import { useRef, useState } from 'react';
import { Calendar, Crop, ImagePlus, Palette, Plus, Upload, X } from 'lucide-react';
import type {
  CoverAspectRatio,
  JournalPage,
  PageDecoration,
} from '../../shared/types';
import { useResponsive } from '../responsive';
import { ICON_PRESETS, MOOD_META } from '../theme';
import {
  COVER_RATIO_OPTIONS,
  ICON_RATIO_OPTIONS,
  ImageCropModal,
} from './ImageCropModal';
import { isImageIcon, PageIcon } from './PageIcon';

interface PageHeaderProps {
  page: JournalPage;
  readOnly?: boolean;
  onChangeTitle: (title: string) => void;
  onChangeDate: (date: string | null) => void;
  onChangeDecoration: (decoration: PageDecoration) => void;
  onUploadCover: (file: File, aspectRatio: CoverAspectRatio) => Promise<void>;
  onUploadIcon: (
    file: File,
    ratio: '1:1' | '4:3' | '3:4' | '16:9'
  ) => Promise<void>;
  onOpenDecorate: () => void;
}

const COVER_RATIO_CLASS: Record<CoverAspectRatio, string> = {
  '3:1': 'aspect-[3/1] max-h-[300px]',
  '21:9': 'aspect-[21/9] max-h-[320px]',
  '16:9': 'aspect-video max-h-[360px]',
  '4:1': 'aspect-[4/1] max-h-[240px]',
  '4:3': 'aspect-[4/3] max-h-[380px]',
  '1:1': 'aspect-square max-h-[360px]',
};

interface CropRequest {
  target: 'cover' | 'icon';
  src: string;
  fileName: string;
  revokeOnClose: boolean;
}

export function PageHeader({
  page,
  readOnly = false,
  onChangeTitle,
  onChangeDate,
  onChangeDecoration,
  onUploadCover,
  onUploadIcon,
  onOpenDecorate,
}: PageHeaderProps) {
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [cropReq, setCropReq] = useState<CropRequest | null>(null);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const iconInputRef = useRef<HTMLInputElement>(null);
  const { layout } = useResponsive();

  const { decoration } = page;
  const hasCover = decoration.cover.type !== 'none';
  const coverRatio: CoverAspectRatio =
    decoration.cover.type !== 'none' && decoration.cover.aspectRatio
      ? decoration.cover.aspectRatio
      : '3:1';
  const iconIsImg = isImageIcon(decoration.icon);

  const contentPadding =
    layout.mode === 'phone'
      ? 'px-4'
      : layout.mode === 'tablet'
        ? 'px-8'
        : 'px-12';

  const openLocalFileCrop = (target: 'cover' | 'icon', file: File) => {
    const objectUrl = URL.createObjectURL(file);
    setCropReq({
      target,
      src: objectUrl,
      fileName: file.name,
      revokeOnClose: true,
    });
  };

  const closeCropModal = () => {
    if (cropReq?.revokeOnClose) {
      URL.revokeObjectURL(cropReq.src);
    }
    setCropReq(null);
  };

  const handleCoverFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (coverInputRef.current) coverInputRef.current.value = '';
    if (!file) return;
    openLocalFileCrop('cover', file);
  };

  const handleIconFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (iconInputRef.current) iconInputRef.current.value = '';
    if (!file) return;
    setShowIconPicker(false);
    openLocalFileCrop('icon', file);
  };

  const addTag = () => {
    const cleaned = tagInput.trim().toLowerCase();
    if (!cleaned || decoration.tags.includes(cleaned)) {
      setTagInput('');
      return;
    }
    onChangeDecoration({
      ...decoration,
      tags: [...decoration.tags, cleaned],
    });
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    onChangeDecoration({
      ...decoration,
      tags: decoration.tags.filter((t) => t !== tag),
    });
  };

  return (
    <div className="w-full">
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleCoverFileSelect}
      />
      <input
        ref={iconInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleIconFileSelect}
      />

      {/* Decorative Cover Banner (respects user-selected aspect ratio) */}
      {hasCover && (
        <div
          className={`group relative w-full overflow-hidden border-b border-line bg-surface ${COVER_RATIO_CLASS[coverRatio]}`}
        >
          {decoration.cover.type === 'gradient' && (
            <div
              className={`w-full h-full bg-gradient-to-r ${decoration.cover.value}`}
            />
          )}
          {decoration.cover.type === 'solid' && (
            <div className={`w-full h-full ${decoration.cover.value}`} />
          )}
          {decoration.cover.type === 'image' && (
            <img
              src={decoration.cover.value}
              alt="Page cover"
              className="w-full h-full object-cover"
            />
          )}

          {!readOnly && (
            <div className="absolute bottom-3 right-4 flex items-center gap-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150">
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-elevated text-ink border border-line hover:bg-surface-hover transition-colors duration-150"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Change cover</span>
              </button>
              {decoration.cover.type === 'image' && (
                <button
                  type="button"
                  onClick={() =>
                    setCropReq({
                      target: 'cover',
                      src:
                        decoration.cover.type === 'image'
                          ? decoration.cover.value
                          : '',
                      fileName: 'cover.webp',
                      revokeOnClose: false,
                    })
                  }
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-elevated text-ink border border-line hover:bg-surface-hover transition-colors duration-150"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>Crop / Ratio</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenDecorate}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-elevated text-ink border border-line hover:bg-surface-hover transition-colors duration-150"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Style</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Icon + Title + Metadata */}
      <div
        className={`mx-auto ${contentPadding} ${
          decoration.width === 'wide' ? 'max-w-[960px]' : 'max-w-[700px]'
        }`}
      >
        <div className={`relative ${hasCover ? '-mt-9' : 'pt-8 sm:pt-10'} mb-4`}>
          {readOnly ? (
            <div
              className={`inline-flex items-center justify-center p-1.5 rounded-lg ${
                hasCover ? 'bg-canvas border border-line' : ''
              }`}
            >
              <PageIcon
                icon={decoration.icon}
                ratio={decoration.iconRatio}
                size="lg"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowIconPicker((v) => !v)}
              aria-label="Change page icon"
              title="Change page icon"
              className={`inline-flex items-center justify-center p-1.5 rounded-lg transition-colors duration-150 hover:bg-surface-hover ${
                hasCover ? 'bg-canvas border border-line' : ''
              }`}
            >
              <PageIcon
                icon={decoration.icon}
                ratio={decoration.iconRatio}
                size="lg"
              />
            </button>
          )}

          {!readOnly && showIconPicker && (
            <div className="absolute left-0 mt-2 z-30 p-3 rounded-lg border border-line bg-elevated shadow-lg w-68 space-y-3 animate-scale-in">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-muted">
                  Page icon
                </span>
                <div className="flex items-center gap-1">
                  {iconIsImg && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowIconPicker(false);
                        setCropReq({
                          target: 'icon',
                          src: decoration.icon,
                          fileName: 'icon.webp',
                          revokeOnClose: false,
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-line bg-canvas text-[11px] font-medium text-ink hover:bg-surface-hover"
                    >
                      <Crop className="w-3 h-3" />
                      <span>Crop</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => iconInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-accent hover:bg-accent-hover text-accent-ink text-[11px] font-medium"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Upload file</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-8 gap-1">
                {ICON_PRESETS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onChangeDecoration({
                        ...decoration,
                        icon: emoji,
                        iconMediaId: undefined,
                        iconRatio: '1:1',
                      });
                      setShowIconPicker(false);
                    }}
                    className="text-lg p-1 rounded-md hover:bg-surface-hover transition-colors"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Page Title (semantic H1 in read mode, editable input in edit mode) */}
        {readOnly ? (
          <h1 className="font-display text-2xl sm:text-[2.25rem] font-semibold tracking-tight leading-tight mb-4 text-ink">
            {page.title || 'Untitled'}
          </h1>
        ) : (
          <input
            type="text"
            value={page.title}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder="Untitled"
            className="w-full bg-transparent outline-none focus-visible:outline-none font-display text-2xl sm:text-[2.25rem] font-semibold tracking-tight leading-tight mb-4 text-ink placeholder:text-ink-subtle"
          />
        )}

        {/* Quiet Metadata Bar */}
        <div className="flex flex-wrap items-center gap-2 pb-5 mb-5 border-b border-line text-xs">
          {readOnly ? (
            page.journalDate ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface text-ink-muted font-mono">
                <Calendar className="w-3.5 h-3.5 text-ink-subtle" />
                <span>{page.journalDate}</span>
              </span>
            ) : null
          ) : (
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface text-ink-muted hover:text-ink transition-colors">
              <Calendar className="w-3.5 h-3.5 text-ink-subtle" />
              <input
                type="date"
                value={page.journalDate ?? ''}
                onChange={(e) => onChangeDate(e.target.value || null)}
                aria-label="Journal date"
                className="bg-transparent outline-none cursor-pointer"
              />
            </label>
          )}

          {decoration.mood &&
            (readOnly ? (
              <span className="inline-flex items-center px-2.5 py-1 rounded-sm border border-line bg-surface text-ink">
                {MOOD_META[decoration.mood].label}
              </span>
            ) : (
              <button
                type="button"
                onClick={onOpenDecorate}
                className="inline-flex items-center px-2.5 py-1 rounded-sm border border-line bg-surface text-ink hover:bg-surface-hover transition-colors duration-150"
              >
                <span>{MOOD_META[decoration.mood].label}</span>
              </button>
            ))}

          {decoration.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface text-ink-muted"
            >
              <span>#{tag}</span>
              {!readOnly && (
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => removeTag(tag)}
                  className="text-ink-subtle hover:text-danger transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          ))}

          {!readOnly && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addTag();
              }}
              className="inline-flex items-center"
            >
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="+ tag"
                aria-label="Add tag"
                className="w-16 focus:w-28 transition-all bg-transparent px-2 py-1 rounded-md border border-dashed border-line text-ink-muted placeholder:text-ink-subtle outline-none focus:border-accent"
              />
              {tagInput.trim() && (
                <button
                  type="submit"
                  aria-label="Confirm add tag"
                  className="ml-1 p-1 rounded-md hover:bg-surface-hover text-ink-muted"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </form>
          )}
        </div>
      </div>

      {/* Interactive Crop & Ratio Modal for both Icon and Header Cover */}
      <ImageCropModal
        open={cropReq !== null}
        title={
          cropReq?.target === 'icon'
            ? 'Crop & set ratio for page icon'
            : 'Crop & set ratio for header cover'
        }
        imageSrc={cropReq?.src ?? null}
        fileName={cropReq?.fileName ?? 'image.webp'}
        ratioOptions={
          cropReq?.target === 'icon' ? ICON_RATIO_OPTIONS : COVER_RATIO_OPTIONS
        }
        initialRatio={
          cropReq?.target === 'icon'
            ? (decoration.iconRatio ?? '1:1')
            : coverRatio
        }
        outputMaxWidth={cropReq?.target === 'icon' ? 512 : 1600}
        onCancel={closeCropModal}
        onConfirm={async (croppedFile, ratioVal) => {
          if (cropReq?.target === 'icon') {
            await onUploadIcon(
              croppedFile,
              ratioVal as '1:1' | '4:3' | '3:4' | '16:9'
            );
          } else {
            await onUploadCover(croppedFile, ratioVal as CoverAspectRatio);
          }
          closeCropModal();
        }}
      />
    </div>
  );
}
