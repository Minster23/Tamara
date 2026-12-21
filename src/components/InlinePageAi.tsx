import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  KeyRound,
  Loader2,
  MessageSquareText,
  Plus,
  Send,
  Settings,
  StickyNote,
  Trash2,
} from 'lucide-react';
import {
  extractPlainText,
  PROVIDER_META,
  type AiAction,
  type AiConfig,
  type JournalPage,
} from '../../shared/types';
import { generateAi, getAiConfig } from '../api/client';

interface AiMessage {
  id: string;
  label: string;
  response: string;
  model: string;
}

interface InlinePageAiProps {
  page: JournalPage;
  aiRefreshTick: number;
  focusTrigger: number;
  onOpenSettings: () => void;
  onInsertParagraphs: (text: string) => void;
  onInsertCallout: (text: string) => void;
}

const QUICK_ACTIONS: ReadonlyArray<{
  action: Exclude<AiAction, 'custom'>;
  label: string;
}> = [
  { action: 'continue', label: 'Continue writing' },
  { action: 'reflect', label: 'Reflection prompts' },
  { action: 'summarize', label: 'Summarize' },
  { action: 'polish', label: 'Polish' },
];

export function InlinePageAi({
  page,
  aiRefreshTick,
  focusTrigger,
  onOpenSettings,
  onInsertParagraphs,
  onInsertCallout,
}: InlinePageAiProps) {
  const [config, setConfig] = useState<AiConfig | null>(null);
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Isolated per page.id so each page preserves its own AI context & history
  const [historyByPage, setHistoryByPage] = useState<
    Record<string, AiMessage[]>
  >({});

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pageHistory = historyByPage[page.id] ?? [];

  useEffect(() => {
    void getAiConfig()
      .then(setConfig)
      .catch(() => setError('Could not load AI configuration'));
  }, [aiRefreshTick]);

  useEffect(() => {
    setError(null);
    setPrompt('');
  }, [page.id]);

  useEffect(() => {
    if (focusTrigger === 0) return;
    setOpen(true);
    containerRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
    window.setTimeout(() => inputRef.current?.focus(), 100);
  }, [focusTrigger]);

  const runAction = async (
    action: AiAction,
    label: string,
    customPrompt?: string
  ) => {
    const targetPageId = page.id;
    setOpen(true);
    setLoading(true);
    setError(null);
    try {
      const res = await generateAi({
        action,
        prompt: customPrompt,
        pageTitle: page.title,
        pageText: extractPlainText(page.content),
      });
      const entry: AiMessage = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label,
        response: res.text,
        model: res.model,
      };
      setHistoryByPage((prev) => ({
        ...prev,
        [targetPageId]: [...(prev[targetPageId] ?? []), entry],
      }));
      if (action === 'custom') setPrompt('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI request failed');
    } finally {
      setLoading(false);
    }
  };

  const clearPageHistory = () => {
    setHistoryByPage((prev) => {
      const next = { ...prev };
      delete next[page.id];
      return next;
    });
    setError(null);
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <section
      ref={containerRef}
      className="mb-6 rounded-lg border border-line bg-surface/60 transition-colors duration-150"
    >
      {/* Quiet compact trigger bar */}
      <div className="px-3.5 py-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            if (!open) window.setTimeout(() => inputRef.current?.focus(), 80);
          }}
          className="flex items-center gap-2 min-w-0 flex-1 text-left"
        >
          <MessageSquareText className="w-3.5 h-3.5 text-accent shrink-0" />
          <span className="text-xs font-medium text-ink">Page AI</span>
          <span className="text-xs text-ink-subtle truncate">
            {page.title || 'Untitled'}
          </span>
          {pageHistory.length > 0 && (
            <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-accent-soft text-accent font-medium shrink-0">
              {pageHistory.length}
            </span>
          )}
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {config?.configured && (
            <span className="hidden sm:inline-block text-[11px] text-ink-subtle mr-1">
              {PROVIDER_META[config.provider].label}
            </span>
          )}
          {pageHistory.length > 0 && (
            <button
              type="button"
              onClick={clearPageHistory}
              aria-label="Clear page AI history"
              title="Clear history"
              className="p-1 rounded-md hover:bg-surface-hover text-ink-subtle hover:text-danger transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="AI provider settings"
            title="AI settings"
            className="p-1 rounded-md hover:bg-surface-hover text-ink-subtle hover:text-ink transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Collapse Page AI' : 'Expand Page AI'}
            className="p-1 rounded-md hover:bg-surface-hover text-ink-subtle hover:text-ink transition-colors"
          >
            {open ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable inline workspace */}
      {open && (
        <div className="px-3.5 pb-3.5 pt-1 border-t border-line space-y-3 animate-fade-in">
          {!config?.configured ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-accent" />
                <span>Add any AI provider key (BYOK) in Settings to begin.</span>
              </span>
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium transition-colors"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Open settings</span>
              </button>
            </div>
          ) : (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!prompt.trim() || loading) return;
                  void runAction('custom', prompt.trim(), prompt.trim());
                }}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={`Ask about "${page.title || 'this page'}"...`}
                  className="flex-1 px-3 py-2 rounded-lg border border-line bg-canvas text-xs text-ink placeholder:text-ink-subtle outline-none focus:border-accent transition-colors"
                />
                <button
                  type="submit"
                  disabled={loading || !prompt.trim()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-45 text-accent-ink text-xs font-medium transition-colors"
                >
                  {loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Ask</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_ACTIONS.map((item) => (
                  <button
                    key={item.action}
                    type="button"
                    disabled={loading}
                    onClick={() => void runAction(item.action, item.label)}
                    className="px-2.5 py-1 rounded-md border border-line bg-canvas hover:bg-surface-hover text-xs text-ink-muted hover:text-ink disabled:opacity-45 transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {error && (
            <div className="p-2.5 rounded-lg bg-danger-soft text-danger text-xs">
              {error}
            </div>
          )}

          {pageHistory.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-line">
              {pageHistory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-line bg-canvas p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-accent truncate">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-2 shrink-0 text-ink-subtle">
                      <span className="font-mono text-[11px]">{item.model}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(item.id, item.response)}
                        className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                      >
                        {copiedId === item.id ? (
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
                    </div>
                  </div>

                  <div className="text-sm leading-relaxed text-ink whitespace-pre-wrap">
                    {item.response}
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-line">
                    <button
                      type="button"
                      onClick={() => onInsertParagraphs(item.response)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Insert as blocks</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInsertCallout(item.response)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-line hover:bg-surface-hover text-ink text-xs font-medium transition-colors"
                    >
                      <StickyNote className="w-3.5 h-3.5 text-accent" />
                      <span>Insert as callout</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
