import type {
  AiConfig,
  AiGenerateInput,
  AiGenerateResponse,
  AiProvider,
  AiTestInput,
  AiTestResponse,
  CreatePageInput,
  JournalPage,
  JournalPageSummary,
  MediaAsset,
  MediaId,
  PageId,
  UpdateAiConfigInput,
  UpdatePageInput,
  UserPreferences,
} from '../../shared/types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

export async function listPages(query?: string): Promise<JournalPageSummary[]> {
  const qs = query?.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
  const data = await requestJson<{ pages: JournalPageSummary[] }>(
    `/api/pages${qs}`
  );
  return data.pages;
}

export async function getPage(id: PageId): Promise<JournalPage> {
  const data = await requestJson<{ page: JournalPage }>(`/api/pages/${id}`);
  return data.page;
}

export async function createPage(
  input: CreatePageInput = {}
): Promise<JournalPage> {
  const data = await requestJson<{ page: JournalPage }>('/api/pages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return data.page;
}

export async function updatePage(
  id: PageId,
  input: UpdatePageInput
): Promise<JournalPage> {
  const data = await requestJson<{ page: JournalPage }>(`/api/pages/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return data.page;
}

export async function deletePage(id: PageId): Promise<void> {
  await requestJson<{ deleted: boolean }>(`/api/pages/${id}`, {
    method: 'DELETE',
  });
}

export async function listMedia(pageId?: PageId): Promise<MediaAsset[]> {
  const qs = pageId ? `?pageId=${encodeURIComponent(pageId)}` : '';
  const data = await requestJson<{ media: MediaAsset[] }>(`/api/media${qs}`);
  return data.media;
}

export async function uploadMedia(
  file: File,
  pageId?: PageId
): Promise<MediaAsset> {
  const form = new FormData();
  form.append('file', file);
  if (pageId) {
    form.append('pageId', pageId);
  }
  const data = await requestJson<{ media: MediaAsset }>('/api/media/upload', {
    method: 'POST',
    body: form,
  });
  return data.media;
}

export async function deleteMedia(id: MediaId): Promise<void> {
  await requestJson<{ deleted: boolean }>(`/api/media/${id}`, {
    method: 'DELETE',
  });
}

export async function getAiConfig(provider?: AiProvider): Promise<AiConfig> {
  const qs = provider ? `?provider=${encodeURIComponent(provider)}` : '';
  const data = await requestJson<{ config: AiConfig }>(`/api/ai/config${qs}`);
  return data.config;
}

export async function updateAiConfig(
  input: UpdateAiConfigInput
): Promise<AiConfig> {
  const data = await requestJson<{ config: AiConfig }>('/api/ai/config', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return data.config;
}

export async function generateAi(
  input: AiGenerateInput
): Promise<AiGenerateResponse> {
  return requestJson<AiGenerateResponse>('/api/ai/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export async function testAiConnection(
  input: AiTestInput,
  signal?: AbortSignal
): Promise<AiTestResponse> {
  return requestJson<AiTestResponse>('/api/ai/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal,
  });
}

export async function getPreferences(): Promise<UserPreferences> {
  const data = await requestJson<{ preferences: UserPreferences }>(
    '/api/settings/preferences'
  );
  return data.preferences;
}

export async function updatePreferences(
  prefs: UserPreferences
): Promise<UserPreferences> {
  const data = await requestJson<{ preferences: UserPreferences }>(
    '/api/settings/preferences',
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prefs),
    }
  );
  return data.preferences;
}
