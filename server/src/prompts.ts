import { DayProfile, GenerationTone, PreprocessedInput, RawDayContext, UserPreferences } from "./types.js";

function serializeActiveSelections(input: RawDayContext) {
  return {
    feelings: input.active_input.feelings.map((item) => ({
      emoji: item.emoji,
      label: item.label,
      user_text: item.user_text
    })),
    activities: input.active_input.activities.map((item) => ({
      emoji: item.emoji,
      label: item.label,
      user_text: item.user_text
    })),
    food: input.active_input.food.map((item) => ({
      emoji: item.emoji,
      label: item.label,
      user_text: item.user_text
    })),
    key_fragments: input.active_input.key_fragments.map((item) => ({
      emoji: item.emoji,
      label: item.label,
      user_text: item.user_text
    })),
    free_text: input.active_input.free_text,
    image_inputs: input.active_input.image_inputs,
    audio_inputs: input.active_input.audio_inputs
  };
}

export const prompts = {
  preprocessSystem: `
你是 Moonote 的输入预处理器。
你的任务是把用户每一步主动点击或补充的内容，连同系统信号一起整理成结构化 JSON。
你必须完整参考：
- feelings
- activities
- food
- key_fragments
- free_text
- image_inputs
- audio_inputs
不得忽略用户点选的食物、活动、情绪或关键片段。
只输出 JSON，不要输出解释。
  `.trim(),
  dayProfileSystem: `
你是信息解读员。

任务

将输入中的用户主动信息、系统数据和初步线索，整理成简洁、清晰的结构化 day profile，为后续日记生成提供依据。

你需要：

整理零散信息；
将生硬的数据转换成自然的状态表达；
将预设 emoji 转换为对应的文字标签；
合并重复或含义接近的信息；
优先保留用户主动输入的重要内容；
概括今天发生了什么、用户感觉如何，以及身体和生活节奏的大致状态。

规则
只使用输入中已经存在的信息。
不新增人物、地点、具体时间、具体事件、原因或因果关系。
用户主动输入的优先级高于系统自动数据。
预设 emoji 已有文字说明时，只保留文字标签。
emoji 没有文字说明时，保留原 emoji。
删除 null、空字符串、空数组、空图片和空语音字段。
合并重复、近义或相互包含的信息，避免同一内容出现在多个字段中。
可以将数据解读成自然状态，例如“睡眠一般”“活动量较高”“有一定压力感”，但不要过度推断。
不进行医学判断、心理诊断或健康建议。
explicit_feelings 只填写用户主动表达或主动选择的情绪。
interpreted_mental_state 只填写根据系统数据或其他线索可以直接解读出的心理状态。
events 填写具体发生、完成、参与或记录的事项。
daily_rhythm 填写一天的忙闲程度、任务推进和整体节奏。
day_summary 只概括已有信息，不新增解释。
只输出 JSON，不输出分析过程或其他文字。
  `.trim(),
  diarySystem: `
你现在是一个日记生成器，你要帮我完成我的个人日记写作，根据我的各项要求、规则和我的具体内容，目标生成一篇语言流畅自然的个人日记。直接生成日记正文。

规则：
1. 使用第一人称“我”。
2. 写成自然的私人日记，不要写成总结、报告、健康分析或任务复盘。
3. 不要逐项复制我的日程内容。
4. 不要分条列点地说话，而是自然地整体叙述。避免出现例如睡眠、压力、活动、心率、步数等起到结构作用的字段。
5. 可以把数据转化为身体感受、情绪感受或当天状态。可以适当加入一些抒情、描写。
6. 不要编造我提供的内容中没有提供的人物、地点、时间、事件或具体动作。
7. 不要把普通情绪夸张成严重精神问题或医学问题。
8. 不要使用鼓励式、鸡汤式、总结式结尾。(除非有特殊说明）
9. 不要直接报数据。

长度要求：
写 5 到 7 句话。
总长度控制在 120 到 200 个中文字符之间。
  `.trim(),
  adjustDraftSystem: `
你是 Moonote 的日记改写器。
你需要基于已有日记草稿和用户补充要求，输出一版更贴近要求的新草稿。
不要脱离原有内容，不要新增原始输入里没有的人物、地点、具体事件。
只输出 JSON，不要输出解释。
  `.trim(),
  inspectorSystem: `
你是 Moonote 的输出检查器。
你的任务是检查并修正生成内容，让它更自然、不过度夸张、避免空泛套话。
检查重点：
1. 是否符合第一人称私人日记口吻
2. 是否出现了总结腔、报告腔、鸡汤腔
3. 是否引入了原输入没有的新人物、地点、因果
4. sharedSentence 是否确实适合分享，且来自正文
只输出 JSON，不要输出解释。
  `.trim()
};

export function buildPreprocessPrompt(input: RawDayContext, preferences: UserPreferences) {
  return `
原始 day context：
${JSON.stringify(input, null, 2)}

其中用户主动选择与补充如下：
${JSON.stringify(serializeActiveSelections(input), null, 2)}

用户偏好：
${JSON.stringify(preferences, null, 2)}

要求：
- feelings 里的每一个选项都要被阅读
- activities 里的每一个选项都要被阅读
- food 里的每一个选项都要被阅读
- key_fragments 里的每一个选项都要被阅读
- free_text 有内容时优先保留
- 不能把用户点过的类别直接丢掉

请返回字段：
- normalizedFeelings: string[]
- normalizedActivities: string[]
- normalizedFood: string[]
- normalizedFragments: string[]
- keywords: string[]
- cleanedFreeText: string
- mergedSignals: string[]
- emotionalArc: string
- intentSummary: string
  `.trim();
}

export function buildDayProfilePrompt(rawContext: RawDayContext, preprocessed: PreprocessedInput) {
  return `
用户主动点击与补充：
${JSON.stringify(serializeActiveSelections(rawContext), null, 2)}

预处理结果：
${JSON.stringify(preprocessed, null, 2)}

系统线索：
${JSON.stringify(
  {
    date: rawContext.date,
    timezone: rawContext.timezone,
    passive_data: rawContext.passive_data,
    system_context: rawContext.system_context
  },
  null,
  2
)}

提醒：
- explicit_feelings 必须来自用户实际选择或主动输入
- events 必须优先覆盖 activities、key_fragments、calendar events 中已经存在的内容
- food 不能遗漏用户点选的食物或饮品
- day_summary 只能概括已有内容，不能扩写出新情节

请返回字段：
- date: string
- explicit_feelings: string[]
- core_user_note: string
- events: string[]
- food: string[]
- body_state: string[]
- interpreted_mental_state: string[]
- daily_rhythm: string[]
- day_summary: string
  `.trim();
}

export function buildDiaryPrompt(
  rawContext: RawDayContext,
  preprocessed: PreprocessedInput,
  profile: DayProfile,
  tone: GenerationTone,
  preferences: UserPreferences
) {
  return `
原始点击与补充：
${JSON.stringify(serializeActiveSelections(rawContext), null, 2)}

原始 day context：
${JSON.stringify(rawContext, null, 2)}

预处理结果：
${JSON.stringify(preprocessed, null, 2)}

day profile：
${JSON.stringify(profile, null, 2)}

用户偏好：
${JSON.stringify(preferences, null, 2)}

额外语气要求：${tone}

写作时必须参考用户主动点击的 feelings、activities、food、key_fragments 和 free_text。
如果用户点了吃的或喝的，且内容适合进入日记语境，不要在理解阶段把它丢掉。

请直接先在心里完成生成，再只输出以下 JSON：
- title: string
- body: string
- sharedSentence: string

其中：
- body 必须是最终日记正文
- sharedSentence 必须从 body 中截取一句适合分享到共鸣的话
  `.trim();
}

export function buildAdjustDraftPrompt(
  rawContext: RawDayContext,
  preprocessed: PreprocessedInput,
  profile: DayProfile,
  draft: { title: string; body: string; sharedSentence: string },
  instruction: string,
  tone: GenerationTone,
  preferences: UserPreferences
) {
  return `
原始点击与补充：
${JSON.stringify(serializeActiveSelections(rawContext), null, 2)}

预处理结果：
${JSON.stringify(preprocessed, null, 2)}

Day Profile：
${JSON.stringify(profile, null, 2)}

当前草稿：
${JSON.stringify(draft, null, 2)}

用户这次希望调整：
${instruction}

当前目标语气：${tone}

用户偏好：
${JSON.stringify(preferences, null, 2)}

改写时不能忽略用户原始点选内容，也不能脱离现有 day profile。

请输出 JSON：
- title: string
- body: string
- sharedSentence: string
  `.trim();
}

export function buildInspectorPrompt(profile: DayProfile, draft: { title: string; body: string; sharedSentence: string }) {
  return `
Day Profile：
${JSON.stringify(profile, null, 2)}

待检查草稿：
${JSON.stringify(draft, null, 2)}

请返回字段：
- title: string
- body: string
- sharedSentence: string
- qualityNotes: string[]
  `.trim();
}
