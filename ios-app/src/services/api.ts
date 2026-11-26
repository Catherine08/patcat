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

const DEFAULT_PORT = 8888;

function inferDefaultBaseUrl(): string {
  // Automatically discover Mac's LAN IP when running on a physical iPhone via Expo Go!
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:${DEFAULT_PORT}`;
    }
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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const resp = await fetch(`${currentBaseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      ...init,
    });
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || `服务器返回 ${resp.status}`);
    }
    return data as T;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('连接超时，请确认电脑端 CatCat 服务正在运行且在同一 Wi-Fi 下');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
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
