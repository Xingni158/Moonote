export type MoodTag =
  | "平静"
  | "疲惫"
  | "焦虑"
  | "开心"
  | "孤独"
  | "感激"
  | "麻木"
  | "被淹没"
  | "还算高效";

export type TopicTag =
  | "学习"
  | "工作"
  | "朋友"
  | "家人"
  | "身体"
  | "休息"
  | "自我消化"
  | "创作"
  | "普通的一天";

export type EventTag =
  | "小进展"
  | "压力事件"
  | "一段对话"
  | "去了某地"
  | "学到一点"
  | "避开一件事"
  | "没什么特别";

export type PrivacySettings = {
  sleep: boolean;
  activity: boolean;
  heartRate: boolean;
  location: boolean;
  calendar: boolean;
};

export type DayInputItem = {
  emoji: string | null;
  label: string | null;
  category: string;
  source: string;
  user_text: string | null;
};

export type ImageInput = {
  file_id: string | null;
  caption: string | null;
  user_note: string | null;
};

export type AudioInput = {
  file_id: string | null;
  transcript: string | null;
};

export type RawDayContext = {
  date: string;
  timezone: string;
  active_input: {
    feelings: DayInputItem[];
    activities: DayInputItem[];
    food: DayInputItem[];
    key_fragments: DayInputItem[];
    free_text: string | null;
    image_inputs: ImageInput[];
    audio_inputs: AudioInput[];
  };
  passive_data: {
    sleep?: {
      enabled: boolean;
      duration_minutes?: number | null;
      quality_score?: number | null;
      sleep_start?: string | null;
      sleep_end?: string | null;
      stability_score?: number | null;
      source?: string;
    };
    activity?: {
      enabled: boolean;
      steps?: number | null;
      active_minutes?: number | null;
      exercise_records?: Array<{
        type: string;
        duration_minutes?: number | null;
        intensity?: string | null;
        source?: string;
      }>;
      source?: string;
    };
    stress?: {
      enabled: boolean;
      stress_score?: number | null;
      average_heart_rate?: number | null;
      high_stress_periods?: Array<{
        start: string;
        end: string;
      }>;
      source?: string;
    };
    calendar?: {
      enabled: boolean;
      events?: Array<{
        title: string;
        time?: string | null;
        status?: string | null;
        source?: string;
      }>;
      summary?: {
        event_count?: number | null;
        estimated_meeting_or_task_time?: string | null;
      };
    };
  };
  system_context: {
    generated_clues_from_ui: string[];
    draft_status: string;
    language: string;
  };
  user_preferences: {
    diary_style: {
      tone: string | null;
      avoid: string[] | null;
    };
  };
};

export type PreprocessedInput = {
  normalizedFeelings: string[];
  normalizedActivities: string[];
  normalizedFood: string[];
  normalizedFragments: string[];
  keywords: string[];
  cleanedFreeText: string;
  mergedSignals: string[];
  emotionalArc: string;
  intentSummary: string;
};

export type DayProfile = {
  date: string;
  explicit_feelings: string[];
  core_user_note: string;
  events: string[];
  food: string[];
  body_state: string[];
  interpreted_mental_state: string[];
  daily_rhythm: string[];
  day_summary: string;
};

export type GenerationTone = "更温柔" | "更简短" | "更有反思感" | "更像我";

export type DiaryDraft = {
  title: string;
  subtitle: string;
  tone: GenerationTone;
  body: string;
  sharedSentence: string;
  qualityNotes: string[];
};

export type DiaryEntry = {
  id: string;
  date: string;
  title: string;
  body: string;
  moods: MoodTag[];
  topics: TopicTag[];
  profile: DayProfile;
  sharedSentence?: string;
};

export type ResonancePost = {
  id: string;
  sentence: string;
  mood: MoodTag;
  topic: TopicTag;
  likes: number;
  replies: number;
};

export type FeedbackPayload = {
  accuracy?: "不太像" | "有一点像" | "很像";
  style?: string[];
  note?: string;
  preferredTone?: GenerationTone;
};

export type UserPreferences = {
  preferredTone: GenerationTone;
  styleNotes: string[];
  recentFeedback: Array<{
    at: string;
    accuracy?: string;
    note?: string;
    style: string[];
  }>;
};

export type DraftBoxEntry = {
  id: string;
  createdAt: string;
  updatedAt: string;
  preview: string;
  tone: GenerationTone;
  body: string;
};

export type ScheduleImportRecord = {
  id: string;
  importedAt: string;
  items: string[];
};

export type ResonanceSharePayload = {
  diaryId?: string;
  sentence: string;
  mood?: MoodTag;
  topic?: TopicTag;
  allowComments?: boolean;
  visibility?: "public" | "private";
};

export type DiaryUpdatePayload = {
  title?: string;
  body?: string;
  sharedSentence?: string;
};

export type ModelStatus = {
  provider: string;
  model: string;
  endpoint: string;
  reachable: boolean;
  installed: boolean;
  respondedAt: string | null;
  error: string | null;
};

export type ModelInteractionLog = {
  id: string;
  at: string;
  stage: "preprocess" | "day_profile" | "diary" | "adjust_draft" | "inspect";
  model: string;
  system: string;
  prompt: string;
  rawResponse: string | null;
  parsed: unknown | null;
  fallbackUsed: boolean;
  error: string | null;
};

export type PipelineRun = {
  id: string;
  createdAt: string;
  rawContext: RawDayContext;
  preprocessed: PreprocessedInput;
  profile: DayProfile;
  draft: DiaryDraft;
};
