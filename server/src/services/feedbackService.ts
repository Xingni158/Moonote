import { FeedbackPayload, UserPreferences } from "../types.js";

export function applyFeedback(preferences: UserPreferences, feedback: FeedbackPayload): UserPreferences {
  const nextStyleNotes = [...preferences.styleNotes];

  if (feedback.accuracy === "不太像") {
    nextStyleNotes.push("继续提高贴近用户语气的程度");
  }

  if (feedback.style?.includes("太夸张")) {
    nextStyleNotes.push("压低抒情强度");
  }

  if (feedback.style?.includes("太平淡")) {
    nextStyleNotes.push("增加一点具体感受层次");
  }

  if (feedback.style?.includes("不像我的语气")) {
    nextStyleNotes.push("更接近日常表达，不要过分修辞");
  }

  if (feedback.style?.includes("太总结")) {
    nextStyleNotes.push("少一点总结腔，多一点当下感");
  }

  if (feedback.style?.includes("太长")) {
    nextStyleNotes.push("篇幅再收短一点");
  }

  return {
    ...preferences,
    preferredTone: feedback.preferredTone ?? preferences.preferredTone,
    styleNotes: Array.from(new Set(nextStyleNotes)).slice(-8),
    recentFeedback: [
      {
        at: new Date().toISOString(),
        accuracy: feedback.accuracy,
        note: feedback.note,
        style: feedback.style ?? []
      },
      ...preferences.recentFeedback
    ].slice(0, 10)
  };
}
