import { buildDayProfilePrompt, prompts } from "../prompts.js";
import { localModelClient } from "./localModelClient.js";
import { DayProfile, PreprocessedInput, RawDayContext } from "../types.js";

export async function compileDayProfile(rawContext: RawDayContext, preprocessed: PreprocessedInput) {
  return localModelClient.generateJson<DayProfile>(
    {
      system: prompts.dayProfileSystem,
      prompt: buildDayProfilePrompt(rawContext, preprocessed),
      stage: "day_profile"
    },
    () => ({
      date: rawContext.date,
      explicit_feelings: preprocessed.normalizedFeelings,
      core_user_note: preprocessed.cleanedFreeText,
      events: [
        ...preprocessed.normalizedActivities,
        ...preprocessed.normalizedFragments,
        ...(rawContext.passive_data.calendar?.events?.map((item) => item.title) ?? [])
      ],
      food: preprocessed.normalizedFood,
      body_state: [
        rawContext.passive_data.sleep?.enabled ? "睡眠一般" : "",
        rawContext.passive_data.activity?.enabled ? "有活动记录" : ""
      ].filter(Boolean),
      interpreted_mental_state: [
        ...preprocessed.mergedSignals
      ],
      daily_rhythm: [
        rawContext.passive_data.calendar?.summary?.event_count ? `今天有 ${rawContext.passive_data.calendar.summary.event_count} 个日程事项` : "",
        preprocessed.intentSummary
      ].filter(Boolean),
      day_summary: [preprocessed.cleanedFreeText, preprocessed.emotionalArc].filter(Boolean).join(" ")
    })
  );
}
