# Moonote Proposal Summary

## Project Goal
Moonote is a privacy-aware AI-assisted journaling prototype that transforms lightweight multimodal personal data and minimal self-reflection into personalized diary entries.

## Problem
Traditional journaling is valuable but hard to sustain. Many users lack the time, energy, or habit to write long daily reflections.

## Core Innovation
- Multimodal input: mood tags, short reflections, sleep, activity, mobility/context, heart rate/stress.
- Day profile: converts raw inputs into an interpretable structured profile.
- Local LLM generation: uses a local small language model, later through Ollama.
- Feedback personalization: adapts future diary style based on user feedback.
- Privacy-aware design: local-first processing and minimal cloud dependency.

## MVP Scope
The first prototype should use manual inputs and mock passive data.
It should demonstrate:
Input → Day Profile → Local LLM Prompt → Diary Generation → User Feedback → Personalization Preferences

## First Version
- React + Vite frontend
- Node.js + Express backend
- Mock diary generator first
- Ollama integration later
- No real health API integration yet
- Clear demo-friendly UI

## Later Version
- Ollama-based local LLM generation
- Health app interface simulation
- More advanced personalization logic
- Usability testing and evaluation

