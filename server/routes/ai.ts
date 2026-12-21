import { Router, type Request, type Response } from 'express';
import { deleteSetting, getSetting, setSetting } from '../db.js';
import {
  AI_ACTIONS,
  AI_PROVIDERS,
  PROVIDER_META,
  type AiAction,
  type AiConfig,
  type AiProvider,
} from '../../shared/types.js';

const KEY_ACTIVE_PROVIDER = 'ai_active_provider';
const TEST_TIMEOUT_MS = 10_000;
const GENERATE_TIMEOUT_MS = 30_000;

const keyForApiKey = (p: AiProvider) => `ai_key_${p}`;
const keyForModel = (p: AiProvider) => `ai_model_${p}`;
const keyForBaseUrl = (p: AiProvider) => `ai_base_url_${p}`;

function maskApiKey(key: string | null): string | null {
  if (!key) return null;
  if (key.length <= 8) return '••••••••';
  return `${key.slice(0, 4)}••••••${key.slice(-4)}`;
}

function getActiveProvider(): AiProvider {
  const raw = getSetting(KEY_ACTIVE_PROVIDER);
  if (raw && AI_PROVIDERS.includes(raw as AiProvider)) {
    return raw as AiProvider;
  }
  const legacyKey = getSetting('gemini_api_key');
  if (legacyKey && !getSetting(keyForApiKey('gemini'))) {
    setSetting(keyForApiKey('gemini'), legacyKey);
  }
  return 'gemini';
}

function getProviderConfig(provider: AiProvider): AiConfig {
  const meta = PROVIDER_META[provider];
  const apiKey = getSetting(keyForApiKey(provider));
  const model = getSetting(keyForModel(provider)) || meta.defaultModel;
  const baseUrl = getSetting(keyForBaseUrl(provider)) || meta.defaultBaseUrl;
  const configured =
    provider === 'custom'
      ? Boolean(baseUrl.trim() && model.trim())
      : Boolean(apiKey && apiKey.trim().length > 0);

  return {
    provider,
    configured,
    maskedKey: maskApiKey(apiKey),
    model,
    baseUrl,
  };
}

async function parseJsonSafe(res: globalThis.Response): Promise<{
  json: Record<string, unknown> | null;
  rawText: string;
}> {
  const rawText = await res.text();
  if (!rawText) return { json: null, rawText: '' };
  try {
    return {
      json: JSON.parse(rawText) as Record<string, unknown>,
      rawText,
    };
  } catch {
    return { json: null, rawText };
  }
}

function extractApiError(
  json: Record<string, unknown> | null,
  rawText: string,
  fallback: string
): string {
  const errObj = json?.['error'];
  if (
    typeof errObj === 'object' &&
    errObj !== null &&
    typeof (errObj as Record<string, unknown>)['message'] === 'string'
  ) {
    return (errObj as Record<string, unknown>)['message'] as string;
  }
  if (typeof json?.['message'] === 'string') {
    return json['message'];
  }
  const snippet = rawText.trim().slice(0, 160);
  return snippet ? `${fallback}: ${snippet}` : fallback;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<globalThis.Response> {
  try {
    return await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.name === 'TimeoutError' || err.name === 'AbortError')
    ) {
      throw new Error(
        `Connection timed out after ${Math.round(timeoutMs / 1000)}s. Check your network or Base URL.`
      );
    }
    throw err;
  }
}

function buildPrompt(
  action: AiAction,
  pageTitle: string,
  pageText: string,
  customPrompt: string
): string {
  const context = [
    pageTitle ? `Journal Entry Title: ${pageTitle}` : '',
    pageText ? `Current Content:\n${pageText}` : 'Current Content: (empty)',
  ]
    .filter(Boolean)
    .join('\n\n');

  switch (action) {
    case 'continue':
      return `You are Tamara, a thoughtful personal journaling companion. Continue writing naturally from where the user left off in their journal entry. Keep the same voice and tone. Output 1-2 short, well-written paragraphs without markdown headings.\n\n${context}`;
    case 'summarize':
      return `You are Tamara, a thoughtful personal journaling companion. Summarize the key feelings, events, and takeaways from this journal entry in 3-4 concise sentences.\n\n${context}`;
    case 'reflect':
      return `You are Tamara, a thoughtful personal journaling companion. Based on this journal entry, write 3 gentle, insightful reflection questions to help the author explore their thoughts more deeply. Return one question per line.\n\n${context}`;
    case 'polish':
      return `You are Tamara, a thoughtful personal journaling companion. Gently polish and clarify the writing in this journal entry while preserving the author's authentic voice and personal meaning.\n\n${context}`;
    case 'custom':
      return `You are Tamara, a thoughtful personal journaling companion.\n\nUser request: ${customPrompt}\n\nJournal context:\n${context}`;
    default: {
      const _exhaustive: never = action;
      throw new Error(`Unsupported AI action: ${String(_exhaustive)}`);
    }
  }
}

async function testProviderConnection(
  provider: AiProvider,
  apiKey: string | null,
  model: string,
  baseUrl: string
): Promise<string> {
  const trimmedBase = baseUrl.replace(/\/+$/, '');

  switch (provider) {
    case 'gemini': {
      if (!apiKey) throw new Error('Gemini API key is required');
      // Lightweight metadata lookup verifies BOTH API key validity and model existence in ~200ms
      const endpoint = `${trimmedBase}/models/${encodeURIComponent(
        model
      )}?key=${encodeURIComponent(apiKey)}`;
      const res = await fetchWithTimeout(
        endpoint,
        { method: 'GET' },
        TEST_TIMEOUT_MS
      );
      const { json, rawText } = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(
          extractApiError(json, rawText, `Gemini error (${res.status})`)
        );
      }
      const displayName =
        typeof json?.['displayName'] === 'string' ? json['displayName'] : model;
      return `Verified ${displayName}`;
    }

    case 'anthropic': {
      if (!apiKey) throw new Error('Anthropic API key is required');
      const res = await fetchWithTimeout(
        `${trimmedBase}/models`,
        {
          method: 'GET',
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
          },
        },
        TEST_TIMEOUT_MS
      );
      const { json, rawText } = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(
          extractApiError(json, rawText, `Anthropic error (${res.status})`)
        );
      }
      return `Verified Anthropic API key (${model})`;
    }

    case 'openai':
    case 'openrouter':
    case 'custom': {
      if (provider !== 'custom' && !apiKey) {
        throw new Error(`${PROVIDER_META[provider].label} API key is required`);
      }
      const headers: Record<string, string> = {};
      if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
      if (provider === 'openrouter') {
        headers['HTTP-Referer'] = 'http://localhost:5173';
        headers['X-Title'] = 'Tamara';
      }

      // Fast /models check first (zero token generation latency)
      const res = await fetchWithTimeout(
        `${trimmedBase}/models`,
        { method: 'GET', headers },
        TEST_TIMEOUT_MS
      );
      const { json, rawText } = await parseJsonSafe(res);
      if (res.ok) {
        return `Verified ${PROVIDER_META[provider].label} (${model})`;
      }
      if (res.status === 401 || res.status === 403) {
        throw new Error(
          extractApiError(
            json,
            rawText,
            `${PROVIDER_META[provider].label} auth failed (${res.status})`
          )
        );
      }

      // Fallback for custom servers that do not expose /models: tiny 8-token ping
      const pingRes = await fetchWithTimeout(
        `${trimmedBase}/chat/completions`,
        {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            max_tokens: 8,
            temperature: 0,
            messages: [{ role: 'user', content: 'ping' }],
          }),
        },
        TEST_TIMEOUT_MS
      );
      const pingParsed = await parseJsonSafe(pingRes);
      if (!pingRes.ok) {
        throw new Error(
          extractApiError(
            pingParsed.json,
            pingParsed.rawText,
            `${PROVIDER_META[provider].label} error (${pingRes.status})`
          )
        );
      }
      return `Verified ${PROVIDER_META[provider].label} (${model})`;
    }

    default: {
      const _exhaustive: never = provider;
      throw new Error(`Unsupported provider: ${String(_exhaustive)}`);
    }
  }
}

async function callProvider(
  provider: AiProvider,
  apiKey: string | null,
  model: string,
  baseUrl: string,
  promptText: string
): Promise<string> {
  const trimmedBase = baseUrl.replace(/\/+$/, '');

  switch (provider) {
    case 'gemini': {
      if (!apiKey) throw new Error('Gemini API key is required');
      const endpoint = `${trimmedBase}/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: promptText }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
          }),
        },
        GENERATE_TIMEOUT_MS
      );
      const { json, rawText } = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(
          extractApiError(json, rawText, `Gemini error (${res.status})`)
        );
      }
      const candidates = json?.['candidates'] as
        | Array<{ content?: { parts?: Array<{ text?: string }> } }>
        | undefined;
      return (
        candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? '')
          .join('')
          .trim() ?? ''
      );
    }

    case 'anthropic': {
      if (!apiKey) throw new Error('Anthropic API key is required');
      const res = await fetchWithTimeout(
        `${trimmedBase}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model,
            max_tokens: 1024,
            messages: [{ role: 'user', content: promptText }],
          }),
        },
        GENERATE_TIMEOUT_MS
      );
      const { json, rawText } = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(
          extractApiError(json, rawText, `Anthropic error (${res.status})`)
        );
      }
      const content = json?.['content'] as
        | Array<{ type?: string; text?: string }>
        | undefined;
      return (
        content
          ?.filter((c) => c.type === 'text')
          .map((c) => c.text ?? '')
          .join('')
          .trim() ?? ''
      );
    }

    case 'openai':
    case 'openrouter':
    case 'custom': {
      if (provider !== 'custom' && !apiKey) {
        throw new Error(`${PROVIDER_META[provider].label} API key is required`);
      }
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }
      if (provider === 'openrouter') {
        headers['HTTP-Referer'] = 'http://localhost:5173';
        headers['X-Title'] = 'Tamara';
      }
      const res = await fetchWithTimeout(
        `${trimmedBase}/chat/completions`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model,
            temperature: 0.7,
            max_tokens: 1024,
            messages: [{ role: 'user', content: promptText }],
          }),
        },
        GENERATE_TIMEOUT_MS
      );
      const { json, rawText } = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(
          extractApiError(
            json,
            rawText,
            `${PROVIDER_META[provider].label} error (${res.status})`
          )
        );
      }
      const choices = json?.['choices'] as
        | Array<{ message?: { content?: string } }>
        | undefined;
      return choices?.[0]?.message?.content?.trim() ?? '';
    }

    default: {
      const _exhaustive: never = provider;
      throw new Error(`Unsupported provider: ${String(_exhaustive)}`);
    }
  }
}

export const aiRouter = Router();

// GET /api/ai/config?provider=openai
aiRouter.get('/config', (req: Request, res: Response) => {
  const qProvider = req.query['provider'];
  const provider =
    typeof qProvider === 'string' &&
    AI_PROVIDERS.includes(qProvider as AiProvider)
      ? (qProvider as AiProvider)
      : getActiveProvider();

  res.json({ config: getProviderConfig(provider) });
});

// PUT /api/ai/config
aiRouter.put('/config', (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const provider: AiProvider =
    typeof body['provider'] === 'string' &&
    AI_PROVIDERS.includes(body['provider'] as AiProvider)
      ? (body['provider'] as AiProvider)
      : getActiveProvider();

  setSetting(KEY_ACTIVE_PROVIDER, provider);

  if (body['apiKey'] === null || body['apiKey'] === '') {
    deleteSetting(keyForApiKey(provider));
  } else if (typeof body['apiKey'] === 'string') {
    setSetting(keyForApiKey(provider), body['apiKey'].trim());
  }

  if (typeof body['model'] === 'string' && body['model'].trim()) {
    setSetting(keyForModel(provider), body['model'].trim());
  }

  if (typeof body['baseUrl'] === 'string' && body['baseUrl'].trim()) {
    setSetting(keyForBaseUrl(provider), body['baseUrl'].trim());
  }

  res.json({ config: getProviderConfig(provider) });
});

// POST /api/ai/test — lightweight, 10s-bounded connection check for selected/unsaved settings
aiRouter.post('/test', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const provider: AiProvider =
    typeof body['provider'] === 'string' &&
    AI_PROVIDERS.includes(body['provider'] as AiProvider)
      ? (body['provider'] as AiProvider)
      : getActiveProvider();

  const saved = getProviderConfig(provider);
  const apiKey =
    typeof body['apiKey'] === 'string' && body['apiKey'].trim()
      ? body['apiKey'].trim()
      : getSetting(keyForApiKey(provider));
  const model =
    typeof body['model'] === 'string' && body['model'].trim()
      ? body['model'].trim()
      : saved.model;
  const baseUrl =
    typeof body['baseUrl'] === 'string' && body['baseUrl'].trim()
      ? body['baseUrl'].trim()
      : saved.baseUrl;

  if (provider !== 'custom' && !apiKey) {
    res.status(400).json({
      error: `Enter a ${PROVIDER_META[provider].label} API key first.`,
    });
    return;
  }

  const startedAt = Date.now();
  try {
    const message = await testProviderConnection(
      provider,
      apiKey,
      model,
      baseUrl
    );
    const latencyMs = Date.now() - startedAt;
    res.json({ ok: true, provider, model, latencyMs, message });
  } catch (err) {
    console.error('AI connection test failed:', err);
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Connection test failed',
    });
  }
});

// POST /api/ai/generate
aiRouter.post('/generate', async (req: Request, res: Response) => {
  const provider = getActiveProvider();
  const config = getProviderConfig(provider);
  const apiKey = getSetting(keyForApiKey(provider));

  if (!config.configured) {
    res.status(400).json({
      error: `${PROVIDER_META[provider].label} is not configured. Open Settings (gear icon) to add your API key.`,
    });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const action = body['action'];
  if (typeof action !== 'string' || !AI_ACTIONS.includes(action as AiAction)) {
    res.status(400).json({ error: 'Invalid AI action' });
    return;
  }

  const customPrompt =
    typeof body['prompt'] === 'string' ? body['prompt'].trim() : '';
  if (action === 'custom' && !customPrompt) {
    res.status(400).json({ error: 'Prompt is required for custom AI requests' });
    return;
  }

  const pageTitle =
    typeof body['pageTitle'] === 'string' ? body['pageTitle'] : '';
  const pageText =
    typeof body['pageText'] === 'string' ? body['pageText'] : '';
  const promptText = buildPrompt(
    action as AiAction,
    pageTitle,
    pageText,
    customPrompt
  );

  try {
    const text = await callProvider(
      provider,
      apiKey,
      config.model,
      config.baseUrl,
      promptText
    );
    if (!text) {
      res.status(502).json({ error: 'Provider returned an empty response' });
      return;
    }
    res.json({ text, provider, model: config.model });
  } catch (err) {
    console.error('AI generation failed:', err);
    res.status(502).json({
      error: err instanceof Error ? err.message : 'AI request failed',
    });
  }
});
