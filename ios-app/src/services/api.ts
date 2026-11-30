import Constants from 'expo-constants';
import {
  AskResponse,
  CatProfile,
  CheckinItem,
  CoachFeedback,
  HealthResponse,
  MediaPayload,
  MethodologyCard,
  PrimarySource,
  TimelineEvent,
  VideoProofClip,
} from '../types/api';

const DEFAULT_PORT = 18888;

function extractHost(uri?: string | null): string | null {
  if (!uri) return null;
  const cleaned = uri.replace(/^[a-zA-Z]+:\/\//, '');
  const host = cleaned.split('/')[0]?.split(':')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1') return null;
  return host;
}

function inferDefaultBaseUrl(): string {
  // Automatically discover computer's LAN IP when running on a physical iPhone via Expo Go
  const manifest2Host = (
    Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } }
  ).manifest2?.extra?.expoGo?.debuggerHost;

  const host =
    extractHost(Constants.expoConfig?.hostUri) ??
    extractHost(manifest2Host) ??
    extractHost(Constants.linkingUri);

  if (host) {
    return `http://${host}:${DEFAULT_PORT}`;
  }
  return `http://127.0.0.1:${DEFAULT_PORT}`;
}

let currentBaseUrl = inferDefaultBaseUrl();

export function getApiBaseUrl(): string {
  return currentBaseUrl;
}

export function setApiBaseUrl(nextUrl: string): void {
  const cleaned = nextUrl.trim().replace(/\/+$/, '');
  if (cleaned) {
    currentBaseUrl = cleaned.startsWith('http') ? cleaned : `http://${cleaned}`;
  }
}

async function requestOnce<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const resp = await fetch(`${currentBaseUrl}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        Connection: 'close',
      },
      signal: controller.signal,
      ...init,
    });
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || `服务器返回 ${resp.status}`);
    }
    return data as T;
  } finally {
    clearTimeout(timeout);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await requestOnce<T>(path, init);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Retry once on transient iOS NSURLSession -1005 connection-lost hiccup
    if (msg.toLowerCase().includes('connection was lost') || msg.toLowerCase().includes('network request failed')) {
      try {
        await new Promise((r) => setTimeout(r, 250));
        return await requestOnce<T>(path, init);
      } catch (retryErr) {
        const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
        throw new Error(`${retryMsg}\n当前请求地址：${currentBaseUrl}`);
      }
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`连接超时（${currentBaseUrl}），请确认电脑端 8888 服务已运行且放行防火墙`);
    }
    throw new Error(`${msg}\n当前请求地址：${currentBaseUrl}`);
  }
}

export const CatCatApi = {
  health: () => request<HealthResponse>('/api/v1/health'),

  listCats: async (): Promise<CatProfile[]> => {
    const res = await request<{ cats: CatProfile[] }>('/api/v1/cats');
    return res.cats;
  },

  listKnowledge: () =>
    request<{ cards: MethodologyCard[]; sources: PrimarySource[]; videos: VideoProofClip[] }>(
      '/api/v1/knowledge/cards'
    ),

  ask: (params: {
    cat_id: string;
    query: string;
    mode?: 'general' | 'food_scan';
    media?: MediaPayload | null;
  }) =>
    request<AskResponse>('/api/v1/ask', {
      method: 'POST',
      body: JSON.stringify({
        cat_id: params.cat_id,
        query: params.query,
        mode: params.mode ?? 'general',
        media_info: params.media
          ? {
              filename: params.media.filename,
              mime_type: params.media.mime_type,
              kind: params.media.kind,
            }
          : null,
        media_base64: params.media?.base64 ?? null,
      }),
    }),

  coachReview: (params: {
    cat_id: string;
    card_id: string;
    day_number: number;
    observation_text: string;
    media?: MediaPayload | null;
  }) =>
    request<CoachFeedback>('/api/v1/coach/review', {
      method: 'POST',
      body: JSON.stringify({
        cat_id: params.cat_id,
        card_id: params.card_id,
        day_number: params.day_number,
        observation_text: params.observation_text,
        media_info: params.media
          ? {
              filename: params.media.filename,
              mime_type: params.media.mime_type,
              kind: params.media.kind,
            }
          : null,
        media_base64: params.media?.base64 ?? null,
      }),
    }),

  listCheckins: async (catId: string, cardId: string): Promise<CheckinItem[]> => {
    const res = await request<{ checkins: CheckinItem[] }>(
      `/api/v1/plans/checkins?cat_id=${encodeURIComponent(catId)}&card_id=${encodeURIComponent(cardId)}`
    );
    return res.checkins;
  },

  saveCheckin: async (params: {
    cat_id: string;
    card_id: string;
    day_number: number;
    status: 'done' | 'pending';
    notes?: string;
  }): Promise<CheckinItem[]> => {
    const res = await request<{ checkins: CheckinItem[] }>('/api/v1/plans/checkin', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return res.checkins;
  },

  listTimeline: async (catId: string): Promise<TimelineEvent[]> => {
    const res = await request<{ events: TimelineEvent[] }>(
      `/api/v1/timeline?cat_id=${encodeURIComponent(catId)}`
    );
    return res.events;
  },
};
