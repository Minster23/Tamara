import { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const formatted = JSON.stringify(
    {
      id: page.id,
      title: page.title,
      parentId: page.parentId,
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
    const slug = (page.title || 'page')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.href = url;
    a.download = `${slug || 'tamara-page'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Page JSON Inspector"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-2xl bg-elevated text-ink border border-line shadow-2xl overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-line">
          <div>
            <h3 className="text-sm font-semibold text-ink">Page JSON</h3>
            <p className="text-xs text-ink-muted">
              Structured document format for this page
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-line hover:bg-surface-hover text-xs font-medium text-ink transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-accent" />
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-accent-ink transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export .json</span>
            </button>
            <button
              type="button"
              aria-label="Close JSON inspector"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-surface-hover text-ink-muted hover:text-ink transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <pre className="flex-1 overflow-auto p-5 text-xs font-mono leading-relaxed bg-surface/50 text-ink">
          {formatted}
        </pre>
      </div>
    </div>
  );
}
