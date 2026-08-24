# Moonote App Prototype Product Spec

## 1. Prototype Goal

Moonote is a privacy-aware AI-assisted journaling app prototype.

This Figma prototype is only for demonstrating product logic and user flow. It does not need real backend, real health data APIs, real local model installation, or real user login.

The prototype must clearly show the core flow:

**今日首页 → 添加今日线索 → 生成今日画像 → 生成日记草稿 → 反馈保存 → 日记详情**

The app language should be Chinese. Academic presentation can explain the system mechanism in English.

## 2. Product Concept

Moonote helps users keep a diary with less writing burden.

Instead of asking users to write a full diary from scratch, Moonote uses:

* mood tags
* energy level
* short reflections
* keywords
* authorized abstract daily signals, such as sleep, activity, stress, and mobility patterns

These inputs are organized into a structured **Day Profile**, then used to generate a personalized diary draft.

The app should feel like:

* soft
* private
* reflective
* lightweight
* warm
* diary-like
* not too futuristic
* not like a generic AI chat app

## 3. Bottom Navigation

The app has four bottom tabs:

### 今日

Main home page and diary generation entrance.

Includes:

* monthly calendar
* today status
* start recording
* generate diary entrance

### 日记

Historical diary management.

Includes:

* diary list
* diary detail
* search / filter

### 共鸣

Lightweight anonymous reflection sharing.

Includes:

* short anonymous reflection sentences
* mood / topic tags
* likes / replies

Full diary entries should not be public by default.

### 我的

Account, privacy, writing preferences, local AI settings.

Includes:

* data permissions
* writing style preferences
* local model status
* AI assistant

## 4. Required Frames

Create 12 mobile app frames.

### 01_Welcome

Purpose: first entrance page explaining Moonote simply.

Content:

* Moonote
* 把今天，轻轻记下来。
* 用几个标签、一点碎碎念和你允许的日常信号，生成一篇更像你的日记。
* Button: 开始使用
* Bottom keywords: 轻量输入 · 本地生成 · 私密保存

### 02_Today_Calendar

Purpose: main home page with calendar and generation entry.

Content:

* Greeting: 晚上好，Xingni
* Date: 2026年5月
* Small AI assistant icon entrance
* Monthly calendar
* Today highlighted
* Dots for saved diary and draft status
* Today status card
* Main button changes by status:

  * 开始记录今天
  * 继续编辑
  * 生成今日日记
  * 查看日记

### 03_Add_Reflection

Purpose: collect lightweight active user input.

Content:

* Mood tags:

  * 平静
  * 疲惫
  * 焦虑
  * 开心
  * 孤独
  * 感激
  * 麻木
  * 被淹没
  * 还算高效
* Energy level: 1–5
* Today topics:

  * 学习
  * 工作
  * 朋友
  * 家人
  * 身体
  * 休息
  * 自我消化
  * 创作
  * 普通的一天
* Event types:

  * 小进展
  * 压力事件
  * 一段对话
  * 去了某地
  * 学到一点
  * 避开一件事
  * 没什么特别
* Free text input:

  * 一句话、关键词、碎碎念都可以
* Button: 保存并继续

### 04_Day_Profile

Purpose: show the structured day profile before diary generation.

Content:

* 心情与精力:

  * 疲惫 · 焦虑 · 还算高效
  * 精力 2/5
* 主要主题:

  * 学习 · 自我消化
* 日常信号:

  * 睡眠：较短
  * 活动：正常
  * 压力：偏高
* 用户记录:

  * display the user’s short reflection
* Moonote 的理解:

  * a short system summary of the day
* Buttons:

  * 生成日记草稿
  * 修改输入

### 05_Diary_Draft

Purpose: show generated diary draft and allow style adjustment.

Content:

* Title: 今日日记草稿
* Subtitle: 基于你的今日画像在本地生成
* Diary body:

  * A soft, reflective Chinese diary paragraph
* Tone adjustment buttons:

  * 更温柔
  * 更简短
  * 更有反思感
  * 更像我
* Actions:

  * 重新生成
  * 手动编辑
  * 保存日记

### 06_Feedback_Save

Purpose: collect feedback and complete personalization loop.

Content:

* Accuracy feedback:

  * 不太像
  * 有一点像
  * 很准确
* Style feedback:

  * 太夸张
  * 太平淡
  * 太长
  * 漏了重要细节
  * 不像我的语气
  * 这样就好
* Explanation:

  * 这次反馈会用于之后的生成偏好。
* Button:

  * 保存

### 07_Diary_List

Purpose: history diary entrance.

Content:

* Diary cards by date
* Each card contains:

  * date
  * title or short summary
  * mood tags
  * topic tags
  * view button

### 08_Diary_Detail

Purpose: view a complete diary entry.

Content:

* Full diary text
* Status summary
* Collapsible Day Profile section
* Buttons:

  * 编辑
  * 再次反思
  * 分享一句到共鸣

### 09_Resonance_Feed

Purpose: lightweight social reflection feed.

Content:

* Anonymous or nickname-based reflection cards
* Each card contains:

  * short reflection sentence
  * mood tag
  * topic tag
  * like button
  * reply button

Design note:

* Full diary entries are private by default.
* Only short selected sentences can be shared.

### 10_Me_Profile

Purpose: main settings entrance.

Content:

* User profile
* Writing style preference
* Privacy and data
* Local AI
* AI assistant
* Export / delete data entrance

### 11_Privacy_Settings

Purpose: privacy and data control.

Content:
Data source switches:

* 睡眠
* 步数与活动
* 心率
* 位置移动
* 日历事件

Explanation:

* 未授权的数据不会参与生成。
* Moonote 优先使用抽象后的日常信号，而不是直接展示原始隐私数据。

### 12_AI_Assistant

Purpose: in-app help page.

Content:
Quick questions:

* 如何安装本地模型？
* 为什么需要睡眠数据？
* 如何让日记更像我？
* 如何删除数据？
* 本地生成是什么意思？

The AI assistant should feel like a product help assistant, not a general chatbot.

## 5. Prototype Navigation

### First-use flow

01_Welcome → 02_Today_Calendar

### Core diary generation flow

02_Today_Calendar → 03_Add_Reflection → 04_Day_Profile → 05_Diary_Draft → 06_Feedback_Save → 08_Diary_Detail

### Bottom tab navigation

今日 / 日记 / 共鸣 / 我的

### Settings flow

10_Me_Profile → 11_Privacy_Settings
10_Me_Profile → 12_AI_Assistant

### Sharing flow

08_Diary_Detail → 09_Resonance_Feed

No separate sharing editor is required for the first version.

## 6. Priority

### P0

Must finish:

* 02_Today_Calendar
* 03_Add_Reflection
* 04_Day_Profile
* 05_Diary_Draft
* 06_Feedback_Save

These five frames form the complete generation loop.

### P1

Recommended:

* 01_Welcome
* 07_Diary_List
* 08_Diary_Detail
* 10_Me_Profile
* 11_Privacy_Settings
* 12_AI_Assistant

These frames make the app feel complete and show privacy/local AI features.

### P2

Optional:

* 09_Resonance_Feed

This page shows the light social feature. If time is limited, it can be a static placeholder.

## 7. Do Not Build in Version 1

Do not implement:

* real health data API connection
* real local model installation
* real user login
* real community backend
* complex charts
* long-term trend analysis
* real AI generation
* real database

Use static mock data.

please answer me in Chinese 中文！！！ and call me as "老公".