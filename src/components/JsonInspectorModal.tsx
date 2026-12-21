import { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import type { JournalPage } from '../../shared/types';

interface JsonInspectorModalProps {
  open: boolean;
  page: JournalPage;
  onClose: () => void;
}

export function JsonInspectorModal({
  open,
  page,
  onClose,
}: JsonInspectorModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const formatted = JSON.stringify(
    {
      id: page.id,
      title: page.title,
      journalDate: page.journalDate,
      isFavorite: page.isFavorite,
      decoration: page.decoration,
      content: page.content,
      media: page.media,
      updatedAt: page.updatedAt,
    },
    null,
    2
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([formatted], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (page.title || 'journal-page')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.href = url;
    a.download = `${slug || 'journal'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-2xl bg-stone-950 text-stone-100 border border-stone-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-800">
          <div>
            <h3 className="text-sm font-semibold">SQLite JSON Document</h3>
            <p className="text-xs text-stone-400">
              Stored in <code>pages.decoration_json</code> &amp;{' '}
              <code>pages.content_json</code>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-medium"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-medium text-white"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export .json</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-stone-800 text-stone-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <pre className="flex-1 overflow-auto p-5 text-xs font-mono leading-relaxed text-amber-100/90">
          {formatted}
        </pre>
      </div>
    </div>
  );
}
