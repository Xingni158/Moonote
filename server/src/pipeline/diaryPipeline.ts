import { repository } from "../repositories/memoryRepository.js";
import { compileDayProfile } from "../services/dayProfileCompiler.js";
import { applyFeedback } from "../services/feedbackService.js";
import { preprocessInput } from "../services/inputPreprocessor.js";
import { adjustDiaryDraft, generateDiaryDraft } from "../services/diaryGenerator.js";
import { inspectDiaryOutput } from "../services/outputInspector.js";
import { DiaryEntry, DiaryUpdatePayload, FeedbackPayload, GenerationTone, PipelineRun, RawDayContext, ResonanceSharePayload } from "../types.js";

export async function runProfilePipeline(input: RawDayContext) {
  repository.saveLatestReflection(input);

  const preprocessed = await preprocessInput(input, repository.getPreferences());
  repository.saveLatestPreprocessed(preprocessed);

  const profile = await compileDayProfile(input, preprocessed);
  repository.saveLatestProfile(profile);

  return {
    preprocessed,
    profile
  };
}

export async function runDraftPipeline(tone?: GenerationTone) {
  const actualTone = tone ?? repository.getPreferences().preferredTone;
  const rawContext = repository.getLatestReflection();
  const preprocessed = await preprocessInput(rawContext, repository.getPreferences());
  repository.saveLatestPreprocessed(preprocessed);

  const profile = await compileDayProfile(rawContext, preprocessed);
  repository.saveLatestProfile(profile);

  const draft = await generateDiaryDraft(
    rawContext,
    preprocessed,
    profile,
    actualTone,
    repository.getPreferences()
  );
  const inspectedDraft = await inspectDiaryOutput(profile, draft);
  repository.saveLatestDraft(inspectedDraft);

  const run: PipelineRun = {
    id: `run-${Date.now()}`,
    createdAt: new Date().toISOString(),
    rawContext,
    preprocessed,
    profile,
    draft: inspectedDraft
  };

  repository.saveLatestRun(run);
  return inspectedDraft;
}

export async function reviseLatestDraft(instruction: string, tone?: GenerationTone) {
  const actualTone = tone ?? repository.getPreferences().preferredTone;
  const adjusted = await adjustDiaryDraft(
    repository.getLatestReflection(),
    repository.getLatestPreprocessed(),
    repository.getLatestProfile(),
    repository.getLatestDraft(),
    instruction,
    actualTone,
    repository.getPreferences()
  );
  const inspectedDraft = await inspectDiaryOutput(repository.getLatestProfile(), adjusted);
  repository.updateLatestDraft(inspectedDraft);
  return inspectedDraft;
}

export function saveDiaryFromLatestDraft(feedback?: FeedbackPayload, draftBoxId?: string) {
  const draft = repository.getLatestDraft();
  const profile = repository.getLatestProfile();
  const reflection = repository.getLatestReflection();

  const diary: DiaryEntry = {
    id: `diary-${Date.now()}`,
    date: reflection.date,
    title: draft.title,
    body: draft.body,
    moods: reflection.active_input.feelings.map((item) => (item.label || item.emoji || "未知情绪") as any),
    topics: reflection.active_input.activities.map((item) => (item.label || item.emoji || "未知活动") as any),
    profile,
    sharedSentence: draft.sharedSentence
  };

  repository.saveDiary(diary);
  if (draftBoxId) {
    repository.deleteDraftBoxEntry(draftBoxId);
  }

  if (feedback) {
    const nextPreferences = applyFeedback(repository.getPreferences(), feedback);
    repository.updatePreferences(nextPreferences);
  }

  return {
    saved: diary,
    preferences: repository.getPreferences()
  };
}

export function updateUserFeedback(feedback: FeedbackPayload) {
  const nextPreferences = applyFeedback(repository.getPreferences(), feedback);
  repository.updatePreferences(nextPreferences);
  return nextPreferences;
}

export function updateDiaryEntry(id: string, updates: DiaryUpdatePayload) {
  return repository.updateDiary(id, updates);
}

export function shareDiaryToResonance(payload: ResonanceSharePayload) {
  return repository.saveResonancePost(payload);
}

export function importScheduleItems(items: string[]) {
  return repository.saveScheduleImport(items);
}
