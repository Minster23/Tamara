import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  Send,
  Settings,
  Sparkles,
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
import { THEME_STYLES } from '../theme';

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
  const [expanded, setExpanded] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Scoped per page.id so each page keeps its own independent AI history & context
  const [historyByPage, setHistoryByPage] = useState<
    Record<string, AiMessage[]>
  >({});

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pageHistory = historyByPage[page.id] ?? [];
  const isDark = THEME_STYLES[page.decoration.theme].isDark;

  useEffect(() => {
    void getAiConfig()
      .then(setConfig)
      .catch(() => setError('Could not load AI config'));
  }, [aiRefreshTick]);

  // Reset transient error/prompt when switching pages
  useEffect(() => {
    setError(null);
    setPrompt('');
  }, [page.id]);

  // Focus & expand when user clicks "Ask AI" in the top bar
  useEffect(() => {
    if (focusTrigger === 0) return;
    setExpanded(true);
    containerRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
    window.setTimeout(() => inputRef.current?.focus(), 120);
  }, [focusTrigger]);

  const runAction = async (
    action: AiAction,
    label: string,
    customPrompt?: string
  ) => {
    const targetPageId = page.id;
    setExpanded(true);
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
      className={`my-6 rounded-2xl border transition-colors ${
        isDark
          ? 'bg-stone-900/75 border-stone-800 text-stone-100'
          : 'bg-amber-50/40 border-amber-200/80 text-stone-900'
      }`}
    >
      {/* Inline Header / Prompt Bar */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
          <span className="text-xs font-semibold">Page AI</span>
          <span
            className={`text-[11px] truncate ${
              isDark ? 'text-stone-400' : 'text-stone-500'
            }`}
          >
            · Context: “{page.title || 'Untitled'}”
          </span>
          {config?.configured && (
            <span className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 font-medium shrink-0">
              {PROVIDER_META[config.provider].label}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {pageHistory.length > 0 && (
            <button
              type="button"
              onClick={clearPageHistory}
              title="Clear this page's AI thread"
              className="p-1 rounded hover:bg-stone-500/15 text-stone-400 hover:text-rose-500"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            title="AI Provider Settings"
            className="p-1 rounded hover:bg-stone-500/15 text-stone-400"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="p-1 rounded hover:bg-stone-500/15 text-stone-400"
            title={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Prompt Input Always Ready Inside Page */}
      <div className="px-4 pb-3 space-y-2.5">
        {!config?.configured ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-amber-600" />
              <span>
                Connect any AI provider (BYOK) in Settings to use AI inside this
                page.
              </span>
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium"
            >
              <Settings className="w-3 h-3" />
              <span>Open Settings</span>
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
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={prompt}
                onFocus={() => setExpanded(true)}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={`Ask AI about "${page.title || 'this page'}"...`}
                className={`flex-1 px-3 py-2 rounded-xl border text-xs outline-none transition-colors ${
                  isDark
                    ? 'bg-stone-950 border-stone-800 text-stone-100 focus:border-amber-500'
                    : 'bg-white border-stone-200 text-stone-900 focus:border-amber-500'
                }`}
              />
              <button
                type="submit"
                disabled={loading || !prompt.trim()}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-medium"
              >
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Ask</span>
              </button>
            </form>

            {/* Quick Action Chips */}
            <div className="flex flex-wrap gap-1.5">
              {QUICK_ACTIONS.map((item) => (
                <button
                  key={item.action}
                  type="button"
                  disabled={loading}
                  onClick={() => void runAction(item.action, item.label)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors disabled:opacity-50 ${
                    isDark
                      ? 'border-stone-800 bg-stone-950/60 hover:bg-stone-800 text-stone-300'
                      : 'border-stone-200 bg-white hover:bg-stone-100 text-stone-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </>
        )}

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs">
            {error}
          </div>
        )}

        {/* Per-Page AI Responses */}
        {expanded && pageHistory.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-stone-500/15">
            {pageHistory.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 space-y-2.5 ${
                  isDark
                    ? 'bg-stone-950/80 border-stone-800'
                    : 'bg-white border-stone-200/90'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-amber-600 truncate">
                    {item.label}
                  </span>
                  <div className="flex items-center gap-2 shrink-0 text-stone-400">
                    <span className="font-mono text-[10px]">{item.model}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(item.id, item.response)}
                      className="inline-flex items-center gap-1 hover:text-stone-600"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                  {item.response}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-stone-500/15">
                  <button
                    type="button"
                    onClick={() => onInsertParagraphs(item.response)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-medium"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Insert as Blocks</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInsertCallout(item.response)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                      isDark
                        ? 'border-stone-700 hover:bg-stone-800'
                        : 'border-stone-300 hover:bg-stone-100'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Insert as Callout</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
