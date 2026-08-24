# Moonote UI Guideline

## 0. Purpose

This guideline defines the basic UI and Figma prototype rules for Moonote.

It is for both the project team and Codex.

This file is not a full product specification.
It should guide how the prototype is edited, structured, cleaned, and checked.

Codex must read this file before editing the Figma prototype.

## 1. Editing Scope

Only edit what the user explicitly asks to edit.

Do not revise unrelated frames, components, or flows.

If the user asks to edit one page, only edit that page.

Do not:

* redesign the whole prototype from scratch
* rename unrelated frames
* remove useful UI content
* change the product logic without permission
* “improve” unrelated pages
* add new pages unless explicitly requested

Follow the user’s current instruction first.

## 2. Prototype Goal

Moonote is a Chinese mobile app prototype for lightweight journaling.

The prototype should clearly support a mobile app flow, not a slide-style explanation.

The interface should feel like a real app screen, with clear structure, readable UI, and complete actions.

The prototype should not look like:

* a proposal page
* a tutorial page
* a marketing website
* a generic AI chatbot
* a low-fidelity empty wireframe
* a broken auto-generated layout

## 3. Frame Rules

Use the same mobile frame size for all app screens:

* 390 × 844

Do not add a phone status bar unless the user explicitly asks for it.

Each frame should have:

* clear page structure
* readable page title or screen focus
* complete main content
* visible primary action
* correct navigation target if needed

Do not leave a page visually empty after removing text.

Removing unnecessary text does not mean removing functional UI content.

## 4. Layout Rules

Use proper Figma layout structure.

Each screen should use one main vertical Auto Layout container.

Main content should follow a clear top-to-bottom reading order.

Use consistent spacing:

* page horizontal padding: 20px
* section gap: 16px or 20px
* card padding: 16px
* small item gap: 8px
* primary button height: around 48px
* bottom navigation height: around 72px

Avoid random spacing values.

Do not manually stack major sections with absolute positioning when Auto Layout should be used.

If the page content is long:

* make the main content scrollable
* keep the bottom navigation fixed
* leave enough bottom spacing
* do not shrink text too small just to fit everything

## 5. Card Rules

Cards should be consistent and structurally reliable.

Each card should:

* use Auto Layout
* have automatic height
* stay within page margins
* contain readable text
* have enough internal padding
* never overlap with other cards
* never clip text, chips, or buttons

Do not use fixed card height when the content may change.

If a section has multiple chips, paragraphs, or buttons, the card must expand naturally.

## 6. Text and Font Rules

Use Simplified Chinese for all visible UI text unless the user asks otherwise.

Use a Chinese-supported font:

1. PingFang SC
2. Noto Sans CJK SC
3. Microsoft YaHei

Layer names can be English, but visible UI text should be Chinese.

Do not use emoji or special symbols unless the user explicitly asks for them.

Before finishing, check:

* no garbled Chinese text
* no missing characters
* no square boxes
* no clipped Chinese text
* no broken punctuation
* no unreadable tiny text

## 7. UI Writing Rules

The interface should only contain text that helps the user understand or complete the current action.

Do not add explanatory text unless it is needed for the current interaction.

Remove:

* decorative keywords
* repeated slogans
* long helper text
* feature explanations on every page
* marketing-style phrases
* proposal-like descriptions
* repeated privacy or AI explanations
* labels that explain obvious UI elements

Keep:

* page titles
* section titles
* status text
* button text
* form labels
* short empty-state text
* necessary privacy notes only where relevant

Important rule:

界面文案只服务于当前操作，不负责解释整个项目。

## 8. Button Rules

Each page should have a clear primary action when the page requires user action.

Primary buttons should:

* be visually obvious
* use consistent height
* be easy to tap
* not be hidden behind the bottom navigation
* represent the next step of the page

Secondary actions should:

* be visually lighter
* not compete with the primary action
* not make the daily journaling process feel unnecessarily long

Do not create multiple competing primary buttons on one page.

## 9. Chips and Tags

Chip groups should:

* wrap correctly
* stay inside their parent card
* use readable Chinese text
* use consistent spacing
* show selected and unselected states clearly if needed

Do not let chips overflow, overlap, or get clipped.

Do not use emoji chips unless explicitly requested.

## 10. Bottom Navigation

Bottom navigation should be consistent across main app pages.

Tabs:

* 今日
* 日记
* 共鸣
* 我的

Rules:

* fixed at the bottom
* same style across pages
* active tab clearly marked
* must not cover body content
* must not float randomly
* must not overlap with cards or buttons

Do not show bottom navigation on a pure landing page unless the user requests it.

## 11. Visual Density Rule

The prototype should not become empty after cleanup.

When removing unnecessary copy, keep enough structure for the page to feel like a real mobile app screen.

Do not create pages that only contain:

* one title
* one button
* excessive blank space

A minimal page can still have:

* a clear layout
* a visual focal element
* a main action
* balanced spacing

Removing clutter does not mean deleting the page’s functional content.

## 12. AI / Product Explanation Rule

Moonote may involve AI, local generation, privacy, and personalization, but the app UI should not explain these ideas repeatedly.

Only mention these concepts when directly relevant:

* privacy settings page
* AI assistant page
* data permission page
* a short subtitle on generation-related pages, if needed

Do not make normal journaling pages feel like an AI workflow tutorial.

## 13. Pre-Edit Checklist

Before editing a frame, Codex should check:

1. Which frame did the user ask to edit?
2. What should stay unchanged?
3. What is the main action of this page?
4. What content is functional and should not be removed?
5. What text is unnecessary and can be removed?
6. Does the page already have a usable visual structure?

Do not start editing before identifying the target frame and edit scope.

## 14. Post-Edit Checklist

After editing, check the target frame carefully.

The final frame must have:

* correct frame size: 390 × 844
* no unrelated frame changes
* no garbled Chinese text
* no emoji unless requested
* no overlapping elements
* no clipped text
* no clipped chips
* no text outside cards
* no content hidden behind bottom navigation
* no broken bottom navigation
* no missing primary action
* no random spacing
* no low-fidelity empty layout
* no proposal-like explanatory clutter

If any of these issues appear, fix them before finishing.

## 15. How to Use This File with Codex

Use short prompts.

Example:

Read `ui-guideline.md` first.

Revise only `[frame name]`.

Follow the UI, text, layout, and Figma rules in `ui-guideline.md`.

Do not edit other frames.

Do not redesign from scratch.

Do not use emoji.

Use PingFang SC, Noto Sans CJK SC, or Microsoft YaHei for Chinese text.

Before finishing, run the post-edit checklist.
