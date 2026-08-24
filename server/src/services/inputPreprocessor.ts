import { buildPreprocessPrompt, prompts } from "../prompts.js";
import { localModelClient } from "./localModelClient.js";
import { PreprocessedInput, RawDayContext, UserPreferences } from "../types.js";

export async function preprocessInput(input: RawDayContext, preferences: UserPreferences) {
  const dedupe = (values: string[]) => Array.from(new Set(values.filter(Boolean)));
  return localModelClient.generateJson<PreprocessedInput>(
    {
      system: prompts.preprocessSystem,
      prompt: buildPreprocessPrompt(input, preferences),
      stage: "preprocess"
    },
    () => {
      const normalizedFeelings = dedupe(
        input.active_input.feelings.map((item) => item.label || item.user_text || item.emoji || "")
      );
      const normalizedActivities = dedupe(
        input.active_input.activities.map((item) => item.label || item.user_text || item.emoji || "")
      );
      const normalizedFood = dedupe(
        input.active_input.food.map((item) => item.label || item.user_text || item.emoji || "")
      );
      const normalizedFragments = dedupe(
        input.active_input.key_fragments.map((item) => item.label || item.user_text || item.emoji || "")
      );

      const cleanedFreeText = (input.active_input.free_text || "").trim();
      const keywords = cleanedFreeText
        .replace(/[，。,.]/g, " ")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 6);

      const mergedSignals = dedupe([
        ...(input.system_context.generated_clues_from_ui || []),
        input.passive_data.sleep?.enabled ? "有睡眠线索" : "",
        input.passive_data.activity?.enabled ? "有活动线索" : "",
        input.passive_data.stress?.enabled ? "有压力线索" : "",
        input.passive_data.calendar?.enabled ? "有日程线索" : ""
      ]);

      const emotionalArc = normalizedFeelings.length
        ? `今天主要呈现为 ${normalizedFeelings.join("、")}。`
        : "今天的情绪表达比较克制。";

      const preferredTone = preferences.preferredTone ? `偏好语气是${preferences.preferredTone}。` : "";
      const intentSummary = normalizedActivities.length
        ? `用户想记录今天，重点涉及 ${normalizedActivities.join("、")}。${preferredTone}`
        : `用户想记录今天的整体状态。${preferredTone}`;

      return {
        normalizedFeelings,
        normalizedActivities,
        normalizedFood,
        normalizedFragments,
        keywords,
        cleanedFreeText,
        mergedSignals,
        emotionalArc,
        intentSummary
      };
    }
  );
}
