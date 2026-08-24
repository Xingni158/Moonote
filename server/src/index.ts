import cors from "cors";
import express from "express";
import { z } from "zod";
import { config } from "./config.js";
import { repository } from "./repositories/memoryRepository.js";
import {
  importScheduleItems,
  reviseLatestDraft,
  runDraftPipeline,
  runProfilePipeline,
  saveDiaryFromLatestDraft,
  shareDiaryToResonance,
  updateDiaryEntry,
  updateUserFeedback
} from "./pipeline/diaryPipeline.js";
import { localModelClient } from "./services/localModelClient.js";
import { getUploadsDir, saveBase64Image } from "./services/mediaService.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(getUploadsDir()));

const dayInputItemSchema = z.object({
  emoji: z.string().nullable(),
  label: z.string().nullable(),
  category: z.string(),
  source: z.string(),
  user_text: z.string().nullable()
});

const reflectionSchema = z.object({
  date: z.string(),
  timezone: z.string(),
  active_input: z.object({
    feelings: z.array(dayInputItemSchema),
    activities: z.array(dayInputItemSchema),
    food: z.array(dayInputItemSchema),
    key_fragments: z.array(dayInputItemSchema),
    free_text: z.string().nullable(),
    image_inputs: z.array(
      z.object({
        file_id: z.string().nullable(),
        caption: z.string().nullable(),
        user_note: z.string().nullable()
      })
    ),
    audio_inputs: z.array(
      z.object({
        file_id: z.string().nullable(),
        transcript: z.string().nullable()
      })
    )
  }),
  passive_data: z.object({
    sleep: z.any().optional(),
    activity: z.any().optional(),
    stress: z.any().optional(),
    calendar: z.any().optional()
  }),
  system_context: z.object({
    generated_clues_from_ui: z.array(z.string()),
    draft_status: z.string(),
    language: z.string()
  }),
  user_preferences: z.object({
    diary_style: z.object({
      tone: z.string().nullable(),
      avoid: z.array(z.string()).nullable()
    })
  })
});

const draftSchema = z.object({
  tone: z.enum(["更温柔", "更简短", "更有反思感", "更像我"]).optional()
});

const feedbackSchema = z.object({
  accuracy: z.enum(["不太像", "有一点像", "很像"]).optional(),
  style: z.array(z.string()).optional(),
  note: z.string().optional(),
  preferredTone: z.enum(["更温柔", "更简短", "更有反思感", "更像我"]).optional()
});

const saveDiarySchema = feedbackSchema.extend({
  draftBoxId: z.string().optional()
});

const draftAdjustSchema = z.object({
  instruction: z.string().min(1, "请填写调整要求"),
  tone: z.enum(["更温柔", "更简短", "更有反思感", "更像我"]).optional()
});

const diaryUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  body: z.string().min(1).optional(),
  sharedSentence: z.string().min(1).optional()
});

const resonanceShareSchema = z.object({
  diaryId: z.string().optional(),
  sentence: z.string().min(1, "缺少要分享的句子"),
  mood: z.string().optional(),
  topic: z.string().optional(),
  allowComments: z.boolean().optional(),
  visibility: z.enum(["public", "private"]).optional()
});

const scheduleImportSchema = z.object({
  items: z.array(z.string()).min(1, "至少要导入一项")
});

const privacySchema = z.object({
  sleep: z.boolean().optional(),
  activity: z.boolean().optional(),
  heartRate: z.boolean().optional(),
  location: z.boolean().optional(),
  calendar: z.boolean().optional()
});

const preferencesSchema = z.object({
  preferredTone: z.enum(["更温柔", "更简短", "更有反思感", "更像我"]).optional(),
  styleNotes: z.array(z.string()).optional()
});

const assistantAskSchema = z.object({
  question: z.string().min(1, "请输入问题")
});

const uploadImageSchema = z.object({
  filename: z.string().min(1, "缺少文件名"),
  mimeType: z.string().optional(),
  base64: z.string().min(1, "缺少图片内容")
});

const resonanceReplySchema = z.object({
  message: z.string().min(1, "请输入回应内容")
});

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    service: "moonote-backend",
    provider: config.provider,
    model: config.ollamaModel,
    date: "2026-07-30"
  });
});

app.get("/", (_req, res) => {
  res.json({
    ok: true,
    service: "moonote-backend",
    message: "Moonote backend is running.",
    endpoints: ["/health", "/api/today", "/api/diaries", "/api/drafts/box", "/api/system/model/status"]
  });
});

app.get("/api/system/model", (_req, res) => {
  res.json({
    provider: config.provider,
    model: config.ollamaModel,
    endpoint: config.ollamaBaseUrl,
    allowMockFallback: config.allowMockFallback
  });
});

app.get("/api/system/model/status", async (_req, res) => {
  const status = await localModelClient.getModelStatus();
  res.json(status);
});

app.post("/api/assistant/ask", async (req, res) => {
  const parsed = assistantAskSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "提问格式不正确", issues: parsed.error.flatten() });
  }

  try {
    const answer = await localModelClient.generateText(
      {
        system: "你是 Moonote 的本地助手。只回答与 Moonote 的使用、写作偏好、隐私、日记生成和本地模型相关的问题。回答用简洁自然的中文。",
        prompt: parsed.data.question,
        stage: "diary"
      },
      () => "本地助手暂时没连上模型。你可以先检查 Ollama 是否启动，或者稍后再试。"
    );
    return res.json({ answer });
  } catch (error) {
    return res.status(500).json({ message: "助手回答失败", error: String(error) });
  }
});

app.post("/api/media/images", (req, res) => {
  const parsed = uploadImageSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "图片上传格式不正确", issues: parsed.error.flatten() });
  }

  try {
    return res.status(201).json(saveBase64Image(parsed.data.filename, parsed.data.base64));
  } catch (error) {
    return res.status(500).json({ message: "图片保存失败", error: String(error) });
  }
});

app.get("/api/today", (_req, res) => {
  res.json(repository.getTodayState());
});

app.post("/api/reflections", async (req, res) => {
  const parsed = reflectionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "请求格式不正确", issues: parsed.error.flatten() });
  }

  try {
    const result = await runProfilePipeline(parsed.data);
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ message: "预处理或画像生成失败", error: String(error) });
  }
});

app.post("/api/reflections/save", (req, res) => {
  const parsed = reflectionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "请求格式不正确", issues: parsed.error.flatten() });
  }

  repository.saveLatestReflection(parsed.data);
  return res.json({ ok: true });
});

app.get("/api/day-profile", (_req, res) => {
  res.json({
    preprocessed: repository.getLatestPreprocessed(),
    profile: repository.getLatestProfile()
  });
});

app.post("/api/drafts", async (req, res) => {
  const parsed = draftSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "草稿参数不正确", issues: parsed.error.flatten() });
  }

  try {
    const draft = await runDraftPipeline(parsed.data.tone);
    return res.json(draft);
  } catch (error) {
    return res.status(500).json({ message: "日记生成失败", error: String(error) });
  }
});

app.get("/api/drafts/box", (_req, res) => {
  res.json(repository.listDraftBox());
});

app.get("/api/drafts/box/:id", (req, res) => {
  const entry = repository.getDraftBoxEntry(req.params.id);
  if (!entry) {
    return res.status(404).json({ message: "没有找到这条草稿" });
  }
  return res.json(entry);
});

app.delete("/api/drafts/box/:id", (req, res) => {
  const deleted = repository.deleteDraftBoxEntry(req.params.id);
  if (!deleted) {
    return res.status(404).json({ message: "没有找到这条草稿" });
  }
  return res.json({ deleted });
});

app.post("/api/drafts/adjust", async (req, res) => {
  const parsed = draftAdjustSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "草稿调整参数不正确", issues: parsed.error.flatten() });
  }

  try {
    const draft = await reviseLatestDraft(parsed.data.instruction, parsed.data.tone);
    return res.json(draft);
  } catch (error) {
    return res.status(500).json({ message: "草稿调整失败", error: String(error) });
  }
});

app.post("/api/diaries", (req, res) => {
  const parsed = saveDiarySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "反馈格式不正确", issues: parsed.error.flatten() });
  }

  const { draftBoxId, ...feedback } = parsed.data;
  return res.status(201).json(saveDiaryFromLatestDraft(feedback, draftBoxId));
});

app.get("/api/diaries", (_req, res) => {
  const date = typeof _req.query.date === "string" ? _req.query.date : "";
  if (date) {
    return res.json(repository.listDiariesByDate(date));
  }
  res.json(repository.listDiaries());
});

app.get("/api/diaries/:id", (req, res) => {
  const diary = repository.getDiary(req.params.id);
  if (!diary) {
    return res.status(404).json({ message: "没有找到这篇日记" });
  }
  return res.json(diary);
});

app.put("/api/diaries/:id", (req, res) => {
  const parsed = diaryUpdateSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "日记更新格式不正确", issues: parsed.error.flatten() });
  }

  const updated = updateDiaryEntry(req.params.id, parsed.data);
  if (!updated) {
    return res.status(404).json({ message: "没有找到这篇日记" });
  }

  return res.json(updated);
});

app.post("/api/feedback", (req, res) => {
  const parsed = feedbackSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "反馈格式不正确", issues: parsed.error.flatten() });
  }
  return res.json(updateUserFeedback(parsed.data));
});

app.get("/api/resonance", (_req, res) => {
  res.json(repository.listResonancePosts());
});

app.post("/api/resonance", (req, res) => {
  const parsed = resonanceShareSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "分享格式不正确", issues: parsed.error.flatten() });
  }

  return res.status(201).json(shareDiaryToResonance(parsed.data as any));
});

app.post("/api/resonance/:id/like", (req, res) => {
  const updated = repository.likeResonancePost(req.params.id);
  if (!updated) {
    return res.status(404).json({ message: "没有找到这条共鸣" });
  }
  return res.json(updated);
});

app.post("/api/resonance/:id/reply", (req, res) => {
  const parsed = resonanceReplySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "回应格式不正确", issues: parsed.error.flatten() });
  }

  const updated = repository.replyToResonancePost(req.params.id, parsed.data.message);
  if (!updated) {
    return res.status(404).json({ message: "没有找到这条共鸣" });
  }
  return res.json(updated);
});

app.post("/api/schedule/import", (req, res) => {
  const parsed = scheduleImportSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "导入日程格式不正确", issues: parsed.error.flatten() });
  }

  return res.status(201).json(importScheduleItems(parsed.data.items));
});

app.get("/api/privacy", (_req, res) => {
  res.json(repository.getPrivacySettings());
});

app.put("/api/privacy", (req, res) => {
  const parsed = privacySchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "隐私设置格式不正确", issues: parsed.error.flatten() });
  }
  return res.json(repository.updatePrivacySettings(parsed.data));
});

app.get("/api/preferences", (_req, res) => {
  res.json(repository.getPreferences());
});

app.put("/api/preferences", (req, res) => {
  const parsed = preferencesSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ message: "偏好设置格式不正确", issues: parsed.error.flatten() });
  }
  return res.json(repository.updatePreferences(parsed.data));
});

app.get("/api/pipeline/latest", (_req, res) => {
  res.json(repository.getLatestRun());
});

app.get("/api/system/model/logs", (_req, res) => {
  res.json(repository.listModelLogs());
});

app.use((req, res) => {
  res.status(404).json({ message: `未找到接口: ${req.method} ${req.path}` });
});

app.listen(config.port, () => {
  console.log(`Moonote backend listening on http://localhost:${config.port}`);
});
