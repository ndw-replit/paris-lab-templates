---
name: Deck rebrand and content rules
description: How the Onboarding Hub deck is rebranded and which content limits the user set
---
Company name, product name and colours live only in src/brand.ts of the deck; applyBrand() writes them into the CSS variables at startup, and charts use var(--slide-*) rather than hex values.
**Why:** the user asked that the deck can be rebranded with one edit for executive workshops.
**How to apply:** any new slide must import names from brand.ts and use theme tokens; never hard-code the company name or hex colours in slide files.

The user restricted content to the facts and numbers they supplied (no invented roles, per-person sites or dates, handbook section numbers, or derived percentages) and banned the visible words demo, sample, synthetic, mock, fictional, test.
**Why:** the user asked.
