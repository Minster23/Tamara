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
  Sparkles,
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
  }, [open, initialTab]);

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
      setAiError(err instanceof Error ? err.message : 'Failed to save AI settings');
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl h-[82vh] max-h-[680px] rounded-2xl bg-white text-stone-900 border border-stone-200 shadow-2xl overflow-hidden flex"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Settings Nav */}
        <aside className="w-52 shrink-0 bg-stone-50 border-r border-stone-200 p-4 flex flex-col justify-between">
          <div className="space-y-1">
            <div className="px-2.5 pb-2 text-xs font-bold uppercase tracking-wider text-stone-400">
              Tamara Settings
            </div>
            <button
              type="button"
              onClick={() => setTab('ai')}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                tab === 'ai'
                  ? 'bg-stone-200/90 text-stone-900'
                  : 'text-stone-600 hover:bg-stone-200/50'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>AI Providers (BYOK)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('preferences')}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                tab === 'preferences'
                  ? 'bg-stone-200/90 text-stone-900'
                  : 'text-stone-600 hover:bg-stone-200/50'
              }`}
            >
              <Sliders className="w-4 h-4 text-stone-500" />
              <span>Preferences</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('media')}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                tab === 'media'
                  ? 'bg-stone-200/90 text-stone-900'
                  : 'text-stone-600 hover:bg-stone-200/50'
              }`}
            >
              <ImageIcon className="w-4 h-4 text-stone-500" />
              <span>Media Library</span>
            </button>
          </div>

          <div className="px-2.5 text-[11px] text-stone-400 space-y-0.5">
            <div className="font-medium text-stone-500">Tamara</div>
            <div>Local JSON + /media/id/</div>
          </div>
        </aside>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              {tab === 'ai' && 'AI Providers (Bring Your Own Key)'}
              {tab === 'preferences' && 'Page & Editor Preferences'}
              {tab === 'media' && 'Media Library (/media/<id>/)'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {/* TAB 1: BYOK AI */}
            {tab === 'ai' && (
              <form onSubmit={handleSaveAi} className="space-y-5">
                {/* Provider selector pills */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-stone-700">
                    Select AI Provider
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {AI_PROVIDERS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => void handleSelectProvider(p)}
                        className={`px-3 py-2 rounded-xl border text-left text-xs font-medium transition-all ${
                          provider === p
                            ? 'border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-amber-500'
                            : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                        }`}
                      >
                        {PROVIDER_META[p].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Status badge */}
                {aiConfig?.configured && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 text-xs font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      Active: {meta.label}{' '}
                      {aiConfig.maskedKey ? `(${aiConfig.maskedKey})` : '(local)'}
                    </span>
                  </div>
                )}

                {/* API Key */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>
                      {meta.label} API Key{' '}
                      {provider === 'custom' && (
                        <span className="font-normal text-stone-400">
                          (optional for local servers like Ollama)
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm outline-none focus:border-amber-500"
                  />
                </div>

                {/* Model */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-700">
                    Model ID
                  </label>
                  <input
                    type="text"
                    value={modelInput}
                    onChange={(e) => setModelInput(e.target.value)}
                    placeholder={meta.defaultModel}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm font-mono outline-none focus:border-amber-500"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {meta.models.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setModelInput(m)}
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-mono ${
                          modelInput === m
                            ? 'border-amber-500 bg-amber-50 text-amber-800'
                            : 'border-stone-200 text-stone-500 hover:bg-stone-100'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Base URL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-stone-700">
                    API Base URL
                  </label>
                  <input
                    type="url"
                    value={baseUrlInput}
                    onChange={(e) => setBaseUrlInput(e.target.value)}
                    placeholder={meta.defaultBaseUrl}
                    className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs font-mono outline-none focus:border-amber-500"
                  />
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={savingAi}
                    className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white text-xs font-medium"
                  >
                    {savingAi ? 'Saving...' : 'Save & Activate Provider'}
                  </button>
                  {(aiConfig?.configured ||
                    apiKeyInput.trim().length > 0 ||
                    provider === 'custom') && (
                    <>
                      <button
                        type="button"
                        disabled={testingAi}
                        onClick={() => void handleTestAi()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-medium"
                      >
                        {testingAi && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        )}
                        <span>
                          {testingAi ? 'Testing...' : 'Test Connection'}
                        </span>
                      </button>
                      {testingAi && (
                        <button
                          type="button"
                          onClick={handleCancelTest}
                          className="px-3 py-2 rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-100 text-xs font-medium"
                        >
                          Cancel
                        </button>
                      )}
                      {aiConfig?.maskedKey && (
                        <button
                          type="button"
                          disabled={savingAi}
                          onClick={() => void handleClearAiKey()}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium ml-auto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove Key</span>
                        </button>
                      )}
                    </>
                  )}
                </div>

                {aiNotice && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-xs">
                    {aiNotice}
                  </div>
                )}
                {aiError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs">
                    {aiError}
                  </div>
                )}
              </form>
            )}

            {/* TAB 2: PREFERENCES */}
            {tab === 'preferences' && (
              <div className="space-y-6">
                <p className="text-xs text-stone-500">
                  Defaults applied whenever you create a new page or sub-page in
                  Tamara.
                </p>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-stone-700">
                    Default Paper Theme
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
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-xs font-medium ${
                            active
                              ? 'border-amber-500 ring-1 ring-amber-500 bg-amber-50/40'
                              : 'border-stone-200 hover:bg-stone-50'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded-full border ${t.swatch}`}
                          />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-stone-700">
                    Default Font
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {PAGE_FONTS.map((font) => (
                      <button
                        key={font}
                        type="button"
                        onClick={() =>
                          void handleSavePrefs({ ...prefs, defaultFont: font })
                        }
                        className={`py-2.5 px-3 rounded-xl border text-xs ${
                          FONT_CLASSES[font].className
                        } ${
                          prefs.defaultFont === font
                            ? 'border-amber-500 ring-1 ring-amber-500 font-semibold bg-amber-50/40'
                            : 'border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        {FONT_CLASSES[font].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-stone-700">
                    Default Page Width
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {PAGE_WIDTHS.map((width) => (
                      <button
                        key={width}
                        type="button"
                        onClick={() =>
                          void handleSavePrefs({ ...prefs, defaultWidth: width })
                        }
                        className={`py-2 px-3 rounded-xl border text-xs capitalize ${
                          prefs.defaultWidth === width
                            ? 'border-amber-500 ring-1 ring-amber-500 font-semibold bg-amber-50/40'
                            : 'border-stone-200 hover:bg-stone-50'
                        }`}
                      >
                        {width} width
                      </button>
                    ))}
                  </div>
                </div>

                {(savingPrefs || prefsNotice) && (
                  <div className="text-xs text-emerald-600 font-medium">
                    {savingPrefs ? 'Saving...' : prefsNotice}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: MEDIA LIBRARY */}
            {tab === 'media' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-stone-500">
                    All media saved under <code>/media/&lt;id&gt;/</code>.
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>{uploadingMedia ? 'Uploading...' : 'Upload'}</span>
                    </button>
                  </div>
                </div>

                {media.length === 0 ? (
                  <p className="text-xs text-stone-400 py-8 text-center">
                    No media uploaded yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {media.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-stone-200 overflow-hidden bg-stone-50"
                      >
                        <div className="h-28 bg-stone-100 overflow-hidden">
                          {item.mimeType.startsWith('image/') ? (
                            <img
                              src={item.storagePath}
                              alt={item.filename}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[11px] font-mono text-stone-400">
                              {item.mimeType}
                            </div>
                          )}
                        </div>
                        <div className="p-2.5 space-y-1">
                          <div className="text-xs font-medium truncate">
                            {item.filename}
                          </div>
                          <div className="text-[10px] font-mono text-stone-400 truncate">
                            {item.storagePath}
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-stone-400">
                              {(item.sizeBytes / 1024).toFixed(1)} KB
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  await navigator.clipboard.writeText(
                                    item.storagePath
                                  );
                                  setCopiedId(item.id);
                                  setTimeout(() => setCopiedId(null), 1500);
                                }}
                                className="p-1 rounded hover:bg-stone-200 text-stone-500"
                                title="Copy path"
                              >
                                {copiedId === item.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteMedia(item.id)}
                                className="p-1 rounded hover:bg-rose-100 text-stone-400 hover:text-rose-600"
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
