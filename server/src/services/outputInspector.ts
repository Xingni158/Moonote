import { buildInspectorPrompt, prompts } from "../prompts.js";
import { localModelClient } from "./localModelClient.js";
import { DayProfile, DiaryDraft } from "../types.js";

type OutputInspectorResult = {
  title: string;
  body: string;
  sharedSentence: string;
  qualityNotes: string[];
};

export async function inspectDiaryOutput(profile: DayProfile, draft: DiaryDraft): Promise<DiaryDraft> {
  const result = await localModelClient.generateJson<OutputInspectorResult>(
    {
      system: prompts.inspectorSystem,
      prompt: buildInspectorPrompt(profile, draft),
      stage: "inspect"
    },
    () => ({
      title: draft.title.trim(),
      body: draft.body.replace(/\n{3,}/g, "\n\n").trim(),
      sharedSentence: draft.sharedSentence.trim(),
      qualityNotes: ["使用本地 fallback 检查器", "已清理多余空白"]
    })
  );

  return {
    ...draft,
    title: result.title,
    body: result.body,
    sharedSentence: result.sharedSentence,
    qualityNotes: result.qualityNotes
  };
}
