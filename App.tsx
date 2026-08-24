import React, { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import { colors, radii, spacing } from "./src/theme";

const IS_WEB = Platform.OS === "web";

type Screen =
  | "welcome"
  | "today"
  | "schedule"
  | "add"
  | "profile"
  | "stats"
  | "preferences"
  | "draftBox"
  | "draft"
  | "feedback"
  | "diaries"
  | "detail"
  | "resonance"
  | "me"
  | "privacy"
  | "assistant";

type TabKey = "today" | "diaries" | "resonance" | "me";

type FeedbackLevel = "不太像" | "有一点像" | "很像";

type TodayResponse = {
  date: string;
  greeting: string;
  status: string;
  actions: string[];
  quickTodos: string[];
};

type DayProfileResponse = {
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

type DraftResponse = {
  title: string;
  subtitle: string;
  tone: string;
  body: string;
  sharedSentence: string;
  qualityNotes: string[];
};

type DiaryResponse = {
  id: string;
  date: string;
  title: string;
  body: string;
  moods: string[];
  topics: string[];
  profile: DayProfileResponse;
  sharedSentence?: string;
};

type ResonanceResponse = {
  id: string;
  sentence: string;
  mood: string;
  topic: string;
  likes: number;
  replies: number;
};

type PrivacyResponse = {
  sleep: boolean;
  activity: boolean;
  heartRate: boolean;
  location: boolean;
  calendar: boolean;
};

type DraftBoxResponse = {
  id: string;
  createdAt: string;
  updatedAt: string;
  preview: string;
  tone: string;
  body: string;
};

type UploadedImage = {
  file_id: string;
  name: string;
  url: string;
};

type ModelStatusResponse = {
  provider: string;
  model: string;
  endpoint: string;
  reachable: boolean;
  installed: boolean;
  respondedAt: string | null;
  error: string | null;
};

type PreferencesResponse = {
  preferredTone: string;
  styleNotes: string[];
  recentFeedback: Array<{
    at: string;
    accuracy?: string;
    note?: string;
    style: string[];
  }>;
};

type PipelineLatestResponse = {
  id: string;
  createdAt: string;
  rawContext: {
    active_input?: {
      feelings?: Array<{ label?: string | null }>;
      activities?: Array<{ label?: string | null }>;
      food?: Array<{ label?: string | null }>;
      key_fragments?: Array<{ label?: string | null }>;
      free_text?: string | null;
      image_inputs?: Array<{
        file_id?: string | null;
        caption?: string | null;
        user_note?: string | null;
      }>;
    };
  } | null;
  preprocessed: unknown;
  profile: DayProfileResponse | null;
  draft: DraftResponse | null;
};

type ReflectionDraftState = {
  profile: DayProfileResponse | null;
  rawContext: PipelineLatestResponse["rawContext"];
};

const API_BASE_URL = "http://127.0.0.1:3001";
const APP_TODAY = "2026-08-11";
const APP_TIMEZONE = "Asia/Shanghai";
const preferenceDimensions = ["环境描写", "抒情", "感悟", "简洁"] as const;

const moodOptions = ["平静", "疲惫", "焦虑", "开心", "孤独", "感激", "麻木", "被淹没", "还算高效"];
const topicOptions = ["学习", "工作", "朋友", "家人", "身体", "休息", "自我消化", "创作", "普通的一天"];
const eventOptions = ["小进展", "压力事件", "一段对话", "去了某地", "学到一点", "避开一件事", "没什么特别"];
const toneOptions = ["更温柔", "更简短", "更有反思感", "更像我"];
const styleFeedbackOptions = ["太夸张", "太平淡", "太长", "漏了重要细节", "不像我的语气", "这样就好"];
const resonanceCards = [
  { sentence: "今天没有完全撑住，但也没有真的倒下。", mood: "疲惫", topic: "工作" },
  { sentence: "原来把脑子里的雾写出来，心里真的会松一点。", mood: "平静", topic: "自我消化" },
  { sentence: "和朋友聊了十分钟，情绪像被轻轻接住。", mood: "感激", topic: "朋友" }
];
const feelingChoices = [
  { emoji: "🙂", label: "平静" },
  { emoji: "😄", label: "开心" },
  { emoji: "😮‍💨", label: "疲惫" },
  { emoji: "😰", label: "焦虑" },
  { emoji: "😶", label: "空落" }
];
const activityChoices = [
  { emoji: "📘", label: "学习" },
  { emoji: "💼", label: "工作" },
  { emoji: "🚶", label: "走路" },
  { emoji: "🏃", label: "运动" },
  { emoji: "🛏️", label: "休息" }
];
const foodChoices = [
  { emoji: "☕", label: "咖啡" },
  { emoji: "🍚", label: "正餐" },
  { emoji: "🍰", label: "甜食" },
  { emoji: "🥡", label: "外卖" },
  { emoji: "🚫", label: "没怎么吃" }
];
const fragmentChoices = [
  { emoji: "💬", label: "一段对话" },
  { emoji: "🌱", label: "小进展" },
  { emoji: "⚡", label: "压力事件" },
  { emoji: "🌙", label: "突然安静" }
];
const diaryFilters = ["全部", "本周"];
const resonanceFilters = ["全部", "学习", "情绪", "压力", "生活"];
const assistantFaqs = [
  { question: "本地生成是什么意思？", open: true },
  { question: "为什么需要睡眠数据？", open: false },
  { question: "如何让日记更像我？", open: false },
  { question: "如何删除数据？", open: false },
  { question: "如何安装本地模型？", open: false }
];
const assistantAnswers: Record<string, string> = {
  "本地生成是什么意思？": "表示 Day Profile、草稿生成和草稿调整都优先走你本机上的模型，不需要把完整日记内容发到外部云端。",
  "为什么需要睡眠数据？": "睡眠数据只会被转成像“睡眠一般”“低能量”这样的抽象线索，用来辅助写作，不会直接把原始明细展示出来。",
  "如何让日记更像我？": "你可以在生成后点击“按建议调整”，或在反馈页补充“太长”“不像我的语气”等偏好，系统会记住最近的反馈。",
  "如何删除数据？": "当前原型数据保存在本地 `server/data/store.json`，后续可以再补一键清空入口。",
  "如何安装本地模型？": "你现在已经用 Ollama，本项目默认会连接 `gemma3:4b`，只要 Ollama 服务在运行，后端就会直接调用它。"
};
const scheduleItems = [
  { time: "09:30", title: "修改 proposal", status: "open", chips: ["日记线索", "导入日历"] },
  { time: "14:00", title: "整理前端逻辑", status: "open", chips: ["日记线索", "导入日历"] },
  { time: "19:30", title: "确认 Figma 页面", status: "done", chips: ["不作线索", "导入日历", "已完成"] },
  { time: "未设时间", title: "补写答辩备注", status: "open", chips: ["日记线索", "先加时间"] }
] as const;

const emptyToday: TodayResponse = {
  date: "",
  greeting: "晚上好，Xingni",
  status: "今天还没有记录",
  actions: [],
  quickTodos: []
};

function formatListDate(date: string) {
  const isoMatch = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${year}年${Number(month)}月${Number(day)}日`;
  }

  return date;
}

function formatDetailDate(date: string) {
  const isoMatch = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!isoMatch) {
    return date;
  }

  const [, year, month, day] = isoMatch;
  const parsed = new Date(`${year}-${month}-${day}T12:00:00+08:00`);
  const weekday = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][parsed.getDay()];
  return `${Number(month)}月${Number(day)}日 ${weekday}`;
}

function formatRelativeTime(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  const now = new Date();
  const sameDay = parsed.toDateString() === now.toDateString();
  if (sameDay) {
    return `今天 ${String(parsed.getHours()).padStart(2, "0")}:${String(parsed.getMinutes()).padStart(2, "0")}`;
  }

  return `${parsed.getMonth() + 1}月${parsed.getDate()}日`;
}

function formatMonthTitle(date: string) {
  const [year, month] = date.split("-");
  return `${year}年${Number(month)}月`;
}

function getPreferenceSummary(preferredTone?: string | null) {
  const summaryMap: Record<string, string> = {
    更温柔: "环境描写、抒情",
    更简短: "简洁",
    更有反思感: "感悟",
    更像我: "环境描写、感悟"
  };

  return preferredTone ? summaryMap[preferredTone] ?? "环境描写、感悟、简洁" : "环境描写、抒情、感悟、简洁";
}

function buildCalendarRows(date: string, diaryDates: Set<string>) {
  const [yearText, monthText, dayText] = date.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const today = Number(dayText);
  const firstDay = new Date(`${date}T12:00:00+08:00`);
  firstDay.setDate(1);
  const firstWeekday = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells = Array.from({ length: 42 }, (_, index) => {
    const dayNumber = index - firstWeekday + 1;
    if (dayNumber < 1 || dayNumber > daysInMonth) {
      return { day: "", marker: "", date: "" };
    }
    const isoDate = `${yearText}-${monthText}-${String(dayNumber).padStart(2, "0")}`;
    return {
      day: String(dayNumber),
      marker: isoDate === APP_TODAY ? "今" : diaryDates.has(isoDate) ? "•" : "",
      date: isoDate
    };
  });

  return Array.from({ length: 6 }, (_, rowIndex) => cells.slice(rowIndex * 7, rowIndex * 7 + 7)).filter((row) =>
    row.some((item) => item.day)
  );
}

function App() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [activeTab, setActiveTab] = useState<TabKey>("today");
  const [selectedMoods, setSelectedMoods] = useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [selectedFoods, setSelectedFoods] = useState<string[]>([]);
  const [energy, setEnergy] = useState(2);
  const [reflection, setReflection] = useState("");
  const [tone, setTone] = useState("更像我");
  const [accuracyFeedback, setAccuracyFeedback] = useState<FeedbackLevel>("有一点像");
  const [styleFeedback, setStyleFeedback] = useState<string[]>(["这样就好"]);
  const [privacy, setPrivacy] = useState({
    sleep: true,
    activity: true,
    heartRate: false,
    location: false,
    calendar: true
  });
  const [todayData, setTodayData] = useState<TodayResponse>(emptyToday);
  const [compiledProfile, setCompiledProfile] = useState<DayProfileResponse | null>(null);
  const [draft, setDraft] = useState<DraftResponse | null>(null);
  const [diaries, setDiaries] = useState<DiaryResponse[]>([]);
  const [selectedDiary, setSelectedDiary] = useState<DiaryResponse | null>(null);
  const [resonanceFeed, setResonanceFeed] = useState<ResonanceResponse[]>([]);
  const [draftBoxEntries, setDraftBoxEntries] = useState<DraftBoxResponse[]>([]);
  const [modelStatus, setModelStatus] = useState<ModelStatusResponse | null>(null);
  const [latestReflectionState, setLatestReflectionState] = useState<ReflectionDraftState>({
    profile: null,
    rawContext: null
  });
  const [loadingMessage, setLoadingMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [detailProfileExpanded, setDetailProfileExpanded] = useState(true);
  const [selectedShareSentence, setSelectedShareSentence] = useState(0);
  const [draftAdjustment, setDraftAdjustment] = useState("");
  const [feedbackNote, setFeedbackNote] = useState("");
  const [assistantItems, setAssistantItems] = useState(assistantFaqs);
  const [assistantQuestion, setAssistantQuestion] = useState("");
  const [isEditingDiary, setIsEditingDiary] = useState(false);
  const [editedDiaryTitle, setEditedDiaryTitle] = useState("");
  const [editedDiaryBody, setEditedDiaryBody] = useState("");
  const [resonanceFilter, setResonanceFilter] = useState("全部");
  const [preferences, setPreferences] = useState<PreferencesResponse | null>(null);
  const [preferenceScores, setPreferenceScores] = useState({
    环境描写: 3,
    抒情: 3,
    感悟: 3,
    简洁: 3,
  });
  const [preferenceNote, setPreferenceNote] = useState("");
  const [scheduleQuickInput, setScheduleQuickInput] = useState("");
  const [showScheduleQuickInput, setShowScheduleQuickInput] = useState(false);
  const [customMoodInput, setCustomMoodInput] = useState("");
  const [showCustomMoodInput, setShowCustomMoodInput] = useState(false);
  const [customTopicInput, setCustomTopicInput] = useState("");
  const [showCustomTopicInput, setShowCustomTopicInput] = useState(false);
  const [customFoodInput, setCustomFoodInput] = useState("");
  const [showCustomFoodInput, setShowCustomFoodInput] = useState(false);
  const [customEventInput, setCustomEventInput] = useState("");
  const [showCustomEventInput, setShowCustomEventInput] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [draftBoxBackScreen, setDraftBoxBackScreen] = useState<"diaries" | "me">("diaries");
  const [draftBackScreen, setDraftBackScreen] = useState<"profile" | "draftBox">("profile");
  const [activeDraftBoxId, setActiveDraftBoxId] = useState<string | null>(null);
  const [assistantAnswer, setAssistantAnswer] = useState("");
  const recommendedClues = useMemo(() => {
    const clues = [
      privacy.sleep ? (energy <= 2 ? "低能量" : "睡眠一般") : "",
      selectedEvents.includes("压力事件") ? "有压力感" : "",
      selectedEvents.includes("小进展") ? "仍有推进" : "",
      "节奏被打断"
    ].filter(Boolean);
    return Array.from(new Set(clues));
  }, [privacy.sleep, energy, selectedEvents]);

  const generatedDiary = draft?.body ?? "";
  const renderedDiaries = diaries;
  const displayDateTitle = todayData.date || "今天";
  const shareSentenceOptions = useMemo(() => {
    const body = selectedDiary?.body || generatedDiary;
    const parts = body
      .split("。")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 3)
      .map((item) => `${item}。`);

    return parts;
  }, [generatedDiary, selectedDiary]);
  const renderedDraftBoxEntries = draftBoxEntries;
  const filteredResonanceFeed = resonanceFeed.filter((item) => {
    if (resonanceFilter === "全部") {
      return true;
    }
    return item.topic.includes(resonanceFilter) || item.mood.includes(resonanceFilter) || item.sentence.includes(resonanceFilter);
  });
  const detailProfile = selectedDiary?.profile ?? compiledProfile ?? latestReflectionState.profile;
  const detailMoodSummary = detailProfile?.explicit_feelings.join(" · ") ?? "";
  const detailTopicSummary =
    selectedDiary?.topics.join(" · ") ||
    detailProfile?.events.slice(0, 4).join(" · ") ||
    "";
  const detailProfileSections = [
    { title: "今天的感觉", rows: detailProfile?.explicit_feelings ?? [] },
    { title: "今天做了什么", rows: detailProfile?.events ?? [] },
    { title: "吃了点什么", rows: detailProfile?.food ?? [] },
    { title: "身体状态", rows: detailProfile?.body_state ?? [] },
    { title: "心理状态", rows: detailProfile?.interpreted_mental_state ?? [] },
    { title: "一天节奏", rows: detailProfile?.daily_rhythm ?? [] }
  ].filter((section) => section.rows.length > 0);
  const diaryDates = new Set(diaries.map((item) => item.date));
  const totalDiaryDays = diaryDates.size;
  const statsTopicCounts = diaries.reduce<Record<string, number>>((counts, item) => {
    item.topics.forEach((topic) => {
      counts[topic] = (counts[topic] ?? 0) + 1;
    });
    return counts;
  }, {});
  const statsMoodCounts = diaries.reduce<Record<string, number>>((counts, item) => {
    item.moods.forEach((mood) => {
      counts[mood] = (counts[mood] ?? 0) + 1;
    });
    return counts;
  }, {});
  const topTopics = Object.entries(statsTopicCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const topMoods = Object.entries(statsMoodCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const calendarRows = useMemo(() => buildCalendarRows(APP_TODAY, diaryDates), [diaryDates]);

  useEffect(() => {
    setSelectedShareSentence(0);
  }, [shareSentenceOptions]);

  useEffect(() => {
    setEditedDiaryTitle(selectedDiary?.title ?? "");
    setEditedDiaryBody(selectedDiary?.body ?? "");
    setIsEditingDiary(false);
  }, [selectedDiary]);

  async function apiRequest<T>(path: string, options?: RequestInit) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers ?? {})
      },
      ...options
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || `Request failed: ${response.status}`);
    }

    return (await response.json()) as T;
  }

  function addCustomValue(value: string, selected: string[], setter: (next: string[]) => void, clear: () => void) {
    const nextValue = value.trim();
    if (!nextValue) {
      return;
    }
    if (!selected.includes(nextValue)) {
      setter([...selected, nextValue]);
    }
    clear();
  }

  async function openDiaryByDate(date: string) {
    try {
      setErrorMessage("");
      const matched = await apiRequest<DiaryResponse[]>(`/api/diaries?date=${encodeURIComponent(date)}`);
      if (matched.length) {
        openDiaryDetail(matched[0]);
        return;
      }
      setErrorMessage(`${date} 还没有保存的日记。`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "读取当天日记失败");
    }
  }

  async function handleImageUpload() {
    if (!IS_WEB || typeof document === "undefined") {
      setErrorMessage("当前先支持网页端选择本地图片。");
      return;
    }

    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = true;
    input.onchange = async () => {
      const files = Array.from(input.files ?? []);
      if (!files.length) {
        return;
      }

      try {
        setLoadingMessage("正在上传图片...");
        setErrorMessage("");
        const uploaded = await Promise.all(
          files.map(
            (file) =>
              new Promise<UploadedImage>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = async () => {
                  try {
                    const saved = await apiRequest<UploadedImage>("/api/media/images", {
                      method: "POST",
                      body: JSON.stringify({
                        filename: file.name,
                        mimeType: file.type,
                        base64: String(reader.result ?? "")
                      })
                    });
                    resolve(saved);
                  } catch (error) {
                    reject(error);
                  }
                };
                reader.onerror = () => reject(new Error(`读取图片失败：${file.name}`));
                reader.readAsDataURL(file);
              })
          )
        );
        setUploadedImages((current) => [...current, ...uploaded]);
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : "图片上传失败");
      } finally {
        setLoadingMessage("");
      }
    };
    input.click();
  }

  async function handleAskAssistant() {
    if (!assistantQuestion.trim()) {
      setErrorMessage("先输入一个问题。");
      return;
    }

    try {
      setLoadingMessage("正在询问本地助手...");
      setErrorMessage("");
      const result = await apiRequest<{ answer: string }>("/api/assistant/ask", {
        method: "POST",
        body: JSON.stringify({ question: assistantQuestion.trim() })
      });
      setAssistantAnswer(result.answer);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "助手回答失败");
    } finally {
      setLoadingMessage("");
    }
  }

  async function handleLikeResonance(id: string) {
    try {
      const updated = await apiRequest<ResonanceResponse>(`/api/resonance/${id}/like`, {
        method: "POST"
      });
      setResonanceFeed((current) => current.map((item) => (item.id === id ? updated : item)));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "共鸣失败");
    }
  }

  async function handleReplyResonance(id: string) {
    const message = typeof window !== "undefined" ? window.prompt("写一句轻声回应")?.trim() ?? "" : "";
    if (!message) {
      return;
    }

    try {
      const updated = await apiRequest<ResonanceResponse>(`/api/resonance/${id}/reply`, {
        method: "POST",
        body: JSON.stringify({ message })
      });
      setResonanceFeed((current) => current.map((item) => (item.id === id ? updated : item)));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "回应失败");
    }
  }

  async function handleSavePreferences() {
    const nextTone =
      Object.entries(preferenceScores).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "感悟";
    const toneMap: Record<string, string> = {
      环境描写: "更温柔",
      抒情: "更温柔",
      感悟: "更有反思感",
      简洁: "更简短",
      反思: "更有反思感"
    };
    const styleNotes = preferenceNote
      .split(/[，,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      setLoadingMessage("正在保存写作偏好...");
      setErrorMessage("");
      const saved = await apiRequest<PreferencesResponse>("/api/preferences", {
        method: "PUT",
        body: JSON.stringify({
          preferredTone: toneMap[nextTone],
          styleNotes
        })
      });
      setPreferences(saved);
      setTone(saved.preferredTone);
      setScreen("me");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "保存偏好失败");
    } finally {
      setLoadingMessage("");
    }
  }

  function buildRawDayContext() {
    return {
      date: APP_TODAY,
      timezone: APP_TIMEZONE,
      active_input: {
        feelings: selectedMoods.map((label) => ({
          emoji: null,
          label,
          category: "feeling",
          source: "preset",
          user_text: null
        })),
        activities: selectedTopics.map((label) => ({
          emoji: null,
          label,
          category: "activity",
          source: "preset",
          user_text: null
        })),
        food: selectedFoods.map((label) => ({
          emoji: null,
          label,
          category: "food",
          source: "preset",
          user_text: null
        })),
        key_fragments: selectedEvents.map((label) => ({
          emoji: null,
          label,
          category: "key_fragment",
          source: "preset",
          user_text: null
        })),
        free_text: reflection,
        image_inputs: uploadedImages.map((item) => ({
          file_id: item.file_id,
          caption: item.name,
          user_note: null
        })),
        audio_inputs: []
      },
      passive_data: {
        sleep: {
          enabled: privacy.sleep,
          duration_minutes: 380,
          quality_score: energy <= 2 ? 68 : 76,
          sleep_start: "01:20",
          sleep_end: "07:40",
          stability_score: 72,
          source: "wearable_or_health_app"
        },
        activity: {
          enabled: privacy.activity,
          steps: 6420,
          active_minutes: 38,
          exercise_records: [],
          source: "wearable_or_health_app"
        },
        stress: {
          enabled: true,
          stress_score: energy <= 2 ? 72 : 55,
          average_heart_rate: 88,
          high_stress_periods: [{ start: "14:00", end: "16:00" }],
          source: "wearable_or_health_app"
        },
        calendar: {
          enabled: privacy.calendar,
          events: todayData.quickTodos.map((title, index) => ({
            title,
            time: index === 0 ? "09:30" : "14:00",
            status: "completed",
            source: "calendar"
          })),
          summary: {
            event_count: todayData.quickTodos.length,
            estimated_meeting_or_task_time: "about_2h"
          }
        }
      },
      system_context: {
        generated_clues_from_ui: [
          energy <= 2 ? "低能量" : "能量一般",
          privacy.sleep ? "睡眠一般" : "没有睡眠授权",
          selectedEvents.includes("压力事件") ? "有压力感" : "节奏尚可",
          selectedEvents.includes("小进展") ? "仍有推进" : "在慢慢处理事情"
        ],
        draft_status: "new_generation",
        language: "zh-CN"
      },
      user_preferences: {
        diary_style: {
          tone,
          avoid: styleFeedback.length ? styleFeedback : null
        }
      }
    };
  }

  async function hydrateAppData() {
    try {
      setLoadingMessage("正在同步后端数据...");
      setErrorMessage("");
      const [today, diaryItems, resonanceItems, privacySettings, draftItems, currentModelStatus, latestPipeline, nextPreferences] = await Promise.all([
        apiRequest<TodayResponse>("/api/today"),
        apiRequest<DiaryResponse[]>("/api/diaries"),
        apiRequest<ResonanceResponse[]>("/api/resonance"),
        apiRequest<PrivacyResponse>("/api/privacy"),
        apiRequest<DraftBoxResponse[]>("/api/drafts/box"),
        apiRequest<ModelStatusResponse>("/api/system/model/status"),
        apiRequest<PipelineLatestResponse | null>("/api/pipeline/latest"),
        apiRequest<PreferencesResponse>("/api/preferences")
      ]);
      setTodayData(today);
      setDiaries(diaryItems);
      setSelectedDiary(diaryItems[0] ?? null);
      setResonanceFeed(resonanceItems);
      setPrivacy(privacySettings);
      setDraftBoxEntries(draftItems);
      setModelStatus(currentModelStatus);
      setPreferences(nextPreferences);
      setPreferenceNote(nextPreferences.styleNotes.join("，"));
      setPreferenceScores({
        环境描写: nextPreferences.preferredTone === "更温柔" ? 5 : 3,
        抒情: nextPreferences.preferredTone === "更温柔" ? 4 : 3,
        感悟: nextPreferences.preferredTone === "更有反思感" ? 5 : 3,
        简洁: nextPreferences.preferredTone === "更简短" ? 5 : 3,
      });
      setLatestReflectionState({
        profile: latestPipeline?.profile ?? null,
        rawContext: latestPipeline?.rawContext ?? null
      });
      setUploadedImages(
        (latestPipeline?.rawContext?.active_input?.image_inputs ?? [])
          .filter((item) => item.file_id)
          .map((item) => ({
            file_id: item.file_id ?? "",
            name: item.caption ?? item.file_id ?? "image",
            url: item.file_id ? `${API_BASE_URL}/uploads/${item.file_id}` : ""
          }))
      );
      if (latestPipeline?.profile) {
        setCompiledProfile(latestPipeline.profile);
      }
      if (latestPipeline?.draft) {
        setDraft(latestPipeline.draft);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "同步后端失败");
    } finally {
      setLoadingMessage("");
    }
  }

  async function handleEnterApp() {
    setActiveTab("today");
    setScreen("today");
    await hydrateAppData();
  }

  async function handleSaveReflection() {
    try {
      setLoadingMessage("正在保存今天的线索...");
      setErrorMessage("");
      const rawContext = buildRawDayContext();
      await apiRequest<{ ok: true }>("/api/reflections/save", {
        method: "POST",
        body: JSON.stringify(rawContext)
      });
      setLatestReflectionState({
        profile: null,
        rawContext
      });
      setCompiledProfile(null);
      setDraft(null);
      setActiveTab("today");
      setScreen("profile");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "提交线索失败");
    } finally {
      setLoadingMessage("");
    }
  }

  async function syncCurrentReflection() {
    const rawContext = buildRawDayContext();
    await apiRequest<{ ok: true }>("/api/reflections/save", {
      method: "POST",
      body: JSON.stringify(rawContext)
    });
    setLatestReflectionState({
        profile: null,
        rawContext
    });
    setCompiledProfile(null);
  }

  async function handleGenerateDraft(nextTone?: string, syncSelections = false) {
    try {
      setLoadingMessage(syncSelections ? "正在同步你的选择并生成草稿..." : "正在生成日记草稿...");
      setErrorMessage("");
      if (syncSelections) {
        await syncCurrentReflection();
      }
      const draftResponse = await apiRequest<DraftResponse>("/api/drafts", {
        method: "POST",
        body: JSON.stringify({ tone: nextTone ?? tone })
      });
      setDraft(draftResponse);
      setActiveDraftBoxId(null);
      setDraftBackScreen("profile");
      setActiveTab("today");
      setScreen("draft");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "生成草稿失败");
    } finally {
      setLoadingMessage("");
    }
  }

  async function handleSaveDiary() {
    try {
      setLoadingMessage("正在保存日记...");
      setErrorMessage("");
      const result = await apiRequest<{ saved: DiaryResponse }>("/api/diaries", {
        method: "POST",
        body: JSON.stringify({
          accuracy: accuracyFeedback,
          style: styleFeedback,
          note: feedbackNote.trim() || undefined,
          preferredTone: tone,
          draftBoxId: activeDraftBoxId ?? undefined
        })
      });
      setSelectedDiary(result.saved);
      setDiaries((current) => [result.saved, ...current]);
      if (activeDraftBoxId) {
        setDraftBoxEntries((current) => current.filter((item) => item.id !== activeDraftBoxId));
      }
      setActiveDraftBoxId(null);
      setActiveTab("diaries");
      setScreen("detail");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "保存日记失败");
    } finally {
      setLoadingMessage("");
    }
  }

  async function handleAdjustDraft() {
    if (!draftAdjustment.trim()) {
      setErrorMessage("先写下你想调整的方向。");
      return;
    }

    try {
      setLoadingMessage("正在按你的要求调整草稿...");
      setErrorMessage("");
      const nextDraft = await apiRequest<DraftResponse>("/api/drafts/adjust", {
        method: "POST",
        body: JSON.stringify({
          instruction: draftAdjustment.trim(),
          tone
        })
      });
      setDraft(nextDraft);
      setDraftAdjustment("");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "调整草稿失败");
    } finally {
      setLoadingMessage("");
    }
  }

  async function handleSaveDiaryEdits() {
    if (!selectedDiary) {
      return;
    }

    try {
      setLoadingMessage("正在保存修改...");
      setErrorMessage("");
      const updated = await apiRequest<DiaryResponse>(`/api/diaries/${selectedDiary.id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: editedDiaryTitle.trim(),
          body: editedDiaryBody.trim(),
          sharedSentence: shareSentenceOptions[selectedShareSentence]
        })
      });
      setSelectedDiary(updated);
      setDiaries((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setIsEditingDiary(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "保存修改失败");
    } finally {
      setLoadingMessage("");
    }
  }

  async function handleShareToResonance() {
    const sentence = shareSentenceOptions[selectedShareSentence];
    if (!sentence) {
      return;
    }

    try {
      setLoadingMessage("正在分享到共鸣...");
      setErrorMessage("");
      await apiRequest<ResonanceResponse>("/api/resonance", {
        method: "POST",
        body: JSON.stringify({
          diaryId: selectedDiary?.id,
          sentence
        })
      });
      const latestFeed = await apiRequest<ResonanceResponse[]>("/api/resonance");
      setResonanceFeed(latestFeed);
      setActiveTab("resonance");
      setScreen("resonance");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "分享到共鸣失败");
    } finally {
      setLoadingMessage("");
    }
  }

  async function handleImportSchedule() {
    try {
      setLoadingMessage("正在导入到手机日历...");
      setErrorMessage("");
      await apiRequest("/api/schedule/import", {
        method: "POST",
        body: JSON.stringify({
          items: scheduleItems.map((item) => item.title)
        })
      });
      setErrorMessage("已记录导入动作，后续可以接手机日历能力。");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "导入日程失败");
    } finally {
      setLoadingMessage("");
    }
  }

  async function handlePrivacyUpdate(key: keyof PrivacyResponse, value: boolean) {
    const next = { ...privacy, [key]: value };
    setPrivacy(next);
    try {
      await apiRequest<PrivacyResponse>("/api/privacy", {
        method: "PUT",
        body: JSON.stringify({ [key]: value })
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "更新隐私设置失败");
    }
  }

  useEffect(() => {
    if (screen !== "welcome") {
      void hydrateAppData();
    }
  }, []);

  const goTab = (tab: TabKey) => {
    setActiveTab(tab);
    if (tab === "today") setScreen("today");
    if (tab === "diaries") setScreen("diaries");
    if (tab === "resonance") setScreen("resonance");
    if (tab === "me") setScreen("me");
  };

  const openDraftBox = (from: "diaries" | "me") => {
    setDraftBoxBackScreen(from);
    setScreen("draftBox");
  };

  const openDiaryDetail = (item: DiaryResponse) => {
    setSelectedDiary(item);
    setActiveTab("diaries");
    setDetailProfileExpanded(true);
    setScreen("detail");
  };

  const openDraftFromBox = (item: DraftBoxResponse) => {
    setDraft({
      title: "今日日记草稿",
      subtitle: "来自草稿箱",
      tone: item.tone,
      body: item.body,
      sharedSentence: item.preview,
      qualityNotes: []
    });
    setTone(item.tone);
    setActiveDraftBoxId(item.id);
    setDraftBackScreen("draftBox");
    setScreen("draft");
  };

  const toggleItem = (value: string, selected: string[], setter: (next: string[]) => void) => {
    setter(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  };

  const toggleStyleFeedback = (value: string) => {
    setStyleFeedback((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );
  };

  const toggleAssistantItem = (question: string) => {
    setAssistantItems((current) =>
      current.map((item) =>
        item.question === question ? { ...item, open: !item.open } : item
      )
    );
  };

  const BottomTabs = () => (
    <View style={styles.bottomNav}>
      <TabItem label="今日" active={activeTab === "today"} onPress={() => goTab("today")} />
      <TabItem label="日记" active={activeTab === "diaries"} onPress={() => goTab("diaries")} />
      <TabItem label="共鸣" active={activeTab === "resonance"} onPress={() => goTab("resonance")} />
      <TabItem label="我的" active={activeTab === "me"} onPress={() => goTab("me")} />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      {screen === "welcome" ? (
        <WelcomeScreen onStart={handleEnterApp} />
      ) : (
        <View style={styles.phoneShell}>
          {loadingMessage ? (
            <View style={styles.loadingBanner}>
              <Text style={styles.loadingBannerText}>{loadingMessage}</Text>
            </View>
          ) : null}
          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          ) : null}
          {screen === "today" && (
            <ScreenLayout bottomTabs={<BottomTabs />}>
              <Header eyebrow={todayData.greeting} title={displayDateTitle} />
              <Card style={styles.todayStatusCard}>
                <Text style={styles.cardTitle}>今天</Text>
                <Text style={styles.bodyText}>{todayData.status}</Text>
                <View style={styles.row}>
                  <SecondaryButton
                    label="查看日记"
                    onPress={() => {
                      if (renderedDiaries[0]) {
                        openDiaryDetail(renderedDiaries[0]);
                      } else {
                        setScreen("diaries");
                      }
                    }}
                    half
                    compact
                  />
                  <SecondaryButton label="继续编辑" onPress={() => setScreen("add")} half compact />
                </View>
              </Card>
              <PrimaryButton label="开始记录今天" onPress={() => setScreen("add")} />
              <Card>
                <Text style={styles.cardTitle}>{formatMonthTitle(APP_TODAY)}</Text>
                <View style={styles.weekRow}>
                  {["一", "二", "三", "四", "五", "六", "日"].map((day) => (
                    <Text key={day} style={styles.weekLabel}>
                      {day}
                    </Text>
                  ))}
                </View>
                {calendarRows.map((row, rowIndex) => (
                  <View key={String(rowIndex)} style={styles.calendarRow}>
                    {row.map((item, itemIndex) => {
                      const isToday = item.date === APP_TODAY;
                      const cellDate = item.date;
                      const hasDiary = cellDate ? diaryDates.has(cellDate) : false;
                      return (
                        <Pressable
                          key={`${item.day || "blank"}-${rowIndex}-${itemIndex}`}
                          style={[styles.dateCell, isToday && styles.dateCellActive, hasDiary && styles.dateCellLinked]}
                          disabled={!cellDate}
                          onPress={() => {
                            if (cellDate) {
                              openDiaryByDate(cellDate);
                            }
                          }}
                        >
                          <Text style={[styles.dateNumber, !item.day && styles.blankDateText]}>{item.day || " "}</Text>
                          <Text style={[styles.dateMarker, !item.marker && styles.blankDateText]}>{item.marker || " "}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </Card>
              <Card style={styles.scheduleCard}>
                <View style={[styles.row, styles.spaceBetween]}>
                  <Text style={styles.cardTitle}>日程与待办</Text>
                  <View style={styles.scheduleActions}>
                    <Pressable style={styles.quickAddButton} onPress={() => setShowScheduleQuickInput((current) => !current)}>
                      <Text style={styles.quickAddButtonText}>+</Text>
                    </Pressable>
                    <Pressable onPress={() => setScreen("schedule")}>
                      <Text style={styles.metaText}>查看全部 {Math.max(todayData.quickTodos.length, 5)} 项</Text>
                    </Pressable>
                  </View>
                </View>
                {todayData.quickTodos.length ? (
                  todayData.quickTodos.map((item) => (
                    <Text key={item} style={styles.listText}>
                      ○ {item}
                    </Text>
                  ))
                ) : (
                  <Text style={styles.metaText}>还没有同步到今天的日程。</Text>
                )}
                {showScheduleQuickInput ? (
                  <View style={styles.inlineInputRow}>
                    <TextInput
                      value={scheduleQuickInput}
                      onChangeText={setScheduleQuickInput}
                      placeholder="添加一条待办"
                      placeholderTextColor="#8F7D75"
                      style={styles.inlineInput}
                    />
                    <SecondaryButton
                      label="添加"
                      compact
                      onPress={() => {
                        const next = scheduleQuickInput.trim();
                        if (!next) {
                          return;
                        }
                        setTodayData((current) => ({
                          ...current,
                          quickTodos: [...current.quickTodos, next]
                        }));
                        setScheduleQuickInput("");
                        setShowScheduleQuickInput(false);
                      }}
                    />
                  </View>
                ) : null}
              </Card>
            </ScreenLayout>
          )}

          {screen === "schedule" && (
            <ScreenLayout>
              <View style={styles.backPillWrap}>
                <Pressable style={styles.backPill} onPress={() => setScreen("today")}>
                  <Text style={styles.backPillText}>返回</Text>
                </Pressable>
              </View>
              <Header eyebrow="" title={formatDetailDate(APP_TODAY)} />
              <Text style={styles.subtitle}>日程与待办</Text>
              <Card style={styles.scheduleDetailCard}>
                <View style={[styles.row, styles.spaceBetween]}>
                  <Text style={styles.cardTitle}>今天的日程</Text>
                  <Text style={styles.scheduleHint}>选中后统一导入</Text>
                </View>
                {scheduleItems.map((item) => (
                  <View key={`${item.time}-${item.title}`} style={styles.scheduleDetailRow}>
                    <Text style={[styles.scheduleTime, item.time === "未设时间" && styles.scheduleTimeMuted]}>{item.time}</Text>
                    <View style={styles.scheduleDetailItem}>
                      <View style={styles.scheduleDetailTop}>
                        <View style={[styles.statusCircle, item.status === "done" && styles.statusCircleDone]} />
                        <Text style={styles.scheduleDetailTitle}>{item.title}</Text>
                      </View>
                      <View style={styles.scheduleChipRow}>
                        {item.chips.map((chip) => (
                          <View
                            key={`${item.title}-${chip}`}
                            style={[
                              styles.scheduleChip,
                              (chip === "不作线索" || chip === "先加时间") && styles.scheduleChipMuted,
                              chip === "已完成" && styles.scheduleChipDone
                            ]}
                          >
                            <Text
                              style={[
                                styles.scheduleChipText,
                                (chip === "不作线索" || chip === "先加时间") && styles.scheduleChipTextMuted
                              ]}
                            >
                              {chip}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </View>
                ))}
              </Card>
              <Card style={styles.importActionCard}>
                <PrimaryButton label="确认导入到手机日历" onPress={() => void handleImportSchedule()} />
              </Card>
            </ScreenLayout>
          )}

          {screen === "add" && (
            <ScreenLayout bottomTabs={<BottomTabs />}>
              <TopBar title="今日数据与线索" onBack={() => setScreen("today")} />
              <Card style={styles.signalContainerCard}>
                <Text style={styles.cardTitle}>今日信号</Text>
                <View style={styles.signalGrid}>
                  <SignalStatCard label="睡眠" icon="月" value="68/100" meta="稳定性 72" />
                  <SignalStatCard label="活动" icon="步" value="6420" meta="38分钟" />
                  <SignalStatCard label="压力" icon="压" value="72/100" meta="高压 14:00–16:00" />
                  <SignalStatCard label="日程" icon="程" value={`${todayData.quickTodos.length || 3}个事件`} meta="连续会议 2h" />
                </View>
              </Card>
              <Card style={styles.clueCard}>
                <Text style={styles.cardTitle}>Moonote 推荐的今日线索</Text>
                <View style={styles.clueRows}>
                  <View style={styles.chipWrap}>
                    {recommendedClues.slice(0, 3).map((item, index) => (
                      <Pressable
                        key={item}
                        onPress={() => {
                          if (index === 0 && !selectedEvents.includes("小进展")) {
                            setSelectedEvents((current) => [...current, "小进展"]);
                          }
                        }}
                        style={[styles.figmaClueChip, index !== 2 && styles.figmaClueChipActive]}
                      >
                        <Text style={styles.figmaClueChipText}>{item}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={styles.chipWrap}>
                    {recommendedClues.slice(3).map((item) => (
                      <Pressable key={item} style={[styles.figmaClueChip, styles.figmaClueChipActive]}>
                        <Text style={styles.figmaClueChipText}>{item}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </Card>
              <Text style={styles.helperCaption}>这些线索来自今天的睡眠、活动、压力和日程信号。</Text>
              <SecondaryButton
                label="更多"
                onPress={() => {
                  setSelectedTopics((current) => Array.from(new Set([...current, "学习", "工作", "运动", "休息"])));
                  setSelectedEvents((current) => Array.from(new Set([...current, "压力事件", "小进展"])));
                }}
                narrow
              />
              <PrimaryButton label="确认今日线索" onPress={() => void handleSaveReflection()} />
            </ScreenLayout>
          )}

          {screen === "profile" && (
            <ScreenLayout>
              <View style={styles.profileTopBar}>
                <Pressable onPress={() => setScreen("add")}>
                  <Text style={styles.profileBackText}>返回</Text>
                </Pressable>
                <Pressable onPress={() => void handleGenerateDraft(undefined, true)}>
                  <Text style={styles.profileSkipText}>跳过</Text>
                </Pressable>
              </View>
              <Text style={styles.profileFigmaTitle}>补充一点今天</Text>
              <Card style={styles.profilePickerCard}>
                <Text style={styles.profilePickerTitle}>今天的感觉</Text>
                <View style={styles.profilePickerWrap}>
                  {feelingChoices.map((item) => (
                    <PickerChip
                      key={item.label}
                      emoji={item.emoji}
                      label={item.label}
                      active={selectedMoods.includes(item.label)}
                      onPress={() => toggleItem(item.label, selectedMoods, setSelectedMoods)}
                    />
                  ))}
                  <AddChip onPress={() => setShowCustomMoodInput((current) => !current)} />
                </View>
                {showCustomMoodInput ? (
                  <View style={styles.inlineInputRow}>
                    <TextInput
                      value={customMoodInput}
                      onChangeText={setCustomMoodInput}
                      placeholder="添加自定义心情"
                      placeholderTextColor="#8F7D75"
                      style={styles.inlineInput}
                    />
                    <SecondaryButton
                      label="添加"
                      compact
                      onPress={() => addCustomValue(customMoodInput, selectedMoods, setSelectedMoods, () => {
                        setCustomMoodInput("");
                        setShowCustomMoodInput(false);
                      })}
                    />
                  </View>
                ) : null}
              </Card>
              <Card style={styles.profilePickerCard}>
                <Text style={styles.profilePickerTitle}>今天做了什么</Text>
                <View style={styles.profilePickerWrap}>
                  {activityChoices.map((item) => (
                    <PickerChip
                      key={item.label}
                      emoji={item.emoji}
                      label={item.label}
                      active={selectedTopics.includes(item.label)}
                      onPress={() => toggleItem(item.label, selectedTopics, setSelectedTopics)}
                      compact
                    />
                  ))}
                  <AddChip onPress={() => setShowCustomTopicInput((current) => !current)} />
                </View>
                {showCustomTopicInput ? (
                  <View style={styles.inlineInputRow}>
                    <TextInput
                      value={customTopicInput}
                      onChangeText={setCustomTopicInput}
                      placeholder="添加自定义活动"
                      placeholderTextColor="#8F7D75"
                      style={styles.inlineInput}
                    />
                    <SecondaryButton
                      label="添加"
                      compact
                      onPress={() => addCustomValue(customTopicInput, selectedTopics, setSelectedTopics, () => {
                        setCustomTopicInput("");
                        setShowCustomTopicInput(false);
                      })}
                    />
                  </View>
                ) : null}
              </Card>
              <Card style={styles.profilePickerCard}>
                <Text style={styles.profilePickerTitle}>吃了点什么</Text>
                <View style={styles.profilePickerWrap}>
                  {foodChoices.map((item) => (
                    <PickerChip
                      key={item.label}
                      emoji={item.emoji}
                      label={item.label}
                      active={selectedFoods.includes(item.label)}
                      onPress={() => toggleItem(item.label, selectedFoods, setSelectedFoods)}
                      compact
                    />
                  ))}
                  <AddChip onPress={() => setShowCustomFoodInput((current) => !current)} />
                </View>
                {showCustomFoodInput ? (
                  <View style={styles.inlineInputRow}>
                    <TextInput
                      value={customFoodInput}
                      onChangeText={setCustomFoodInput}
                      placeholder="添加自定义吃喝"
                      placeholderTextColor="#8F7D75"
                      style={styles.inlineInput}
                    />
                    <SecondaryButton
                      label="添加"
                      compact
                      onPress={() => addCustomValue(customFoodInput, selectedFoods, setSelectedFoods, () => {
                        setCustomFoodInput("");
                        setShowCustomFoodInput(false);
                      })}
                    />
                  </View>
                ) : null}
              </Card>
              <Card style={styles.profilePickerCard}>
                <Text style={styles.profilePickerTitle}>关键片段</Text>
                <View style={styles.profilePickerWrap}>
                  {fragmentChoices.map((item) => (
                    <PickerChip
                      key={item.label}
                      emoji={item.emoji}
                      label={item.label}
                      active={selectedEvents.includes(item.label)}
                      onPress={() => toggleItem(item.label, selectedEvents, setSelectedEvents)}
                      compact
                    />
                  ))}
                  <AddChip onPress={() => setShowCustomEventInput((current) => !current)} />
                </View>
                {showCustomEventInput ? (
                  <View style={styles.inlineInputRow}>
                    <TextInput
                      value={customEventInput}
                      onChangeText={setCustomEventInput}
                      placeholder="添加自定义片段"
                      placeholderTextColor="#8F7D75"
                      style={styles.inlineInput}
                    />
                    <SecondaryButton
                      label="添加"
                      compact
                      onPress={() => addCustomValue(customEventInput, selectedEvents, setSelectedEvents, () => {
                        setCustomEventInput("");
                        setShowCustomEventInput(false);
                      })}
                    />
                  </View>
                ) : null}
              </Card>
              <Card style={styles.profileInputCard}>
                <Text style={styles.profilePickerTitle}>还有想补充的吗？</Text>
                <TextInput
                  value={reflection}
                  onChangeText={setReflection}
                  placeholder="一句话、关键词、碎碎念都可以"
                  placeholderTextColor="#8F7D75"
                  multiline
                  style={[styles.textArea, styles.profileInputTextArea]}
                />
              </Card>
              <View style={styles.mediaActionRow}>
                <SecondaryButton
                  label="🖼️ 添加图片"
                  compact
                  onPress={() => void handleImageUpload()}
                />
              </View>
              {uploadedImages.length ? (
                <Card style={styles.profilePickerCard}>
                  <Text style={styles.profilePickerTitle}>已添加图片</Text>
                  {uploadedImages.map((item) => (
                    <Text key={item.name} style={styles.metaText}>
                      {item.name}
                    </Text>
                  ))}
                </Card>
              ) : null}
              <PrimaryButton label="生成日记草稿" onPress={() => void handleGenerateDraft(undefined, true)} />
            </ScreenLayout>
          )}

          {screen === "draftBox" && (
            <ScreenLayout>
              <TopBar title="草稿箱" onBack={() => setScreen(draftBoxBackScreen)} />
              {renderedDraftBoxEntries.length ? (
                renderedDraftBoxEntries.map((item) => (
                  <Pressable key={item.id} onPress={() => openDraftFromBox(item)}>
                    <Card style={styles.draftBoxCard}>
                    <Text style={styles.draftBoxTime}>{formatRelativeTime(item.updatedAt)}</Text>
                    <Text style={styles.draftBoxPreview}>{item.preview}</Text>
                    <SecondaryButton label="继续编辑" onPress={() => openDraftFromBox(item)} />
                    </Card>
                  </Pressable>
                ))
              ) : (
                <Card style={styles.draftBoxCard}>
                  <Text style={styles.metaText}>草稿箱还是空的，先生成一篇新的日记草稿吧。</Text>
                </Card>
              )}
            </ScreenLayout>
          )}

          {screen === "draft" && (
            <ScreenLayout>
              <TopBar title="今日日记草稿" onBack={() => setScreen(draftBackScreen)} />
              <Card style={styles.draftCard}>
                <Text style={styles.diaryText}>
                  {generatedDiary || "这里还没有草稿内容，先完成今天的输入再生成。"}
                </Text>
              </Card>
              <Card style={styles.toneCard}>
                <Text style={styles.cardTitle}>想调整什么？</Text>
                <TextInput
                  value={draftAdjustment}
                  onChangeText={setDraftAdjustment}
                  placeholder="比如：更短一点、少一点感叹、更像我的语气"
                  placeholderTextColor="#8F7D75"
                  multiline
                  style={[styles.textArea, styles.draftAdjustInput]}
                />
                <Text style={styles.draftAdjustHint}>比如更短一点、少一点感叹</Text>
                <SecondaryButton
                  label="按建议调整"
                  onPress={() => void handleAdjustDraft()}
                  narrow
                />
              </Card>
              <PrimaryButton label="保存日记" onPress={() => setScreen("feedback")} />
            </ScreenLayout>
          )}

          {screen === "feedback" && (
            <ScreenLayout>
              <Header eyebrow="" title="这次生成怎么样？" />
              <Card style={styles.feedbackCard}>
                <Text style={styles.feedbackTitle}>这篇日记像你的状态吗？</Text>
                <ChipWrap
                  items={["不太像", "有一点像", "很像"]}
                  selected={[accuracyFeedback]}
                  singleSelect
                  onToggle={(value) => setAccuracyFeedback(value as FeedbackLevel)}
                />
              </Card>
              <Card style={styles.feedbackCard}>
                <Text style={styles.feedbackTitle}>如果你愿意，也可以补充一点</Text>
                <ChipWrap
                  items={["太总结", "太长", "不像我的语气", "漏了重要细节", "这样就好"]}
                  selected={styleFeedback}
                  onToggle={toggleStyleFeedback}
                />
              </Card>
              <Card style={styles.feedbackCard}>
                <Text style={styles.feedbackTitle}>想补充什么？</Text>
                <TextInput
                  value={feedbackNote}
                  onChangeText={setFeedbackNote}
                  placeholder="可以写写你希望 Moonote 更接近的语气，或者这次哪里不太对"
                  placeholderTextColor="#8F7D75"
                  multiline
                  style={[styles.textArea, styles.feedbackInputBox]}
                />
              </Card>
              <View style={styles.feedbackActionWrap}>
                <PrimaryButton label="提交反馈" onPress={() => void handleSaveDiary()} />
                <Pressable onPress={() => void handleSaveDiary()}>
                  <Text style={styles.skipText}>跳过</Text>
                </Pressable>
              </View>
            </ScreenLayout>
          )}

          {screen === "diaries" && (
            <ScreenLayout bottomTabs={<BottomTabs />}>
              <Header eyebrow="" title="我的日记" />
              <View style={styles.filterRow}>
                {diaryFilters.map((filter, index) => (
                  <FilterChip key={filter} label={filter} active={index === 0} />
                ))}
              </View>
              <Pressable style={styles.draftEntranceCard} onPress={() => openDraftBox("diaries")}>
                <Text style={styles.draftEntranceTitle}>草稿箱</Text>
                <Text style={styles.metaText}>最近 {renderedDraftBoxEntries.length} 条未整理草稿</Text>
              </Pressable>
              {renderedDiaries.length ? (
                renderedDiaries.map((item) => (
                  <Card key={item.id} style={styles.diaryListCard}>
                    <Text style={styles.diaryCardDate}>{formatListDate(item.date)}</Text>
                    <Text style={styles.diaryCardSubtitle}>{item.title}</Text>
                    <Text style={styles.diaryPreviewText}>{item.body}</Text>
                    <Pressable style={StyleSheet.absoluteFill} onPress={() => openDiaryDetail(item)} />
                  </Card>
                ))
              ) : (
                <Card style={styles.diaryListCard}>
                  <Text style={styles.metaText}>还没有保存过日记。</Text>
                </Card>
              )}
            </ScreenLayout>
          )}

          {screen === "detail" && (
            <ScreenLayout bottomTabs={<BottomTabs />}>
              <TopBar
                title={selectedDiary ? formatDetailDate(selectedDiary.date) : "5月18日 周一"}
                subtitle="今晚的完整日记 · Day Profile 展开"
                onBack={() => setScreen("diaries")}
              />
              <Card style={styles.detailSummaryCard}>
                <Text style={styles.cardTitle}>状态摘要</Text>
                {detailMoodSummary ? <Text style={styles.detailSummaryText}>{detailMoodSummary}</Text> : null}
                {detailTopicSummary ? <Text style={styles.detailSummaryText}>{detailTopicSummary}</Text> : null}
                {!detailMoodSummary && !detailTopicSummary ? (
                  <Text style={styles.metaText}>这里还没有可展示的摘要。</Text>
                ) : null}
              </Card>
              <Card style={styles.detailDiaryCard}>
                {isEditingDiary ? (
                  <>
                    <TextInput
                      value={editedDiaryTitle}
                      onChangeText={setEditedDiaryTitle}
                      placeholder="日记标题"
                      placeholderTextColor="#8F7D75"
                      style={[styles.textArea, styles.detailTitleInput]}
                    />
                    <TextInput
                      value={editedDiaryBody}
                      onChangeText={setEditedDiaryBody}
                      placeholder="日记正文"
                      placeholderTextColor="#8F7D75"
                      multiline
                      style={[styles.textArea, styles.detailBodyInput]}
                    />
                    <View style={styles.row}>
                      <SecondaryButton
                        label="取消"
                        half
                        compact
                        onPress={() => {
                          setEditedDiaryTitle(selectedDiary?.title ?? "");
                          setEditedDiaryBody(selectedDiary?.body ?? "");
                          setIsEditingDiary(false);
                        }}
                      />
                      <SecondaryButton label="保存修改" half compact onPress={() => void handleSaveDiaryEdits()} />
                    </View>
                  </>
                ) : (
                  <>
                    <Pressable onPress={() => setIsEditingDiary(true)}>
                      <Text style={styles.detailDiaryTitle}>{selectedDiary?.title || draft?.title || "这篇日记"}</Text>
                    </Pressable>
                    <Text style={styles.detailHint}>点击标题或正文进入编辑</Text>
                    <Pressable onPress={() => setIsEditingDiary(true)}>
                      <Text style={styles.detailDiaryBody}>{selectedDiary?.body || generatedDiary || "这里还没有正文。"}</Text>
                    </Pressable>
                    <SecondaryButton label="编辑这篇日记" onPress={() => setIsEditingDiary(true)} />
                  </>
                )}
                <Text style={styles.detailFootnote}>修改会直接保存到本地后端的数据文件里。</Text>
              </Card>
              <Card style={styles.detailProfileCard}>
                <View style={[styles.row, styles.spaceBetween]}>
                  <Text style={styles.cardTitle}>Day Profile</Text>
                  <Pressable onPress={() => setDetailProfileExpanded((current) => !current)}>
                    <Text style={styles.profileCollapseText}>{detailProfileExpanded ? "收起" : "展开"}</Text>
                  </Pressable>
                </View>
                <Text style={styles.detailProfileSummary}>
                  {detailProfile?.day_summary || "这里还没有生成 day profile。"}
                </Text>
                {detailProfileExpanded ? (
                  <>
                    <View style={styles.detailDivider} />
                    {detailProfileSections.length ? (
                      detailProfileSections.map((section) => (
                        <DetailMetricSection key={section.title} title={section.title} rows={section.rows} />
                      ))
                    ) : (
                      <Text style={styles.metaText}>这里还没有可展开的画像内容。</Text>
                    )}
                    {latestReflectionState.rawContext?.active_input?.free_text ? (
                      <DetailMetricSection
                        title="补充记录"
                        rows={[latestReflectionState.rawContext.active_input.free_text]}
                      />
                    ) : null}
                  </>
                ) : null}
              </Card>
              <View style={styles.detailActionsRow}>
                <SecondaryButton label="再次反思" onPress={() => setScreen("add")} half />
                <SecondaryButton label="分享一句" onPress={() => void handleShareToResonance()} half />
              </View>
              <Text style={styles.detailFootnote}>完整日记默认私密，仅分享你选择的一句话。</Text>
              <Card style={styles.shareCard}>
                <Text style={styles.shareTitle}>选择分享的一句</Text>
                {shareSentenceOptions.length ? (
                  shareSentenceOptions.map((sentence, index) => (
                    <Pressable
                      key={sentence}
                      onPress={() => setSelectedShareSentence(index)}
                      style={[styles.shareSentenceChip, index === selectedShareSentence && styles.shareSentenceChipActive]}
                    >
                      <Text style={styles.shareSentenceText}>{sentence}</Text>
                    </Pressable>
                  ))
                ) : (
                  <Text style={styles.metaText}>生成正文后，这里才会出现可分享的句子。</Text>
                )}
                <PrimaryButton
                  label="分享到共鸣"
                  onPress={() => void handleShareToResonance()}
                />
              </Card>
            </ScreenLayout>
          )}

          {screen === "resonance" && (
            <ScreenLayout bottomTabs={<BottomTabs />}>
              <Header eyebrow="" title="共鸣" />
              <View style={styles.filterRow}>
                {resonanceFilters.map((filter) => (
                  <FilterChip
                    key={filter}
                    label={filter}
                    active={resonanceFilter === filter}
                    small
                    onPress={() => setResonanceFilter(filter)}
                  />
                ))}
              </View>
              {filteredResonanceFeed.length ? (
                filteredResonanceFeed.map((item) => (
                  <Card key={item.id} style={styles.resonanceCard}>
                    <View style={[styles.row, styles.spaceBetween]}>
                      <Text style={styles.resonanceMeta}>{`匿名用户 · ${todayData.date || "今天"}`}</Text>
                      <Text style={styles.resonanceMore}>···</Text>
                    </View>
                    <Text style={styles.resonanceSentence}>{item.sentence}</Text>
                    <View style={styles.row}>
                      <MiniTag label={item.mood} />
                      <MiniTag label={item.topic} />
                    </View>
                    <View style={[styles.row, styles.spaceBetween]}>
                      <View style={styles.row}>
                        <Pressable onPress={() => void handleLikeResonance(item.id)}>
                          <Text style={styles.metaText}>{`共鸣 ${item.likes}`}</Text>
                        </Pressable>
                        <Pressable onPress={() => void handleReplyResonance(item.id)}>
                          <Text style={styles.metaText}>{`回复 ${item.replies}`}</Text>
                        </Pressable>
                      </View>
                      <Pressable onPress={() => void handleReplyResonance(item.id)}>
                        <Text style={styles.metaText}>轻声回应</Text>
                      </Pressable>
                    </View>
                  </Card>
                ))
              ) : (
                <Card style={styles.resonanceCard}>
                  <Text style={styles.metaText}>还没有共鸣内容，先分享一句再回来看看。</Text>
                </Card>
              )}
            </ScreenLayout>
          )}

          {screen === "me" && (
            <ScreenLayout bottomTabs={<BottomTabs />}>
              <Header eyebrow="" title="我的" />
              <Card style={styles.meHeroCard}>
                <View style={styles.meUserRow}>
                  <View style={styles.avatarWrap}>
                    <Text style={styles.avatarText}>X</Text>
                  </View>
                  <View>
                    <Text style={styles.cardTitle}>Xingni</Text>
                    <Text style={styles.metaText}>{`已经记录 ${totalDiaryDays} 天 · 共 ${diaries.length} 篇日记`}</Text>
                  </View>
                </View>
              </Card>
              <SectionTitle title="记录与草稿" />
              <Card style={styles.groupCard}>
                <MenuRow label="草稿箱" value="未完成的记录和草稿" onPress={() => openDraftBox("me")} chevron />
                <MenuRow label="日记统计" value="记录天数、日记数量与近期节奏" onPress={() => setScreen("stats")} chevron />
              </Card>
              <SectionTitle title="偏好与数据" />
              <Card style={styles.groupCard}>
                <MenuRow
                  label="写作偏好"
                  value={getPreferenceSummary(preferences?.preferredTone)}
                  onPress={() => setScreen("preferences")}
                  chevron
                />
                <MenuRow label="隐私与数据" value="管理睡眠、活动、心率、位置与日历数据" onPress={() => setScreen("privacy")} chevron />
                <MenuRow label="本地 AI" value="了解本地生成与模型设置" onPress={() => setScreen("assistant")} chevron />
              </Card>
              <SectionTitle title="帮助" />
              <Card style={styles.groupCard}>
                <MenuRow label="AI 助手" value="查看产品使用与数据相关问题" onPress={() => setScreen("assistant")} chevron />
              </Card>
            </ScreenLayout>
          )}

          {screen === "stats" && (
            <ScreenLayout bottomTabs={<BottomTabs />}>
              <TopBar title="日记统计" onBack={() => setScreen("me")} subtitle="记录天数、日记数量与近期节奏" />
              <View style={styles.statsGrid}>
                <Card style={styles.statsCard}>
                  <Text style={styles.metaText}>记录天数</Text>
                  <Text style={styles.statsValue}>{totalDiaryDays}</Text>
                </Card>
                <Card style={styles.statsCard}>
                  <Text style={styles.metaText}>日记数量</Text>
                  <Text style={styles.statsValue}>{diaries.length}</Text>
                </Card>
                <Card style={styles.statsCard}>
                  <Text style={styles.metaText}>草稿数量</Text>
                  <Text style={styles.statsValue}>{draftBoxEntries.length}</Text>
                </Card>
                <Card style={styles.statsCard}>
                  <Text style={styles.metaText}>近期节奏</Text>
                  <Text style={styles.statsMiniText}>{diaries.length >= 3 ? "持续记录中" : "刚开始积累"}</Text>
                </Card>
              </View>
              <Card style={styles.groupCard}>
                <Text style={styles.feedbackTitle}>高频主题</Text>
                {topTopics.length ? topTopics.map(([topic, count]) => (
                  <Text key={topic} style={styles.bodyText}>{`${topic} · ${count}`}</Text>
                )) : <Text style={styles.metaText}>还没有足够的数据。</Text>}
              </Card>
              <Card style={styles.groupCard}>
                <Text style={styles.feedbackTitle}>高频情绪</Text>
                {topMoods.length ? topMoods.map(([mood, count]) => (
                  <Text key={mood} style={styles.bodyText}>{`${mood} · ${count}`}</Text>
                )) : <Text style={styles.metaText}>还没有足够的数据。</Text>}
              </Card>
              <Card style={styles.groupCard}>
                <Text style={styles.feedbackTitle}>月历热力</Text>
                <View style={styles.statsCalendarWrap}>
                  {calendarRows.flat().map((item, index) => {
                    const date = item.date;
                    const active = date ? diaryDates.has(date) : false;
                    return (
                      <View key={`${item.day}-${index}`} style={[styles.statsCalendarCell, active && styles.statsCalendarCellActive]}>
                        <Text style={[styles.statsCalendarText, !item.day && styles.blankDateText]}>{item.day || " "}</Text>
                      </View>
                    );
                  })}
                </View>
              </Card>
            </ScreenLayout>
          )}

          {screen === "preferences" && (
            <ScreenLayout bottomTabs={<BottomTabs />}>
              <TopBar title="写作偏好" onBack={() => setScreen("me")} subtitle="几个维度 + 其他补充" />
              {preferenceDimensions.map((label) => (
                <Card key={label} style={styles.groupCard}>
                  <View style={[styles.row, styles.spaceBetween]}>
                    <Text style={styles.feedbackTitle}>{label}</Text>
                    <Text style={styles.metaText}>{`${preferenceScores[label]} / 5`}</Text>
                  </View>
                  <View style={styles.scoreRow}>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <Pressable
                        key={`${label}-${score}`}
                        style={[styles.scoreDot, preferenceScores[label] >= score && styles.scoreDotActive]}
                        onPress={() => setPreferenceScores((current) => ({ ...current, [label]: score }))}
                      >
                        <Text style={[styles.scoreDotText, preferenceScores[label] >= score && styles.scoreDotTextActive]}>{score}</Text>
                      </Pressable>
                    ))}
                  </View>
                </Card>
              ))}
              <Card style={styles.groupCard}>
                <Text style={styles.feedbackTitle}>其他补充</Text>
                <TextInput
                  value={preferenceNote}
                  onChangeText={setPreferenceNote}
                  placeholder="比如：少一点夸张、保留停顿感"
                  placeholderTextColor="#8F7D75"
                  multiline
                  style={[styles.textArea, styles.preferenceInput]}
                />
              </Card>
              <PrimaryButton label="保存偏好" onPress={() => void handleSavePreferences()} />
            </ScreenLayout>
          )}

          {screen === "privacy" && (
            <ScreenLayout bottomTabs={<BottomTabs />}>
              <Header eyebrow="未授权的数据不会参与生成" title="隐私与数据" />
              <Card style={styles.privacyInfoCard}>
                <Text style={styles.feedbackTitle}>Moonote 的原则</Text>
                <Text style={styles.feedbackNote}>优先使用抽象后的日常信号，而不是直接展示原始隐私数据。</Text>
              </Card>
              <Card style={styles.groupCard}>
                <Text style={styles.feedbackTitle}>数据来源</Text>
                <ToggleRow label="睡眠" value={privacy.sleep} onValueChange={(value) => void handlePrivacyUpdate("sleep", value)} />
                <ToggleRow label="步数与活动" value={privacy.activity} onValueChange={(value) => void handlePrivacyUpdate("activity", value)} />
                <ToggleRow label="心率" value={privacy.heartRate} onValueChange={(value) => void handlePrivacyUpdate("heartRate", value)} />
                <ToggleRow label="位置移动" value={privacy.location} onValueChange={(value) => void handlePrivacyUpdate("location", value)} />
                <ToggleRow label="日历事件" value={privacy.calendar} onValueChange={(value) => void handlePrivacyUpdate("calendar", value)} />
              </Card>
              <Card style={styles.privacyInfoCard}>
                <Text style={styles.feedbackTitle}>抽象信号说明</Text>
                <Text style={styles.feedbackNote}>例如“睡眠：较短”“压力：偏高”这类结果会用于生成，但不会在首页直接展示原始时长、具体位置轨迹或完整健康明细。</Text>
              </Card>
              <PrimaryButton label="保存设置" onPress={() => setScreen("me")} />
            </ScreenLayout>
          )}

          {screen === "assistant" && (
            <ScreenLayout bottomTabs={<BottomTabs />}>
              <TopBar title="AI 助手" onBack={() => setScreen("me")} subtitle="帮你理解 Moonote 的使用、数据和本地生成。" />
              <Card style={styles.privacyInfoCard}>
                <Text style={styles.feedbackTitle}>Moonote 小助手</Text>
                <Text style={styles.feedbackNote}>可以帮你了解本地生成、数据授权、写作偏好和数据删除。</Text>
              </Card>
              <SectionTitle title="常见问题" />
              {assistantItems.map((item) => (
                <Card key={item.question} style={styles.faqCard}>
                  <Pressable onPress={() => toggleAssistantItem(item.question)} style={styles.faqToggle}>
                    <View style={[styles.row, styles.spaceBetween]}>
                      <Text style={styles.faqQuestion}>{item.question}</Text>
                      <Text style={styles.faqIcon}>{item.open ? "－" : "＋"}</Text>
                    </View>
                  </Pressable>
                  {item.open ? <Text style={styles.feedbackNote}>{assistantAnswers[item.question]}</Text> : null}
                </Card>
              ))}
              <Card style={styles.privacyInfoCard}>
                <Text style={styles.feedbackTitle}>输入问题</Text>
                <TextInput
                  value={assistantQuestion}
                  onChangeText={setAssistantQuestion}
                  placeholder="输入 Moonote 相关问题…"
                  placeholderTextColor="#8F7D75"
                  multiline
                  style={[styles.textArea, styles.assistantInputBox]}
                />
                <SecondaryButton label="发送问题" onPress={() => void handleAskAssistant()} narrow />
                {assistantAnswer ? <Text style={styles.feedbackNote}>{assistantAnswer}</Text> : null}
              </Card>
              <Card style={styles.privacyInfoCard}>
                <Text style={styles.feedbackTitle}>当前设备状态</Text>
                <Text style={styles.feedbackNote}>
                  {modelStatus?.reachable
                    ? `本地模型已连接：${modelStatus.model}`
                    : `本地模型暂未连通${modelStatus?.error ? `：${modelStatus.error}` : ""}`}
                </Text>
              </Card>
            </ScreenLayout>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

function WelcomeScreen({ onStart }: { onStart: () => void }) {
  return (
    <View style={styles.phoneShell}>
      <Glow />
      <View style={styles.welcomeContent}>
        <View>
          <Text style={styles.brand}>Moonote</Text>
          <Text style={styles.welcomeTitle}>把今天，轻轻记下来</Text>
        </View>
        <View style={styles.focalWrap}>
          <View style={styles.moonLarge} />
          <View style={styles.moonSmall} />
          <View style={styles.lineBlue} />
          <View style={styles.lineGold} />
          <View style={styles.lineBlueShort} />
          <View style={styles.dotBlue} />
        </View>
        <PrimaryButton label="进入 Moonote" onPress={onStart} />
      </View>
    </View>
  );
}

function ScreenLayout({
  children,
  bottomTabs
}: {
  children: React.ReactNode;
  bottomTabs?: React.ReactNode;
}) {
  return (
    <>
      <Glow />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {children}
        <View style={{ height: bottomTabs ? 96 : 20 }} />
      </ScrollView>
      {bottomTabs}
    </>
  );
}

function Glow() {
  return (
    <>
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />
    </>
  );
}

function Header({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <View style={[styles.header, !eyebrow && styles.headerCompact]}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

function TopBar({
  title,
  subtitle,
  onBack
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
}) {
  return (
    <View style={styles.topBar}>
      {onBack ? (
        <Pressable onPress={onBack}>
          <Text style={styles.backText}>返回</Text>
        </Pressable>
      ) : (
        <View />
      )}
      <Text style={styles.topBarTitle}>{title}</Text>
      {subtitle ? <Text style={styles.topBarSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

function Card({
  children,
  style
}: {
  children: React.ReactNode;
  style?: object;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function PrimaryButton({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable style={styles.primaryButton} onPress={onPress}>
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

function SecondaryButton({
  label,
  onPress,
  half,
  compact,
  narrow
}: {
  label: string;
  onPress?: () => void;
  half?: boolean;
  compact?: boolean;
  narrow?: boolean;
}) {
  return (
    <Pressable
      style={[
        styles.secondaryButton,
        !half && !narrow && styles.fullWidthButton,
        half && styles.halfButton,
        compact && styles.compactButton,
        narrow && styles.narrowButton
      ]}
      onPress={onPress}
    >
      <Text style={styles.secondaryButtonText}>{label}</Text>
    </Pressable>
  );
}

function TabItem({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable style={[styles.tabItem, active && styles.tabItemActive]} onPress={onPress}>
      <View style={[styles.tabDot, active && styles.tabDotActive]} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function ChipWrap({
  items,
  selected,
  onToggle,
  singleSelect
}: {
  items: string[];
  selected: string[];
  onToggle: (value: string) => void;
  singleSelect?: boolean;
}) {
  return (
    <View style={styles.chipWrap}>
      {items.map((item) => {
        const active = selected.includes(item);
        return (
          <Pressable
            key={item}
            style={[styles.chip, active && styles.chipActive, singleSelect && active && styles.chipSingleActive]}
            onPress={() => onToggle(item)}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{item}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function MenuCard({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <Text style={styles.cardTitle}>{label}</Text>
      <Text style={styles.bodyText}>{value}</Text>
    </Pressable>
  );
}

function ToggleRow({
  label,
  value,
  onValueChange
}: {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View style={[styles.row, styles.spaceBetween, styles.toggleRow]}>
      <Text style={styles.bodyText}>{label}</Text>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ true: colors.primary, false: "#D8D0C6" }} />
    </View>
  );
}

function SectionLabel({ label }: { label: string }) {
  return <Text style={styles.sectionLabel}>{label}</Text>;
}

function MiniTag({ label }: { label: string }) {
  return (
    <View style={styles.miniTag}>
      <Text style={styles.miniTagText}>{label}</Text>
    </View>
  );
}

function SignalStatCard({
  label,
  icon,
  value,
  meta
}: {
  label: string;
  icon: string;
  value: string;
  meta: string;
}) {
  return (
    <View style={styles.signalCard}>
      <View style={styles.signalHeader}>
        <View style={styles.signalIconWrap}>
          <Text style={styles.signalIconText}>{icon}</Text>
        </View>
        <Text style={styles.signalLabel}>{label}</Text>
      </View>
      <Text style={styles.signalValue}>{value}</Text>
      <Text style={styles.signalMeta}>{meta}</Text>
    </View>
  );
}

function ProfileLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.profileLine}>
      <Text style={styles.profileLineLabel}>{label}</Text>
      <Text style={styles.profileLineValue}>{value}</Text>
    </View>
  );
}

function FilterChip({
  label,
  active,
  small,
  onPress
}: {
  label: string;
  active?: boolean;
  small?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.filterChip, active && styles.filterChipActive, small && styles.filterChipSmall]}>
      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function PickerChip({
  emoji,
  label,
  active,
  onPress,
  compact
}: {
  emoji: string;
  label: string;
  active?: boolean;
  onPress?: () => void;
  compact?: boolean;
}) {
  return (
    <Pressable style={[styles.pickerChip, compact && styles.pickerChipCompact, active && styles.pickerChipActive]} onPress={onPress}>
      <View style={[styles.pickerChipIcon, active && styles.pickerChipIconActive]}>
        <Text style={styles.pickerChipEmoji}>{emoji}</Text>
      </View>
      <Text style={[styles.pickerChipLabel, active && styles.pickerChipLabelActive]}>{label}</Text>
      {active ? (
        <View style={styles.pickerChipCheck}>
          <Text style={styles.pickerChipCheckText}>✓</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function AddChip({ onPress }: { onPress?: () => void }) {
  return (
    <Pressable style={styles.addChip} onPress={onPress}>
      <Text style={styles.addChipText}>＋</Text>
    </Pressable>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.meSectionTitle}>{title}</Text>;
}

function MenuRow({
  label,
  value,
  onPress,
  chevron
}: {
  label: string;
  value: string;
  onPress?: () => void;
  chevron?: boolean;
}) {
  return (
    <Pressable style={styles.menuRow} onPress={onPress}>
      <View style={styles.menuRowLeft}>
        <Text style={styles.menuRowLabel}>{label}</Text>
        <Text style={styles.menuRowValue}>{value}</Text>
      </View>
      {chevron ? <Text style={styles.menuRowChevron}>›</Text> : null}
    </Pressable>
  );
}

function DetailMetricSection({
  title,
  rows,
  footer
}: {
  title: string;
  rows: string[];
  footer?: React.ReactNode;
}) {
  return (
    <View style={styles.detailMetricSection}>
      <Text style={styles.detailMetricTitle}>{title}</Text>
      {rows.map((row) => (
        <Text key={`${title}-${row}`} style={styles.detailMetricRow}>
          {row}
        </Text>
      ))}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#EEE7DB",
    alignItems: IS_WEB ? "center" : undefined,
    justifyContent: IS_WEB ? "center" : undefined
  },
  phoneShell: {
    flex: IS_WEB ? undefined : 1,
    width: IS_WEB ? 390 : undefined,
    height: IS_WEB ? 844 : undefined,
    maxWidth: IS_WEB ? 390 : undefined,
    marginHorizontal: 12,
    marginVertical: 16,
    borderRadius: radii.screen,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    overflow: "hidden",
    shadowColor: "#6E5A47",
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 }
  },
  scroll: {
    flex: 1
  },
  scrollContent: {
    paddingTop: 36,
    paddingHorizontal: spacing.page,
    gap: spacing.section
  },
  loadingBanner: {
    paddingHorizontal: spacing.page,
    paddingVertical: 10,
    backgroundColor: "#EEF2FB",
    borderBottomWidth: 1,
    borderBottomColor: "#D5DDF0"
  },
  loadingBannerText: {
    color: "#4F5D85",
    fontSize: 13,
    lineHeight: 18
  },
  errorBanner: {
    paddingHorizontal: spacing.page,
    paddingVertical: 10,
    backgroundColor: "#FBECEC",
    borderBottomWidth: 1,
    borderBottomColor: "#E9C9C9"
  },
  errorBannerText: {
    color: "#9B4B4B",
    fontSize: 13,
    lineHeight: 18
  },
  glowTop: {
    position: "absolute",
    right: -18,
    top: -10,
    width: 176,
    height: 176,
    borderRadius: 88,
    backgroundColor: colors.glowGold
  },
  glowBottom: {
    position: "absolute",
    left: -24,
    bottom: 150,
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: colors.glowBlue
  },
  welcomeContent: {
    flex: 1,
    paddingHorizontal: spacing.page,
    paddingTop: 56,
    paddingBottom: 40,
    justifyContent: "space-between"
  },
  brand: {
    fontSize: 34,
    lineHeight: 48,
    color: colors.text,
    fontWeight: "700"
  },
  welcomeTitle: {
    marginTop: 10,
    fontSize: 24,
    lineHeight: 34,
    color: colors.text,
    fontWeight: "600"
  },
  focalWrap: {
    height: 280,
    justifyContent: "center"
  },
  moonLarge: {
    width: 98,
    height: 98,
    borderRadius: 49,
    backgroundColor: colors.glowGold
  },
  moonSmall: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.55)",
    marginTop: 28
  },
  lineBlue: {
    width: 94,
    height: 10,
    borderRadius: 8,
    backgroundColor: "#CAD4F1",
    marginTop: 32
  },
  lineGold: {
    width: 146,
    height: 10,
    borderRadius: 8,
    backgroundColor: "#F7E3B0",
    marginTop: 10
  },
  lineBlueShort: {
    width: 96,
    height: 10,
    borderRadius: 8,
    backgroundColor: "#CBD6EF",
    marginTop: 10
  },
  dotBlue: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
    marginTop: 8
  },
  header: {
    gap: 6
  },
  headerCompact: {
    gap: 0
  },
  eyebrow: {
    fontSize: 16,
    lineHeight: 22,
    color: colors.subtext
  },
  title: {
    fontSize: 28,
    lineHeight: 39,
    color: colors.text,
    fontWeight: "700"
  },
  topBar: {
    gap: 8
  },
  backText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.subtext
  },
  topBarTitle: {
    fontSize: 22,
    lineHeight: 30,
    color: colors.text,
    fontWeight: "700"
  },
  topBarSubtitle: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.subtext
  },
  subtitle: {
    marginTop: -8,
    fontSize: 15,
    lineHeight: 21,
    color: colors.subtext
  },
  profileTopBar: {
    width: 350,
    alignSelf: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  profileBackText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "500"
  },
  profileSkipText: {
    color: colors.subtext,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "500"
  },
  profileFigmaTitle: {
    width: 350,
    alignSelf: "center",
    color: colors.text,
    fontSize: 28,
    lineHeight: 40,
    fontWeight: "700"
  },
  backPillWrap: {
    width: 350,
    alignSelf: "center"
  },
  backPill: {
    width: 48,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(255, 253, 249, 0.88)",
    alignItems: "center",
    justifyContent: "center"
  },
  backPillText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.subtext,
    fontWeight: "500"
  },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.card,
    gap: 10,
    shadowColor: "#6E5A47",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    width: 350,
    alignSelf: "center"
  },
  cardTitle: {
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
    fontWeight: "600"
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.text
  },
  metaText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.subtext
  },
  sectionLabel: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.subtext,
    fontWeight: "600"
  },
  primaryButton: {
    height: 48,
    width: 350,
    alignSelf: "center",
    borderRadius: radii.button,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    shadowColor: "#6E5A47",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 }
  },
  primaryButtonText: {
    color: colors.primaryText,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600"
  },
  secondaryButton: {
    height: 48,
    borderRadius: radii.button,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FDFBF7",
    paddingHorizontal: 16
  },
  fullWidthButton: {
    width: 350,
    alignSelf: "center"
  },
  compactButton: {
    width: 112,
    flexShrink: 0
  },
  narrowButton: {
    width: 104,
    alignSelf: "flex-start"
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "500"
  },
  halfButton: {
    flex: 1
  },
  row: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center"
  },
  inlineInputRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    width: "100%"
  },
  inlineInput: {
    flex: 1,
    minWidth: 0,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FDFBF7",
    paddingHorizontal: 12,
    color: colors.text,
    fontSize: 14
  },
  spaceBetween: {
    justifyContent: "space-between"
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between"
  },
  weekLabel: {
    width: 38,
    textAlign: "center",
    color: colors.subtext,
    fontSize: 12,
    lineHeight: 18
  },
  calendarRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6
  },
  dateCell: {
    width: 38,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 2
  },
  dateCellActive: {
    backgroundColor: colors.accent,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12
  },
  dateCellLinked: {
    borderWidth: 1,
    borderColor: "#D8C7B3"
  },
  dateNumber: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center"
  },
  dateMarker: {
    color: colors.subtext,
    fontSize: 11,
    lineHeight: 14,
    textAlign: "center"
  },
  blankDateText: {
    color: "transparent"
  },
  listText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20
  },
  todayStatusCard: {
    gap: 12
  },
  scheduleCard: {
    paddingTop: 14
  },
  scheduleDetailCard: {
    gap: 14,
    paddingTop: 15,
    paddingBottom: 18
  },
  scheduleHint: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.subtext,
    fontWeight: "500"
  },
  scheduleDetailRow: {
    flexDirection: "row",
    gap: 14,
    alignItems: "flex-start"
  },
  scheduleTime: {
    width: 60,
    fontSize: 15,
    lineHeight: 20,
    color: colors.text,
    fontWeight: "700",
    paddingTop: 18
  },
  scheduleTimeMuted: {
    fontSize: 13,
    color: colors.subtext
  },
  scheduleDetailItem: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: "#FEFCF8",
    paddingHorizontal: 13,
    paddingVertical: 13,
    gap: 12
  },
  scheduleDetailTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  statusCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: "#D8C7B3",
    backgroundColor: "#FFFDF9"
  },
  statusCircleDone: {
    borderColor: colors.primary,
    backgroundColor: colors.primary
  },
  scheduleDetailTitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
    fontWeight: "700",
    flex: 1
  },
  scheduleChipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 8
  },
  scheduleChip: {
    minHeight: 28,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#C8C0E0",
    backgroundColor: "#EEECFB",
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  scheduleChipMuted: {
    borderColor: colors.border,
    backgroundColor: "#FEFCF8"
  },
  scheduleChipDone: {
    minHeight: 18,
    paddingHorizontal: 11
  },
  scheduleChipText: {
    fontSize: 12,
    lineHeight: 18,
    color: "#7375A3",
    fontWeight: "500"
  },
  scheduleChipTextMuted: {
    color: colors.subtext
  },
  importActionCard: {
    paddingTop: 14,
    paddingBottom: 14
  },
  scheduleActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  quickAddButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FDFBF7",
    alignItems: "center",
    justifyContent: "center"
  },
  quickAddButtonText: {
    color: colors.subtext,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500"
  },
  bottomNav: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 18,
    height: 72,
    borderRadius: radii.nav,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    shadowColor: "#6E5A47",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 }
  },
  tabItem: {
    width: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    gap: 4
  },
  tabItemActive: {
    backgroundColor: colors.accent
  },
  tabDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#AEA7B3"
  },
  tabDotActive: {
    backgroundColor: colors.primary
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 15,
    color: colors.subtext
  },
  tabLabelActive: {
    color: "#545263"
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  chip: {
    minHeight: 36,
    borderRadius: radii.chip,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.chipFill,
    borderWidth: 1,
    borderColor: "#EFE5D7"
  },
  chipActive: {
    backgroundColor: colors.chipSelected,
    borderColor: "#D9C8AF"
  },
  chipSingleActive: {
    backgroundColor: "#E5EAF8",
    borderColor: "#C8D2EE"
  },
  chipText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20
  },
  chipTextActive: {
    fontWeight: "600"
  },
  energyDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.chipFill,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#EFE5D7"
  },
  energyDotActive: {
    backgroundColor: colors.primary
  },
  energyText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600"
  },
  energyTextActive: {
    color: colors.primaryText
  },
  textArea: {
    minHeight: 120,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FDFBF7",
    padding: 14,
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
    textAlignVertical: "top"
  },
  signalGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  signalContainerCard: {
    minHeight: 347,
    gap: 12
  },
  signalCard: {
    width: 153,
    minHeight: 130,
    borderRadius: 24,
    padding: 14,
    backgroundColor: "rgba(255,253,250,0.96)",
    borderWidth: 1,
    borderColor: "rgba(232,217,204,0.45)",
    shadowColor: "#8F7869",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    gap: 8
  },
  signalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  signalIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#F8F0E2",
    borderWidth: 1,
    borderColor: "rgba(219,201,186,0.55)",
    alignItems: "center",
    justifyContent: "center"
  },
  signalIconText: {
    color: "#75615C",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600"
  },
  signalLabel: {
    color: "#6E5957",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600"
  },
  signalValue: {
    color: "#382E38",
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "600"
  },
  signalMeta: {
    color: "#85736E",
    fontSize: 12,
    lineHeight: 18
  },
  clueCard: {
    minHeight: 156,
    gap: 12
  },
  clueRows: {
    gap: 10
  },
  feedbackCard: {
    gap: 12
  },
  feedbackTitle: {
    color: "#3D333D",
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "600"
  },
  feedbackNote: {
    color: "#7D6B69",
    fontSize: 13,
    lineHeight: 19
  },
  feedbackInputBox: {
    minHeight: 124,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FEFCF8",
    padding: 14,
    justifyContent: "flex-start"
  },
  feedbackPlaceholder: {
    color: "#8F7D75",
    fontSize: 14,
    lineHeight: 22
  },
  feedbackActionWrap: {
    width: 350,
    alignSelf: "center",
    gap: 12
  },
  skipText: {
    color: "#736169",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center"
  },
  filterRow: {
    width: 350,
    alignSelf: "center",
    flexDirection: "row",
    gap: 8,
    alignItems: "center"
  },
  filterChip: {
    minHeight: 30,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FFFDF9",
    alignItems: "center",
    justifyContent: "center"
  },
  filterChipActive: {
    backgroundColor: "#F8E8C7",
    borderColor: "#F8E8C7"
  },
  filterChipSmall: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 9
  },
  statsGrid: {
    width: 350,
    alignSelf: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  statsCard: {
    width: 170,
    minHeight: 104
  },
  statsValue: {
    fontSize: 30,
    lineHeight: 38,
    color: colors.text,
    fontWeight: "700"
  },
  statsMiniText: {
    fontSize: 18,
    lineHeight: 24,
    color: colors.text,
    fontWeight: "600"
  },
  statsCalendarWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6
  },
  statsCalendarCell: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FDFBF7",
    alignItems: "center",
    justifyContent: "center"
  },
  statsCalendarCellActive: {
    backgroundColor: colors.accent
  },
  statsCalendarText: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.text
  },
  scoreRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8
  },
  scoreDot: {
    width: 52,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FDFBF7",
    alignItems: "center",
    justifyContent: "center"
  },
  scoreDotActive: {
    backgroundColor: colors.primary
  },
  scoreDotText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600"
  },
  scoreDotTextActive: {
    color: colors.primaryText
  },
  preferenceInput: {
    minHeight: 120
  },
  filterChipText: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500"
  },
  filterChipTextActive: {
    color: "#3B3638"
  },
  profilePickerCard: {
    minHeight: 122,
    gap: 12,
    borderRadius: 24
  },
  profileInputCard: {
    minHeight: 82,
    gap: 12,
    borderRadius: 24
  },
  profilePickerTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700"
  },
  profilePickerWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  pickerChip: {
    minHeight: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FFFDF9",
    paddingLeft: 9,
    paddingRight: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  pickerChipCompact: {
    minHeight: 28
  },
  pickerChipActive: {
    backgroundColor: "#F5EACE",
    borderColor: "#C9A978",
    borderWidth: 1.5,
    shadowColor: "#B89463",
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }
  },
  pickerChipIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E7E8F1"
  },
  pickerChipIconActive: {
    backgroundColor: "#F8E8C7"
  },
  pickerChipEmoji: {
    fontSize: 11,
    lineHeight: 14
  },
  pickerChipLabel: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500"
  },
  pickerChipLabelActive: {
    color: "#5F4632",
    fontWeight: "700"
  },
  pickerChipCheck: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#8E9CCE",
    alignItems: "center",
    justifyContent: "center"
  },
  pickerChipCheckText: {
    color: "#FFFDF9",
    fontSize: 11,
    lineHeight: 12,
    fontWeight: "700"
  },
  addChip: {
    width: 26,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FFFDF9",
    alignItems: "center",
    justifyContent: "center"
  },
  addChipText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 14,
    fontWeight: "600"
  },
  profileInputBox: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FDFBF6",
    justifyContent: "center",
    paddingHorizontal: 13
  },
  profileInputPlaceholder: {
    color: colors.subtext,
    fontSize: 14,
    lineHeight: 20
  },
  profileInputTextArea: {
    minHeight: 72,
    paddingTop: 12,
    paddingBottom: 12
  },
  mediaActionRow: {
    width: 350,
    alignSelf: "center",
    flexDirection: "row",
    gap: 10,
    alignItems: "center"
  },
  draftEntranceCard: {
    width: 350,
    alignSelf: "center",
    backgroundColor: "#FFFDF9",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    shadowColor: "#6E5A47",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 }
  },
  draftEntranceTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "700"
  },
  draftBoxCard: {
    gap: 12
  },
  draftBoxTime: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600"
  },
  draftBoxPreview: {
    color: "#5D555A",
    fontSize: 14,
    lineHeight: 20
  },
  draftAdjustInput: {
    width: 318,
    minHeight: 96,
    maxHeight: 140,
    borderRadius: 20,
    backgroundColor: "#FDFBF6"
  },
  draftAdjustHint: {
    color: colors.subtext,
    fontSize: 14,
    lineHeight: 20,
    width: 240
  },
  figmaClueChip: {
    minHeight: 40,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#FBF7F1",
    borderWidth: 1,
    borderColor: "rgba(219,201,186,0.45)"
  },
  figmaClueChipActive: {
    backgroundColor: "#EDE0CF",
    borderColor: "rgba(196,163,133,0.6)"
  },
  figmaClueChipText: {
    color: "#57453D",
    fontSize: 14,
    lineHeight: 20
  },
  helperCaption: {
    color: "#7A6963",
    fontSize: 13,
    lineHeight: 20,
    width: 350,
    alignSelf: "center"
  },
  diaryListCard: {
    gap: 10
  },
  diaryCardDate: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "700"
  },
  diaryCardSubtitle: {
    color: colors.subtext,
    fontSize: 13,
    lineHeight: 19
  },
  diaryPreviewText: {
    color: "#63524D",
    fontSize: 14,
    lineHeight: 22
  },
  profileSummaryCard: {
    gap: 12,
    paddingTop: 18,
    paddingBottom: 18
  },
  profileSectionCard: {
    gap: 12,
    paddingTop: 18,
    paddingBottom: 18
  },
  profilePrimaryText: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "500"
  },
  profileBodyCopy: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 24
  },
  profileSignalList: {
    gap: 10
  },
  profileLine: {
    gap: 4
  },
  profileLineLabel: {
    color: colors.subtext,
    fontSize: 13,
    lineHeight: 18
  },
  profileLineValue: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22
  },
  energyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  energyDotsRow: {
    flexDirection: "row",
    gap: 8
  },
  energyMiniDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: "#D8D0C6"
  },
  energyMiniDotActive: {
    backgroundColor: colors.primary
  },
  draftCard: {
    gap: 14,
    paddingTop: 18,
    paddingBottom: 18
  },
  draftHeading: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 26,
    fontWeight: "600"
  },
  toneCard: {
    gap: 12
  },
  detailSummaryCard: {
    gap: 8
  },
  detailSummaryText: {
    color: "#63524D",
    fontSize: 15,
    lineHeight: 22
  },
  detailDiaryCard: {
    gap: 12
  },
  detailDiaryTitle: {
    color: "#382E38",
    fontSize: 21,
    lineHeight: 30,
    fontWeight: "600"
  },
  detailTitleInput: {
    minHeight: 58,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: "600"
  },
  detailDiaryBody: {
    color: "#4D403D",
    fontSize: 15,
    lineHeight: 28
  },
  detailBodyInput: {
    minHeight: 220
  },
  detailHint: {
    color: "#94827A",
    fontSize: 12,
    lineHeight: 18
  },
  detailFootnote: {
    color: "#9E8C85",
    fontSize: 12,
    lineHeight: 18,
    width: 350,
    alignSelf: "center"
  },
  detailProfileCard: {
    gap: 14
  },
  profileCollapseText: {
    color: "#786673",
    fontSize: 16,
    lineHeight: 24
  },
  detailProfileSummary: {
    color: "#756361",
    fontSize: 14,
    lineHeight: 22
  },
  detailDivider: {
    width: "100%",
    height: 1,
    backgroundColor: "rgba(224,212,201,0.7)"
  },
  detailMetricSection: {
    gap: 8
  },
  detailMetricTitle: {
    color: "#453847",
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600"
  },
  detailMetricRow: {
    color: "#63524D",
    fontSize: 14,
    lineHeight: 22
  },
  unauthorizedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2
  },
  unauthorizedText: {
    color: "#80706B",
    fontSize: 14,
    lineHeight: 22
  },
  detailActionsRow: {
    flexDirection: "row",
    gap: 16,
    width: 350,
    alignSelf: "center"
  },
  shareCard: {
    gap: 10
  },
  shareTitle: {
    color: "#453847",
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600"
  },
  shareSentenceChip: {
    minHeight: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(219,201,186,0.45)",
    backgroundColor: "#FBF7F1",
    paddingHorizontal: 14,
    paddingVertical: 8
  },
  shareSentenceChipActive: {
    backgroundColor: "#EDE0CF",
    borderColor: "rgba(196,163,133,0.6)"
  },
  shareSentenceText: {
    color: "#57453D",
    fontSize: 14,
    lineHeight: 20
  },
  resonanceCard: {
    gap: 12
  },
  resonanceMeta: {
    color: "#453847",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500"
  },
  resonanceMore: {
    color: "#7A696B",
    fontSize: 16,
    lineHeight: 20,
    fontWeight: "500"
  },
  resonanceSentence: {
    color: "#4F4240",
    fontSize: 15,
    lineHeight: 24
  },
  meHeroCard: {
    gap: 8
  },
  meUserRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },
  avatarWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#E3D4CC",
    alignItems: "center",
    justifyContent: "center"
  },
  avatarText: {
    color: "#FFFDF9",
    fontSize: 20,
    lineHeight: 24,
    fontWeight: "500"
  },
  meSectionTitle: {
    width: 350,
    alignSelf: "center",
    color: "#6B595C",
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "500"
  },
  groupCard: {
    gap: 12
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44
  },
  menuRowLeft: {
    width: 250,
    gap: 4
  },
  menuRowLabel: {
    color: "#453847",
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "500"
  },
  menuRowValue: {
    color: "#806E6B",
    fontSize: 12,
    lineHeight: 18
  },
  menuRowChevron: {
    color: "#8C7A75",
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "500"
  },
  privacyInfoCard: {
    gap: 8
  },
  faqCard: {
    gap: 0,
    minHeight: 54,
    justifyContent: "center"
  },
  faqToggle: {
    minHeight: 36,
    justifyContent: "center"
  },
  faqQuestion: {
    color: "#3B3638",
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "500"
  },
  faqIcon: {
    color: "#867C81",
    fontSize: 16,
    lineHeight: 22
  },
  assistantInputBox: {
    minHeight: 40,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#FDFBF7",
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: "center"
  },
  diaryText: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 28
  },
  miniTag: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.chipFill
  },
  miniTagText: {
    color: colors.subtext,
    fontSize: 12,
    lineHeight: 16
  },
  toggleRow: {
    paddingVertical: 6
  }
});

export default App;
