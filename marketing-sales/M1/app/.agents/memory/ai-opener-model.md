---
name: AI call-opener model choice
description: Which model the Draft call openers route uses and why
---
Use `gpt-5.4-mini` with `reasoning_effort: "none"` for the call-opener route.

**Why:** measured on 2026-12-01 for five openers: about 1–3 s, versus about 5–7 s for `gpt-5-mini` (minimal reasoning). The app is shown live in 20-minute executive workshops, so speed matters. `gpt-5-nano` was faster but its output quality was weaker.
**How to apply:** keep the prompt rule that bans bracketed fill-ins like [Name]; without it the models insert them.
