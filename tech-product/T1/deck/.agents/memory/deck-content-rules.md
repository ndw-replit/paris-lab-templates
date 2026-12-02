---
name: Prototype Studio deck content rules
description: Standing rules from the user for the Kestrel Facilities "Prototype Studio" executive deck (wording, facts, rebranding, publishing).
---

- Never show the words demo, sample, synthetic, mock, fictional or test anywhere visible in the deck (slides, manifest titles/descriptions, speaker notes).
- Use only the facts and numbers the user supplied; present them confidently as the business case. Time released is capacity value, not headcount reduction.
- Company name, product name, colours and font live in one file (`src/brand.ts`) so the deck can be rebranded with one edit; slides and chart fills must read from it / the CSS variables, never hardcode brand hex values or the company name.
- Do not publish the deck unless the user asks.

**Why:** the user stated these rules; the deck is the starting template for live executive workshops and gets rebranded per audience.
**How to apply:** check every slide edit or new slide against these before finishing; grep for the banned words after edits.
