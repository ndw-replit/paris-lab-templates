---
name: AI brief drafting model choice
description: Why the brief-drafting route uses gpt-5.4-mini with reasoning_effort "none" and strict JSON schema output.
---

The user required a "fast model" that "returns within seconds". Measured on 2026-12-01 with a full Rhone Metro evidence pack (~12 items, 6 sections):
- gpt-5.4-mini, reasoning_effort "none": ~8-9 s, quality good in EN and FR.
- gpt-5.4-mini, reasoning_effort "low": ~9-11 s, similar quality.
- gpt-5-mini "minimal" was slower than gpt-5.4-mini for short prompts.

**Why:** output length (~1.5k tokens) dominates latency; reasoning adds little for this extraction task.

**How to apply:** keep "none" unless quality regresses. The prompt must spell out locale formatting (€ symbol, French dates) or the model leaves "EUR 2,500" and English dates inside French text. Never add canned fallback text on failure (user requirement): return 502 `{ error }`.
