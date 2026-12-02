---
name: Legacy Rebuilder deck content rules
description: User's standing copy rules for the Kestrel Facilities / Legacy Rebuilder executive deck (banned words, facts-only, rebrand file).
---

- Never show the words demo, sample, synthetic, mock, fictional or test anywhere in the deck (slides, manifest, page title). Treat them as substrings too (e.g. "demonstrate", "latest").
- Use only the facts and numbers the user supplied; no invented explanations, figures, dates or contacts. Present figures confidently as the business case.
- Company name and colours must stay in one rebrand file (src/brand.ts in the deck); slides read the name from it and never hard-code brand hex values.
- Don't publish the deck unless asked.

**Why:** the user asked (deck is the starting template for live executive workshops and gets rebranded per customer).
**How to apply:** any edit to the deck; grep for the banned substrings before finishing.
