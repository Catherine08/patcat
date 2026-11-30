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

const DEFAULT_BACKEND_PORT = 18888;

function extractOriginWithPort(uri?: string | null): string | null {
  if (!uri) return null;
  const cleaned = uri.replace(/^[a-zA-Z]+:\/\//, '').split('/')[0];
  if (!cleaned) return null;
  const [host, port] = cleaned.split(':');
  if (!host || host === 'localhost' || host === '127.0.0.1') return null;
  // Reuse Expo Metro's own reachable port (e.g. 8081), which proxies /api/* to 127.0.0.1:18888!
  // This works through Windows/Mac firewalls and even Expo tunnel without opening a second port.
  return port ? `http://${host}:${port}` : `http://${host}`;
}

function inferDefaultBaseUrl(): string {
  const manifest2Host = (
    Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } }
  ).manifest2?.extra?.expoGo?.debuggerHost;

  const metroOrigin =
    extractOriginWithPort(Constants.expoConfig?.hostUri) ??
    extractOriginWithPort(manifest2Host) ??
    extractOriginWithPort(Constants.linkingUri);

  if (metroOrigin) {
    return metroOrigin;
  }
  return `http://127.0.0.1:${DEFAULT_BACKEND_PORT}`;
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

async function requestOnce<T>(path: string, init?: RequestInit, timeoutMs = 45000): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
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

async function request<T>(path: string, init?: RequestInit, timeoutMs = 45000): Promise<T> {
  try {
    return await requestOnce<T>(path, init, timeoutMs);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Retry once on transient iOS NSURLSession -1005 connection-lost hiccup
    if (msg.toLowerCase().includes('connection was lost') || msg.toLowerCase().includes('network request failed')) {
      try {
        await new Promise((r) => setTimeout(r, 250));
        return await requestOnce<T>(path, init, timeoutMs);
      } catch (retryErr) {
        const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
        throw new Error(`${retryMsg}\n当前请求地址：${currentBaseUrl}`);
      }
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`连接超时（${currentBaseUrl}），请确认电脑端服务正在运行`);
    }
    throw new Error(`${msg}\n当前请求地址：${currentBaseUrl}`);
  }
}

export const CatCatApi = {
  health: () => request<HealthResponse>('/api/v1/health', undefined, 10000),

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
