---
name: AI gap-resolution model speed
description: Which Replit AI Integrations model to use for the live-workshop AI draft, and why.
---

Use `gpt-5.4-mini` (default reasoning) for the "Draft gap resolution" route.

**Why:** the client requires the AI draft to return "within seconds" during live 20-minute executive workshops. Measured on 2026-12-01 with the real prompt: `gpt-5-mini` with `reasoning_effort: "minimal"` took ~11 s; `gpt-5.4-mini` took ~2.2–3 s with good EN/FR output. `gpt-5-nano` was also fast but is a weaker writer.

**How to apply:** if the prompt grows or the model is swapped, re-time a VR-18 call with curl against `localhost:80/api/ai/gap-resolution` and keep it under ~5 s.
