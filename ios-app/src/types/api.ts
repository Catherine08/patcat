export interface CatProfile {
  cat_id: string;
  name: string;
  age_months: number;
  life_stage: 'kitten' | 'young_adult' | 'adult' | 'senior';
  breed: string;
  neutered: boolean;
  food_motivated: boolean;
  temperament: string[];
  primary_motivators: string[];
  known_issues: string[];
  notes: string;
}

export interface PrimarySource {
  source_id: string;
  title: string;
  authors: string[];
  organization_or_journal: string;
  year: number;
  evidence_level: 'A' | 'B' | 'C';
  doi: string;
  pmid: string | null;
  url: string;
  key_finding_zh: string;
}

export interface CardStep {
  step_no: number;
  day_range: string;
  title: string;
  action_zh: string;
  pass_tip: string;
  avoid_tip: string;
}

export interface MethodologyCard {
  card_id: string;
  topic: 'training' | 'behavior' | 'care' | 'food_safety';
  emoji: string;
  title_zh: string;
  headline_zh: string;
  one_liner_zh: string;
  evidence_level: 'A' | 'B' | 'C';
  session_minutes: number;
  expected_timeline_zh: string;
  triggers_zh: string[];
  steps: CardStep[];
  dont_do_pills: string[];
  coaching_rubric: string[];
  citations: string[];
}

export interface VideoProofClip {
  clip_id: string;
  platform: string;
  video_id: string;
  url: string;
  title: string;
  creator_credential: string;
  curation_badge_zh: string;
  matched_card_ids: string[];
  watch_tags: string[];
}

export interface QuickStat {
  icon: string;
  label: string;
}

export interface FoodVerdict {
  verdict: 'SAFE' | 'CAUTION' | 'TOXIC';
  badge_zh: string;
  matched_items?: string[];
  headline_zh: string;
  reason_zh: string;
  action_zh: string;
}

export interface EmergencyAlert {
  code: string;
  title_zh: string;
  matched_signals: string[];
  reason_zh: string;
  immediate_actions_zh: string[];
  disclaimer_zh: string;
}

export interface CheckinItem {
  cat_id: string;
  card_id: string;
  day_number: number;
  status: string;
  notes: string;
  updated_at: string;
}

export interface AskResponse {
  triage_level: 'ROUTINE' | 'EMERGENCY';
  ai_mode: string;
  cat_profile: CatProfile;
  emergency_alert?: EmergencyAlert;
  primary_card_id?: string;
  food_verdict?: FoodVerdict | null;
  welfare_note_zh?: string | null;
  media_observation_zh?: string | null;
  headline_zh?: string;
  one_liner_zh?: string;
  quick_stats?: QuickStat[];
  authority_badge_zh?: string;
  citations?: PrimarySource[];
  videos?: VideoProofClip[];
  steps?: CardStep[];
  dont_do_pills?: string[];
  checkins?: CheckinItem[];
  disclaimer_zh?: string;
}

export interface CoachIssue {
  dimension: string;
  diagnosis_zh: string;
  fix_action_zh: string;
}

export interface CoachFeedback {
  ai_mode: string;
  cat_name: string;
  card_id: string;
  day_number: number;
  media_attached: boolean;
  strength_zh: string;
  issues_found: CoachIssue[];
  ready_for_next_step: boolean;
  next_session_goal_zh: string;
}

export interface TimelineEvent {
  event_id: number;
  cat_id: string;
  event_type: 'ask' | 'food_scan' | 'coach' | 'checkin' | 'emergency';
  title_zh: string;
  summary_zh: string;
  media_kind: string | null;
  created_at: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  ai_mode: string;
  live_multimodal: boolean;
  cards_count: number;
  sources_count: number;
  cats_count: number;
}

export interface MediaPayload {
  uri: string;
  filename: string;
  mime_type: string;
  kind: '照片' | '视频';
  base64?: string | null;
}
