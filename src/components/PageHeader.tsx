import { useRef, useState } from 'react';
import { Calendar, ImagePlus, Palette, Plus, X } from 'lucide-react';
import type { JournalPage, PageDecoration } from '../../shared/types';
import { ICON_PRESETS, MOOD_META, THEME_STYLES } from '../theme';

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
  const theme = THEME_STYLES[decoration.theme];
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
        <div className="group relative w-full h-48 sm:h-56 overflow-hidden">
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

          {/* Cover action buttons */}
          <div className="absolute bottom-3 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              disabled={uploadingCover}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-black/60 hover:bg-black/75 text-white backdrop-blur-sm"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{uploadingCover ? 'Uploading...' : 'Upload cover'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenDecorate}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-black/60 hover:bg-black/75 text-white backdrop-blur-sm"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Customize</span>
            </button>
          </div>
        </div>
      )}

      {/* Icon + Title + Journal Metadata */}
      <div
        className={`mx-auto px-6 sm:px-12 ${
          decoration.width === 'wide' ? 'max-w-5xl' : 'max-w-3xl'
        }`}
      >
        <div className={`relative ${hasCover ? '-mt-10' : 'pt-10'} mb-4`}>
          <button
            type="button"
            onClick={() => setShowIconPicker((v) => !v)}
            title="Change page icon"
            className={`text-5xl leading-none p-2 rounded-2xl transition-transform hover:scale-105 ${
              hasCover
                ? theme.isDark
                  ? 'bg-stone-950/80 backdrop-blur-sm shadow-sm'
                  : 'bg-white/80 backdrop-blur-sm shadow-sm'
                : ''
            }`}
          >
            {decoration.icon}
          </button>

          {showIconPicker && (
            <div
              className={`absolute left-0 mt-2 z-30 p-3 rounded-xl border shadow-xl w-64 ${
                theme.isDark
                  ? 'bg-stone-900 border-stone-700'
                  : 'bg-white border-stone-200'
              }`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
                Pick an icon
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
                    className="text-xl p-1 rounded hover:bg-stone-500/15 transition-colors"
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
          placeholder="Untitled Journal Entry"
          className={`w-full bg-transparent outline-none text-3xl sm:text-4xl font-bold tracking-tight mb-4 ${theme.text} placeholder:text-stone-400`}
        />

        {/* Metadata bar: Date, Mood, Tags */}
        <div className="flex flex-wrap items-center gap-2 pb-5 mb-6 border-b border-stone-500/15 text-xs">
          {/* Journal Date */}
          <label
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${theme.border} ${theme.surfaceBg} ${theme.mutedText}`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <input
              type="date"
              value={page.journalDate ?? ''}
              onChange={(e) => onChangeDate(e.target.value || null)}
              className="bg-transparent outline-none cursor-pointer"
            />
          </label>

          {/* Mood Badge */}
          {decoration.mood && (
            <button
              type="button"
              onClick={onOpenDecorate}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${theme.border} ${theme.surfaceBg} ${theme.text}`}
            >
              <span>{MOOD_META[decoration.mood].emoji}</span>
              <span>{MOOD_META[decoration.mood].label}</span>
            </button>
          )}

          {/* Tags */}
          {decoration.tags.map((tag) => (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
                theme.isDark
                  ? 'bg-stone-800 text-stone-300'
                  : 'bg-stone-200/70 text-stone-700'
              }`}
            >
              <span>#{tag}</span>
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="hover:text-rose-500"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}

          {/* Quick Add Tag */}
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
              className={`w-20 focus:w-28 transition-all bg-transparent px-2 py-1 rounded-full border border-dashed outline-none ${theme.border} ${theme.mutedText}`}
            />
            {tagInput.trim() && (
              <button
                type="submit"
                className="ml-1 p-1 rounded-full hover:bg-stone-500/15"
              >
                <Plus className="w-3 h-3" />
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
