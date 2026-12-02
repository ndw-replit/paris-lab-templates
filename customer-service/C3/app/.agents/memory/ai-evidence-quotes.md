---
name: AI evidence quote guard
description: How the AI scoring route keeps evidence quotes verbatim and why speaker labels must be stripped.
---

The model often prefixes quotes with the speaker label it saw in the prompt ("Agent: Done, moved to…"), which made a strict verbatim check drop valid evidence and mark criteria "evidence missing".

**Rule:** strip speaker labels / wrapping quote marks, match case- and typography-insensitively within a single turn, then return the transcript's own exact substring (never the model's copy). Unmatched quotes are dropped and the criterion is marked evidence missing.

**Why:** the brief requires exact strings to survive (e.g. "Tuesday 9–11am" with an en dash, TK-5031, CN-221) and evidence must never be invented.

**How to apply:** any change to the transcript format sent to the model, or to the quote guard, must be re-checked with QA-03 and QA-05 to confirm quotes come back verbatim.
