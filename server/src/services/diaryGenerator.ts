import { buildAdjustDraftPrompt, buildDiaryPrompt, prompts } from "../prompts.js";
import { localModelClient } from "./localModelClient.js";
import { DayProfile, DiaryDraft, GenerationTone, PreprocessedInput, RawDayContext, UserPreferences } from "../types.js";

type DiaryGeneratorResult = {
  title: string;
  body: string;
  sharedSentence: string;
};

export async function generateDiaryDraft(
  rawContext: RawDayContext,
  preprocessed: PreprocessedInput,
  profile: DayProfile,
  tone: GenerationTone,
  preferences: UserPreferences
): Promise<DiaryDraft> {
  const result = await localModelClient.generateJson<DiaryGeneratorResult>(
    {
      system: prompts.diarySystem,
      prompt: buildDiaryPrompt(rawContext, preprocessed, profile, tone, preferences),
      stage: "diary"
    },
    () => {
      const closing =
        tone === "更简短"
          ? "写到这里，好像已经足够让我承认今天真的发生过。"
          : tone === "更温柔"
            ? "我想对这样的自己再温柔一点，哪怕只是承认已经很努力。"
            : tone === "更有反思感"
              ? "也许我真正需要处理的，不只是任务本身，而是长期紧绷后的钝感。"
              : "我没有完全整理好自己，但至少把今天留了下来。";

      return {
        title: "在消耗中保持推进",
        body: `今天像一条有点发紧的线。白天一直在处理${profile.events.join("、") || "一些事情"}，${profile.food.length ? `也记得${profile.food.join("、")}这样的小片段，` : ""}脑子没有停下来，但也确实推进了一些内容。${profile.explicit_feelings.join("和") || "复杂的感受"}都在，不过我还是把一些事往前带了一步。${profile.day_summary}${closing}`,
        sharedSentence: "我没有完全整理好自己，但至少把今天留了下来。"
      };
    }
  );

  return {
    title: result.title,
    subtitle: "",
    tone,
    body: result.body,
    sharedSentence: result.sharedSentence,
    qualityNotes: []
  };
}

export async function adjustDiaryDraft(
  rawContext: RawDayContext,
  preprocessed: PreprocessedInput,
  profile: DayProfile,
  currentDraft: DiaryDraft,
  instruction: string,
  tone: GenerationTone,
  preferences: UserPreferences
): Promise<DiaryDraft> {
  const result = await localModelClient.generateJson<DiaryGeneratorResult>(
    {
      system: prompts.adjustDraftSystem,
      prompt: buildAdjustDraftPrompt(rawContext, preprocessed, profile, currentDraft, instruction, tone, preferences),
      stage: "adjust_draft"
    },
    () => ({
      title: currentDraft.title,
      body: instruction.includes("更短")
        ? currentDraft.body.slice(0, 120).replace(/。[^。]*$/, "。")
        : currentDraft.body,
      sharedSentence: currentDraft.sharedSentence
    })
  );

  return {
    ...currentDraft,
    title: result.title,
    body: result.body,
    sharedSentence: result.sharedSentence,
    tone,
    qualityNotes: [...currentDraft.qualityNotes, `按要求调整：${instruction}`]
  };
}
