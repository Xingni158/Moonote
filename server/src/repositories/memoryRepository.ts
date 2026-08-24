import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  DayProfile,
  DiaryDraft,
  DiaryEntry,
  DiaryUpdatePayload,
  DraftBoxEntry,
  ModelInteractionLog,
  PipelineRun,
  PreprocessedInput,
  PrivacySettings,
  RawDayContext,
  ResonancePost,
  ResonanceSharePayload,
  ScheduleImportRecord,
  UserPreferences
} from "../types.js";

type LegacyState = {
  latestRawContext?: RawDayContext;
  latestPreprocessed?: PreprocessedInput;
  latestProfile?: DayProfile;
  latestDraft?: DiaryDraft;
  latestRun?: PipelineRun | null;
  diaries?: DiaryEntry[];
  draftBox?: DraftBoxEntry[];
  resonancePosts?: ResonancePost[];
  privacySettings?: PrivacySettings;
  preferences?: UserPreferences;
  scheduleImports?: ScheduleImportRecord[];
  modelLogs?: ModelInteractionLog[];
};

const dataDir = path.resolve(process.cwd(), "server", "data");
const legacyDataFile = path.join(dataDir, "store.json");
const dbFile = path.join(dataDir, "moonote.sqlite");

const baseRawContext: RawDayContext = {
  date: "2026-08-24",
  timezone: "Asia/Shanghai",
  active_input: {
    feelings: [],
    activities: [],
    food: [],
    key_fragments: [],
    free_text: "",
    image_inputs: [],
    audio_inputs: []
  },
  passive_data: {
    sleep: {
      enabled: true,
      duration_minutes: 380,
      quality_score: 68,
      sleep_start: "01:20",
      sleep_end: "07:40",
      stability_score: 72,
      source: "wearable_or_health_app"
    },
    activity: {
      enabled: true,
      steps: 6420,
      active_minutes: 38,
      exercise_records: [],
      source: "wearable_or_health_app"
    },
    stress: {
      enabled: true,
      stress_score: 72,
      average_heart_rate: 88,
      high_stress_periods: [{ start: "14:00", end: "16:00" }],
      source: "wearable_or_health_app"
    },
    calendar: {
      enabled: true,
      events: [],
      summary: {
        event_count: 0,
        estimated_meeting_or_task_time: null
      }
    }
  },
  system_context: {
    generated_clues_from_ui: ["睡眠一般", "低能量", "有压力感", "仍有推进"],
    draft_status: "new_generation",
    language: "zh-CN"
  },
  user_preferences: {
    diary_style: {
      tone: null,
      avoid: null
    }
  }
};

const baseDayProfile: DayProfile = {
  date: "2026-08-24",
  explicit_feelings: [],
  core_user_note: "",
  events: [],
  food: [],
  body_state: [],
  interpreted_mental_state: [],
  daily_rhythm: [],
  day_summary: ""
};

const basePreprocessed: PreprocessedInput = {
  normalizedFeelings: [],
  normalizedActivities: [],
  normalizedFood: [],
  normalizedFragments: [],
  keywords: [],
  cleanedFreeText: "",
  mergedSignals: [],
  emotionalArc: "",
  intentSummary: ""
};

const baseDraft: DiaryDraft = {
  title: "",
  subtitle: "",
  tone: "更像我",
  body: "",
  sharedSentence: "",
  qualityNotes: []
};

const basePrivacy: PrivacySettings = {
  sleep: true,
  activity: true,
  heartRate: false,
  location: false,
  calendar: true
};

const basePreferences: UserPreferences = {
  preferredTone: "更像我",
  styleNotes: ["不要太像万能鸡汤", "保留真实疲惫感", "文字轻一点"],
  recentFeedback: []
};

function ensureDataDir() {
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }
}

function safeParseJson<T>(value: string | null, fallback: T): T {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export class MemoryRepository {
  private db: DatabaseSync;

  constructor() {
    ensureDataDir();
    this.db = new DatabaseSync(dbFile);
    this.db.exec(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS app_state (
        key TEXT PRIMARY KEY,
        json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS diaries (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        moods_json TEXT NOT NULL,
        topics_json TEXT NOT NULL,
        profile_json TEXT NOT NULL,
        shared_sentence TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS draft_box (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        preview TEXT NOT NULL,
        tone TEXT NOT NULL,
        body TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS resonance_posts (
        id TEXT PRIMARY KEY,
        sentence TEXT NOT NULL,
        mood TEXT NOT NULL,
        topic TEXT NOT NULL,
        likes INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS resonance_replies (
        id TEXT PRIMARY KEY,
        post_id TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS schedule_imports (
        id TEXT PRIMARY KEY,
        imported_at TEXT NOT NULL,
        items_json TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS model_logs (
        id TEXT PRIMARY KEY,
        at TEXT NOT NULL,
        stage TEXT NOT NULL,
        model TEXT NOT NULL,
        system TEXT NOT NULL,
        prompt TEXT NOT NULL,
        raw_response TEXT,
        parsed_json TEXT,
        fallback_used INTEGER NOT NULL,
        error TEXT
      );
    `);

    this.seedDefaults();
    this.migrateLegacyJsonIfNeeded();
  }

  private seedDefaults() {
    this.writeStateIfMissing("latestRawContext", baseRawContext);
    this.writeStateIfMissing("latestPreprocessed", basePreprocessed);
    this.writeStateIfMissing("latestProfile", baseDayProfile);
    this.writeStateIfMissing("latestDraft", baseDraft);
    this.writeStateIfMissing("latestRun", null);
    this.writeStateIfMissing("privacySettings", basePrivacy);
    this.writeStateIfMissing("preferences", basePreferences);
  }

  private migrateLegacyJsonIfNeeded() {
    const diaryCount = Number(this.db.prepare("SELECT COUNT(*) AS count FROM diaries").get()?.count ?? 0);
    const hasLegacy = existsSync(legacyDataFile);
    if (!hasLegacy || diaryCount > 0) {
      return;
    }

    try {
      const legacy = JSON.parse(readFileSync(legacyDataFile, "utf-8")) as LegacyState;
      if (legacy.latestRawContext) {
        this.writeState("latestRawContext", legacy.latestRawContext);
      }
      if (legacy.latestPreprocessed) {
        this.writeState("latestPreprocessed", legacy.latestPreprocessed);
      }
      if (legacy.latestProfile) {
        this.writeState("latestProfile", legacy.latestProfile);
      }
      if (legacy.latestDraft) {
        this.writeState("latestDraft", legacy.latestDraft);
      }
      if (legacy.latestRun !== undefined) {
        this.writeState("latestRun", legacy.latestRun);
      }
      if (legacy.privacySettings) {
        this.writeState("privacySettings", legacy.privacySettings);
      }
      if (legacy.preferences) {
        this.writeState("preferences", legacy.preferences);
      }

      legacy.diaries?.forEach((item, index) => this.insertDiary(item, new Date(Date.now() - index * 1000).toISOString()));
      legacy.draftBox?.forEach((item) => this.insertDraftBoxEntry(item));
      legacy.resonancePosts?.forEach((item, index) => this.insertResonancePost(item, new Date(Date.now() - index * 1000).toISOString()));
      legacy.scheduleImports?.forEach((item) => this.insertScheduleImport(item));
      legacy.modelLogs?.forEach((item) => this.insertModelLog(item));
    } catch {
      return;
    }
  }

  private writeStateIfMissing(key: string, value: unknown) {
    this.db.prepare("INSERT OR IGNORE INTO app_state (key, json) VALUES (?, ?)").run(key, JSON.stringify(value));
  }

  private writeState(key: string, value: unknown) {
    this.db.prepare(`
      INSERT INTO app_state (key, json) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET json = excluded.json
    `).run(key, JSON.stringify(value));
  }

  private readState<T>(key: string, fallback: T): T {
    const row = this.db.prepare("SELECT json FROM app_state WHERE key = ?").get(key) as { json?: string } | undefined;
    return safeParseJson<T>(row?.json ?? null, fallback);
  }

  private insertDiary(entry: DiaryEntry, createdAt: string) {
    this.db.prepare(`
      INSERT OR REPLACE INTO diaries (id, date, title, body, moods_json, topics_json, profile_json, shared_sentence, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      entry.id,
      entry.date,
      entry.title,
      entry.body,
      JSON.stringify(entry.moods),
      JSON.stringify(entry.topics),
      JSON.stringify(entry.profile),
      entry.sharedSentence ?? null,
      createdAt
    );
  }

  private insertDraftBoxEntry(entry: DraftBoxEntry) {
    this.db.prepare(`
      INSERT OR REPLACE INTO draft_box (id, created_at, updated_at, preview, tone, body)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(entry.id, entry.createdAt, entry.updatedAt, entry.preview, entry.tone, entry.body);
  }

  private insertResonancePost(post: ResonancePost, createdAt: string) {
    this.db.prepare(`
      INSERT OR REPLACE INTO resonance_posts (id, sentence, mood, topic, likes, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(post.id, post.sentence, post.mood, post.topic, post.likes, createdAt);
  }

  private insertScheduleImport(record: ScheduleImportRecord) {
    this.db.prepare(`
      INSERT OR REPLACE INTO schedule_imports (id, imported_at, items_json)
      VALUES (?, ?, ?)
    `).run(record.id, record.importedAt, JSON.stringify(record.items));
  }

  private insertModelLog(log: ModelInteractionLog) {
    this.db.prepare(`
      INSERT OR REPLACE INTO model_logs (id, at, stage, model, system, prompt, raw_response, parsed_json, fallback_used, error)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      log.id,
      log.at,
      log.stage,
      log.model,
      log.system,
      log.prompt,
      log.rawResponse,
      JSON.stringify(log.parsed),
      log.fallbackUsed ? 1 : 0,
      log.error
    );
  }

  getTodayState() {
    const latestRawContext = this.getLatestReflection();
    const hasTodayDiary = this.listDiariesByDate(latestRawContext.date).length > 0;

    return {
      date: latestRawContext.date,
      greeting: "晚上好，Xingni",
      status: hasTodayDiary ? "今天的日记已完成" : "今天还没有保存日记",
      actions: hasTodayDiary ? ["查看日记", "继续编辑"] : ["开始记录", "继续编辑"],
      quickTodos: latestRawContext.passive_data.calendar?.events?.map((item) => item.title).slice(0, 5) ?? []
    };
  }

  getLatestReflection() {
    return this.readState<RawDayContext>("latestRawContext", baseRawContext);
  }

  saveLatestReflection(input: RawDayContext) {
    this.writeState("latestRawContext", input);
  }

  getLatestPreprocessed() {
    return this.readState<PreprocessedInput>("latestPreprocessed", basePreprocessed);
  }

  saveLatestPreprocessed(value: PreprocessedInput) {
    this.writeState("latestPreprocessed", value);
  }

  getLatestProfile() {
    return this.readState<DayProfile>("latestProfile", baseDayProfile);
  }

  saveLatestProfile(value: DayProfile) {
    this.writeState("latestProfile", value);
  }

  getLatestDraft() {
    return this.readState<DiaryDraft>("latestDraft", baseDraft);
  }

  saveLatestDraft(value: DiaryDraft) {
    this.writeState("latestDraft", value);

    const now = new Date().toISOString();
    this.insertDraftBoxEntry({
      id: `draft-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
      preview: value.body.slice(0, 80),
      tone: value.tone,
      body: value.body
    });

    this.db.prepare(`
      DELETE FROM draft_box
      WHERE id NOT IN (
        SELECT id FROM draft_box
        ORDER BY updated_at DESC
        LIMIT 10
      )
    `).run();
  }

  updateLatestDraft(value: Partial<DiaryDraft>) {
    const nextDraft = {
      ...this.getLatestDraft(),
      ...value
    };
    this.writeState("latestDraft", nextDraft);
    return nextDraft;
  }

  listDraftBox() {
    const rows = this.db.prepare(`
      SELECT id, created_at, updated_at, preview, tone, body
      FROM draft_box
      ORDER BY updated_at DESC
    `).all() as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      id: String(row.id),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      preview: String(row.preview),
      tone: row.tone as DiaryDraft["tone"],
      body: String(row.body)
    }));
  }

  getDraftBoxEntry(id: string) {
    const row = this.db.prepare(`
      SELECT id, created_at, updated_at, preview, tone, body
      FROM draft_box
      WHERE id = ?
    `).get(id) as Record<string, unknown> | undefined;

    if (!row) {
      return null;
    }

    return {
      id: String(row.id),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      preview: String(row.preview),
      tone: row.tone as DiaryDraft["tone"],
      body: String(row.body)
    };
  }

  deleteDraftBoxEntry(id: string) {
    const entry = this.getDraftBoxEntry(id);
    if (!entry) {
      return null;
    }

    this.db.prepare("DELETE FROM draft_box WHERE id = ?").run(id);
    return entry;
  }

  getLatestRun() {
    return this.readState<PipelineRun | null>("latestRun", null);
  }

  saveLatestRun(value: PipelineRun) {
    this.writeState("latestRun", value);
  }

  listModelLogs() {
    const rows = this.db.prepare(`
      SELECT id, at, stage, model, system, prompt, raw_response, parsed_json, fallback_used, error
      FROM model_logs
      ORDER BY at DESC
      LIMIT 30
    `).all() as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      id: String(row.id),
      at: String(row.at),
      stage: row.stage as ModelInteractionLog["stage"],
      model: String(row.model),
      system: String(row.system),
      prompt: String(row.prompt),
      rawResponse: row.raw_response ? String(row.raw_response) : null,
      parsed: safeParseJson(row.parsed_json ? String(row.parsed_json) : null, null),
      fallbackUsed: Number(row.fallback_used) === 1,
      error: row.error ? String(row.error) : null
    }));
  }

  saveModelLog(log: ModelInteractionLog) {
    this.insertModelLog(log);
    this.db.prepare(`
      DELETE FROM model_logs
      WHERE id NOT IN (
        SELECT id FROM model_logs
        ORDER BY at DESC
        LIMIT 30
      )
    `).run();
    return log;
  }

  listDiaries() {
    const rows = this.db.prepare(`
      SELECT id, date, title, body, moods_json, topics_json, profile_json, shared_sentence
      FROM diaries
      ORDER BY created_at DESC
    `).all() as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      id: String(row.id),
      date: String(row.date),
      title: String(row.title),
      body: String(row.body),
      moods: safeParseJson(String(row.moods_json), []),
      topics: safeParseJson(String(row.topics_json), []),
      profile: safeParseJson(String(row.profile_json), baseDayProfile),
      sharedSentence: row.shared_sentence ? String(row.shared_sentence) : undefined
    })) as DiaryEntry[];
  }

  listDiariesByDate(date: string) {
    const rows = this.db.prepare(`
      SELECT id, date, title, body, moods_json, topics_json, profile_json, shared_sentence
      FROM diaries
      WHERE date = ?
      ORDER BY created_at DESC
    `).all(date) as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      id: String(row.id),
      date: String(row.date),
      title: String(row.title),
      body: String(row.body),
      moods: safeParseJson(String(row.moods_json), []),
      topics: safeParseJson(String(row.topics_json), []),
      profile: safeParseJson(String(row.profile_json), baseDayProfile),
      sharedSentence: row.shared_sentence ? String(row.shared_sentence) : undefined
    })) as DiaryEntry[];
  }

  getDiary(id: string) {
    return this.listDiaries().find((item) => item.id === id) ?? null;
  }

  saveDiary(entry: DiaryEntry) {
    this.insertDiary(entry, new Date().toISOString());
    return entry;
  }

  updateDiary(id: string, updates: DiaryUpdatePayload) {
    const current = this.getDiary(id);
    if (!current) {
      return null;
    }

    const next = {
      ...current,
      ...updates
    };

    const createdAt = this.db.prepare("SELECT created_at FROM diaries WHERE id = ?").get(id) as { created_at?: string } | undefined;
    this.insertDiary(next, createdAt?.created_at ?? new Date().toISOString());
    return next;
  }

  listResonancePosts() {
    const rows = this.db.prepare(`
      SELECT
        p.id,
        p.sentence,
        p.mood,
        p.topic,
        p.likes,
        p.created_at,
        COUNT(r.id) AS replies
      FROM resonance_posts p
      LEFT JOIN resonance_replies r ON r.post_id = p.id
      GROUP BY p.id, p.sentence, p.mood, p.topic, p.likes, p.created_at
      ORDER BY p.created_at DESC
    `).all() as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      id: String(row.id),
      sentence: String(row.sentence),
      mood: row.mood as ResonancePost["mood"],
      topic: row.topic as ResonancePost["topic"],
      likes: Number(row.likes),
      replies: Number(row.replies)
    })) as ResonancePost[];
  }

  saveResonancePost(payload: ResonanceSharePayload) {
    const diary = payload.diaryId ? this.getDiary(payload.diaryId) : this.listDiaries()[0];
    const post: ResonancePost = {
      id: `res-${Date.now()}`,
      sentence: payload.sentence,
      mood: payload.mood ?? diary?.moods[0] ?? "平静",
      topic: payload.topic ?? diary?.topics[0] ?? "普通的一天",
      likes: 0,
      replies: 0
    };

    this.insertResonancePost(post, new Date().toISOString());
    return post;
  }

  likeResonancePost(id: string) {
    const existing = this.db.prepare("SELECT id FROM resonance_posts WHERE id = ?").get(id) as { id?: string } | undefined;
    if (!existing?.id) {
      return null;
    }
    this.db.prepare("UPDATE resonance_posts SET likes = likes + 1 WHERE id = ?").run(id);
    return this.listResonancePosts().find((item) => item.id === id) ?? null;
  }

  replyToResonancePost(id: string, message: string) {
    const existing = this.db.prepare("SELECT id FROM resonance_posts WHERE id = ?").get(id) as { id?: string } | undefined;
    if (!existing?.id) {
      return null;
    }
    this.db.prepare(`
      INSERT INTO resonance_replies (id, post_id, message, created_at)
      VALUES (?, ?, ?, ?)
    `).run(`reply-${Date.now()}`, id, message, new Date().toISOString());
    return this.listResonancePosts().find((item) => item.id === id) ?? null;
  }

  saveScheduleImport(items: string[]) {
    const record: ScheduleImportRecord = {
      id: `schedule-${Date.now()}`,
      importedAt: new Date().toISOString(),
      items
    };
    this.insertScheduleImport(record);
    return record;
  }

  getPrivacySettings() {
    return this.readState<PrivacySettings>("privacySettings", basePrivacy);
  }

  updatePrivacySettings(next: Partial<PrivacySettings>) {
    const merged = { ...this.getPrivacySettings(), ...next };
    this.writeState("privacySettings", merged);
    return merged;
  }

  getPreferences() {
    return this.readState<UserPreferences>("preferences", basePreferences);
  }

  updatePreferences(next: Partial<UserPreferences>) {
    const current = this.getPreferences();
    const merged = {
      ...current,
      ...next,
      recentFeedback: next.recentFeedback ?? current.recentFeedback
    };
    this.writeState("preferences", merged);
    return merged;
  }
}

export const repository = new MemoryRepository();
