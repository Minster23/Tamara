import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Image as ImageIcon,
  ImagePlus,
  KeyRound,
  Loader2,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  AI_PROVIDERS,
  PAGE_FONTS,
  PAGE_THEMES,
  PAGE_WIDTHS,
  PROVIDER_META,
  type AiConfig,
  type AiProvider,
  type MediaAsset,
  type MediaId,
  type UserPreferences,
} from '../../shared/types';
import {
  deleteMedia,
  getAiConfig,
  getPreferences,
  listMedia,
  testAiConnection,
  updateAiConfig,
  updatePreferences,
  uploadMedia,
} from '../api/client';
import { FONT_CLASSES, THEME_STYLES } from '../theme';
import { useResponsive, type LayoutPreference } from '../responsive';

type SettingsTab = 'ai' | 'preferences' | 'media';

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsTab;
  onClose: () => void;
  onPreferencesSaved?: (prefs: UserPreferences) => void;
  onAiConfigSaved?: (cfg: AiConfig) => void;
}

export function SettingsModal({
  open,
  initialTab = 'ai',
  onClose,
  onPreferencesSaved,
  onAiConfigSaved,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const { layout, detectedMode, override, setOverride } = useResponsive();

  // AI BYOK state
  const [provider, setProvider] = useState<AiProvider>('gemini');
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [modelInput, setModelInput] = useState('');
  const [baseUrlInput, setBaseUrlInput] = useState('');
  const [savingAi, setSavingAi] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const testAbortRef = useRef<AbortController | null>(null);

  // Preferences state
  const [prefs, setPrefs] = useState<UserPreferences>({
    defaultTheme: 'default',
    defaultFont: 'sans',
    defaultWidth: 'standard',
  });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsNotice, setPrefsNotice] = useState<string | null>(null);

  // Media state
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [copiedId, setCopiedId] = useState<MediaId | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      testAbortRef.current?.abort();
      return;
    }
    setTab(initialTab);
    setAiNotice(null);
    setAiError(null);
    setPrefsNotice(null);

    void getAiConfig().then((cfg) => {
      setAiConfig(cfg);
      setProvider(cfg.provider);
      setModelInput(cfg.model);
      setBaseUrlInput(cfg.baseUrl);
    });
    void getPreferences().then(setPrefs);
    void listMedia().then(setMedia);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, initialTab, onClose]);

  if (!open) return null;

  const handleSelectProvider = async (nextProvider: AiProvider) => {
    testAbortRef.current?.abort();
    setProvider(nextProvider);
    setApiKeyInput('');
    setAiNotice(null);
    setAiError(null);
    const cfg = await getAiConfig(nextProvider);
    setAiConfig(cfg);
    setModelInput(cfg.model);
    setBaseUrlInput(cfg.baseUrl);
  };

  const handleSaveAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAi(true);
    setAiNotice(null);
    setAiError(null);
    try {
      const updated = await updateAiConfig({
        provider,
        ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
        model: modelInput.trim() || PROVIDER_META[provider].defaultModel,
        baseUrl: baseUrlInput.trim() || PROVIDER_META[provider].defaultBaseUrl,
      });
      setAiConfig(updated);
      setApiKeyInput('');
      setAiNotice('Saved');
      onAiConfigSaved?.(updated);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSavingAi(false);
    }
  };

  const handleClearAiKey = async () => {
    setSavingAi(true);
    setAiNotice(null);
    setAiError(null);
    try {
      const updated = await updateAiConfig({ provider, apiKey: null });
      setAiConfig(updated);
      setAiNotice('API key removed.');
      onAiConfigSaved?.(updated);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to remove key');
    } finally {
      setSavingAi(false);
    }
  };

  const handleTestAi = async () => {
    testAbortRef.current?.abort();
    const controller = new AbortController();
    testAbortRef.current = controller;

    setTestingAi(true);
    setAiNotice(null);
    setAiError(null);
    try {
      const res = await testAiConnection(
        {
          provider,
          ...(apiKeyInput.trim() ? { apiKey: apiKeyInput.trim() } : {}),
          model: modelInput.trim() || PROVIDER_META[provider].defaultModel,
          baseUrl: baseUrlInput.trim() || PROVIDER_META[provider].defaultBaseUrl,
        },
        controller.signal
      );
      setAiNotice(`${res.message} (${res.latencyMs}ms)`);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setAiError('Connection test cancelled.');
      } else {
        setAiError(
          err instanceof Error ? err.message : 'Connection test failed'
        );
      }
    } finally {
      testAbortRef.current = null;
      setTestingAi(false);
    }
  };

  const handleCancelTest = () => {
    testAbortRef.current?.abort();
  };

  const handleSavePrefs = async (next: UserPreferences) => {
    setPrefs(next);
    setSavingPrefs(true);
    setPrefsNotice(null);
    try {
      const saved = await updatePreferences(next);
      setPrefs(saved);
      setPrefsNotice('Saved');
      onPreferencesSaved?.(saved);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleUploadMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    try {
      await uploadMedia(file);
      const refreshed = await listMedia();
      setMedia(refreshed);
    } finally {
      setUploadingMedia(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleDeleteMedia = async (id: MediaId) => {
    await deleteMedia(id);
    setMedia((prev) => prev.filter((m) => m.id !== id));
  };

  const meta = PROVIDER_META[provider];
  const isPhone = layout.mode === 'phone';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tamara Settings"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 ${
        isPhone ? 'p-0' : 'p-4'
      } animate-fade-in`}
      onClick={onClose}
    >
      <div
        className={`w-full bg-elevated text-ink border-line-strong shadow-lg overflow-hidden flex animate-scale-in ${
          isPhone
            ? 'h-full rounded-none border-0 flex-col'
            : layout.mode === 'tablet'
              ? 'max-w-2xl h-[82vh] max-h-[660px] rounded-xl border flex-row'
              : 'max-w-3xl h-[82vh] max-h-[660px] rounded-xl border flex-row'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Settings Nav */}
        <aside className="sm:w-52 shrink-0 bg-sidebar border-b sm:border-b-0 sm:border-r border-line p-3.5 flex sm:flex-col justify-between gap-2">
          <div className="flex sm:flex-col gap-1 overflow-x-auto">
            <div className="hidden sm:block px-2.5 pb-2 text-xs font-semibold text-ink-subtle">
              Settings
            </div>
            <button
              type="button"
              onClick={() => setTab('ai')}
              className={`flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                tab === 'ai'
                  ? 'bg-accent-soft text-accent'
                  : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
              }`}
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>AI Providers</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('preferences')}
              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                tab === 'preferences'
                  ? 'bg-accent-soft text-accent'
                  : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
              }`}
            >
              <Sliders className="w-4 h-4 shrink-0" />
              <span>Preferences</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('media')}
              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                tab === 'media'
                  ? 'bg-accent-soft text-accent'
                  : 'text-ink-muted hover:bg-surface-hover hover:text-ink'
              }`}
            >
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span>Media library</span>
            </button>
          </div>

          <div className="hidden sm:block px-2.5 text-[11px] text-ink-subtle">
            Tamara
          </div>
        </aside>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="px-6 py-4 border-b border-line flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">
              {tab === 'ai' && 'AI providers (BYOK)'}
              {tab === 'preferences' && 'Page & editor preferences'}
              {tab === 'media' && 'Media library'}
            </h2>
            <button
              type="button"
              aria-label="Close settings"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-surface-hover text-ink-muted hover:text-ink transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {/* TAB 1: BYOK AI */}
            {tab === 'ai' && (
              <form onSubmit={handleSaveAi} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-ink-muted">
                    Provider
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {AI_PROVIDERS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => void handleSelectProvider(p)}
                        className={`px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors ${
                          provider === p
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-line bg-canvas text-ink-muted hover:text-ink hover:bg-surface-hover'
                        }`}
                      >
                        {PROVIDER_META[p].label}
                      </button>
                    ))}
                  </div>
                </div>

                {aiConfig?.configured && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-accent-soft text-accent text-xs font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      Configured: {meta.label}{' '}
                      {aiConfig.maskedKey ? `(${aiConfig.maskedKey})` : '(local)'}
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink-muted flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>
                      {meta.label} API key{' '}
                      {provider === 'custom' && (
                        <span className="font-normal text-ink-subtle">
                          (optional for local servers)
                        </span>
                      )}
                    </span>
                  </label>
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={
                      aiConfig?.maskedKey
                        ? 'Enter a new key to replace saved key...'
                        : meta.placeholderKey
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-canvas text-sm text-ink placeholder:text-ink-subtle outline-none focus:border-accent"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink-muted">
                    Model ID
                  </label>
                  <input
                    type="text"
                    value={modelInput}
                    onChange={(e) => setModelInput(e.target.value)}
                    placeholder={meta.defaultModel}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-canvas text-sm font-mono text-ink placeholder:text-ink-subtle outline-none focus:border-accent"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {meta.models.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setModelInput(m)}
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-mono transition-colors ${
                          modelInput === m
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-line text-ink-muted hover:bg-surface-hover'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink-muted">
                    API base URL
                  </label>
                  <input
                    type="url"
                    value={baseUrlInput}
                    onChange={(e) => setBaseUrlInput(e.target.value)}
                    placeholder={meta.defaultBaseUrl}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-canvas text-xs font-mono text-ink placeholder:text-ink-subtle outline-none focus:border-accent"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={savingAi}
                    className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-45 text-accent-ink text-xs font-medium transition-colors"
                  >
                    {savingAi ? 'Saving...' : 'Save provider'}
                  </button>

                  {(aiConfig?.configured ||
                    apiKeyInput.trim().length > 0 ||
                    provider === 'custom') && (
                    <>
                      <button
                        type="button"
                        disabled={testingAi}
                        onClick={() => void handleTestAi()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-line bg-canvas hover:bg-surface-hover disabled:opacity-45 text-ink text-xs font-medium transition-colors"
                      >
                        {testingAi && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        <span>
                          {testingAi ? 'Testing...' : 'Test connection'}
                        </span>
                      </button>
                      {testingAi && (
                        <button
                          type="button"
                          onClick={handleCancelTest}
                          className="px-3 py-2 rounded-lg border border-line text-ink-muted hover:bg-surface-hover text-xs font-medium"
                        >
                          Cancel
                        </button>
                      )}
                      {aiConfig?.maskedKey && (
                        <button
                          type="button"
                          disabled={savingAi}
                          onClick={() => void handleClearAiKey()}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-danger hover:bg-danger-soft text-xs font-medium ml-auto transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove key</span>
                        </button>
                      )}
                    </>
                  )}
                </div>

                {aiNotice && (
                  <div className="p-3 rounded-lg bg-accent-soft text-accent text-xs font-medium">
                    {aiNotice}
                  </div>
                )}
                {aiError && (
                  <div className="p-3 rounded-lg bg-danger-soft text-danger text-xs">
                    {aiError}
                  </div>
                )}
              </form>
            )}

            {/* TAB 2: PREFERENCES */}
            {tab === 'preferences' && (
              <div className="space-y-6">
                <p className="text-xs text-ink-muted">
                  Defaults applied whenever you create a new page or sub-page.
                </p>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                    <span>Responsive layout</span>
                    <span className="font-mono text-[11px] text-ink-subtle">
                      Active: {layout.mode} ({layout.width}px)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { key: 'auto', label: `Auto (${detectedMode})` },
                        { key: 'phone', label: 'Phone' },
                        { key: 'tablet', label: 'Tablet' },
                        { key: 'desktop', label: 'Desktop' },
                      ] as Array<{ key: LayoutPreference; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setOverride(opt.key)}
                        className={`py-2 px-2.5 rounded-md border text-xs font-medium transition-colors ${
                          override === opt.key
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-line bg-canvas text-ink-muted hover:text-ink hover:bg-surface-hover'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                    <span>Workspace theme (applied to all pages)</span>
                    <span className="text-ink-subtle">15 themes</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PAGE_THEMES.map((themeKey) => {
                      const t = THEME_STYLES[themeKey];
                      const active = prefs.defaultTheme === themeKey;
                      return (
                        <button
                          key={themeKey}
                          type="button"
                          onClick={() =>
                            void handleSavePrefs({
                              ...prefs,
                              defaultTheme: themeKey,
                            })
                          }
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-md border text-xs font-medium transition-colors ${
                            active
                              ? 'border-accent bg-accent-soft text-accent'
                              : 'border-line bg-canvas text-ink-muted hover:text-ink hover:bg-surface-hover'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-sm border shrink-0 flex items-center justify-center ${t.swatch}`}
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
                  <div className="text-xs font-medium text-ink-muted">
                    Default font
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {PAGE_FONTS.map((font) => (
                      <button
                        key={font}
                        type="button"
                        onClick={() =>
                          void handleSavePrefs({ ...prefs, defaultFont: font })
                        }
                        className={`py-2.5 px-3 rounded-lg border text-xs transition-colors ${
                          FONT_CLASSES[font].className
                        } ${
                          prefs.defaultFont === font
                            ? 'border-accent bg-accent-soft text-accent font-semibold'
                            : 'border-line bg-canvas text-ink-muted hover:text-ink'
                        }`}
                      >
                        {FONT_CLASSES[font].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-ink-muted">
                    Default page width
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {PAGE_WIDTHS.map((width) => (
                      <button
                        key={width}
                        type="button"
                        onClick={() =>
                          void handleSavePrefs({ ...prefs, defaultWidth: width })
                        }
                        className={`py-2 px-3 rounded-lg border text-xs capitalize transition-colors ${
                          prefs.defaultWidth === width
                            ? 'border-accent bg-accent-soft text-accent font-medium'
                            : 'border-line bg-canvas text-ink-muted hover:text-ink'
                        }`}
                      >
                        {width} width
                      </button>
                    ))}
                  </div>
                </div>

                {(savingPrefs || prefsNotice) && (
                  <div className="text-xs text-accent font-medium">
                    {savingPrefs ? 'Saving...' : prefsNotice}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: MEDIA LIBRARY */}
            {tab === 'media' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-ink-muted">
                    Stored under <code>/media/&lt;id&gt;/</code>
                  </p>
                  <div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*,audio/*,video/*,application/pdf"
                      className="hidden"
                      onChange={handleUploadMedia}
                    />
                    <button
                      type="button"
                      disabled={uploadingMedia}
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-accent-ink text-xs font-medium transition-colors"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{uploadingMedia ? 'Uploading...' : 'Upload'}</span>
                    </button>
                  </div>
                </div>

                {media.length === 0 ? (
                  <p className="text-xs text-ink-subtle py-10 text-center">
                    No media uploaded yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {media.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-line overflow-hidden bg-canvas"
                      >
                        <div className="h-28 bg-surface overflow-hidden">
                          {item.mimeType.startsWith('image/') ? (
                            <img
                              src={item.storagePath}
                              alt={item.filename}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-mono text-ink-subtle">
                              {item.mimeType}
                            </div>
                          )}
                        </div>
                        <div className="p-2.5 space-y-1">
                          <div className="text-xs font-medium text-ink truncate">
                            {item.filename}
                          </div>
                          <div className="text-[10px] font-mono text-ink-subtle truncate">
                            {item.storagePath}
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-ink-subtle">
                              {(item.sizeBytes / 1024).toFixed(1)} KB
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label="Copy media path"
                                onClick={async () => {
                                  await navigator.clipboard.writeText(
                                    item.storagePath
                                  );
                                  setCopiedId(item.id);
                                  setTimeout(() => setCopiedId(null), 1500);
                                }}
                                className="p-1 rounded hover:bg-surface-hover text-ink-subtle hover:text-ink"
                                title="Copy path"
                              >
                                {copiedId === item.id ? (
                                  <Check className="w-3.5 h-3.5 text-accent" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                aria-label="Delete media"
                                onClick={() => void handleDeleteMedia(item.id)}
                                className="p-1 rounded hover:bg-danger-soft text-ink-subtle hover:text-danger"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
