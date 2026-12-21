import { useRef, useState } from 'react';
import { Calendar, ImagePlus, Palette, Plus, X } from 'lucide-react';
import type { JournalPage, PageDecoration } from '../../shared/types';
import { ICON_PRESETS, MOOD_META } from '../theme';

interface PageHeaderProps {
  page: JournalPage;
  onChangeTitle: (title: string) => void;
  onChangeDate: (date: string | null) => void;
  onChangeDecoration: (decoration: PageDecoration) => void;
  onUploadCover: (file: File) => Promise<void>;
  onOpenDecorate: () => void;
}

export function PageHeader({
  page,
  onChangeTitle,
  onChangeDate,
  onChangeDecoration,
  onUploadCover,
  onOpenDecorate,
}: PageHeaderProps) {
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const { decoration } = page;
  const hasCover = decoration.cover.type !== 'none';

  const handleCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      await onUploadCover(file);
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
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
        onChange={handleCoverFile}
      />

      {/* Decorative Cover Banner */}
      {hasCover && (
        <div className="group relative w-full h-44 sm:h-52 overflow-hidden border-b border-line">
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

          <div className="absolute bottom-3 right-4 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              disabled={uploadingCover}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-elevated/90 text-ink border border-line hover:bg-elevated backdrop-blur-xs transition-colors"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{uploadingCover ? 'Uploading...' : 'Change cover'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenDecorate}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-elevated/90 text-ink border border-line hover:bg-elevated backdrop-blur-xs transition-colors"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Style</span>
            </button>
          </div>
        </div>
      )}

      {/* Icon + Title + Metadata */}
      <div
        className={`mx-auto px-6 sm:px-12 ${
          decoration.width === 'wide' ? 'max-w-[960px]' : 'max-w-[700px]'
        }`}
      >
        <div className={`relative ${hasCover ? '-mt-9' : 'pt-10'} mb-4`}>
          <button
            type="button"
            onClick={() => setShowIconPicker((v) => !v)}
            aria-label="Change page icon"
            title="Change page icon"
            className={`text-4xl sm:text-5xl leading-none p-2 rounded-2xl transition-transform hover:scale-105 ${
              hasCover ? 'bg-canvas border border-line' : ''
            }`}
          >
            {decoration.icon}
          </button>

          {showIconPicker && (
            <div className="absolute left-0 mt-2 z-30 p-3 rounded-xl border border-line bg-elevated shadow-lg w-64 animate-scale-in">
              <div className="text-xs font-medium text-ink-muted mb-2">
                Page icon
              </div>
              <div className="grid grid-cols-8 gap-1">
                {ICON_PRESETS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onChangeDecoration({ ...decoration, icon: emoji });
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

        {/* Editable Page Title */}
        <input
          type="text"
          value={page.title}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="Untitled"
          className="w-full bg-transparent outline-none focus-visible:outline-none text-3xl sm:text-[2.25rem] font-bold tracking-tight leading-tight mb-4 text-ink placeholder:text-ink-subtle"
        />

        {/* Quiet Metadata Bar */}
        <div className="flex flex-wrap items-center gap-2 pb-5 mb-5 border-b border-line text-xs">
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

          {decoration.mood && (
            <button
              type="button"
              onClick={onOpenDecorate}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface text-ink hover:bg-surface-hover transition-colors"
            >
              <span>{MOOD_META[decoration.mood].emoji}</span>
              <span>{MOOD_META[decoration.mood].label}</span>
            </button>
          )}

          {decoration.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-surface text-ink-muted"
            >
              <span>#{tag}</span>
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                onClick={() => removeTag(tag)}
                className="text-ink-subtle hover:text-danger transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}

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
        </div>
      </div>
    </div>
  );
}
