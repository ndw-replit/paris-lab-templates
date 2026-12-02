---
name: Campaign Launchpad deck rules
description: Standing content and rebrand rules the user set for the Kestrel Facilities business-case slide deck.
---

- Never show the words demo, sample, synthetic, mock, fictional or test anywhere visible in the deck (slides, manifest titles/descriptions). Also avoid words containing them (demonstrate, example, latest).
  **Why:** the user asked; the deck is presented to executives as the real business case.
  **How to apply:** grep slide files, brand file and manifest for these strings after every edit.
- Use only the facts and numbers the user supplied; present figures confidently, no hedging.
  **Why:** the user asked.
- Company name, colours and font live in one rebrand file (`src/brand.ts`), applied to the CSS variables at startup. Slides use theme tokens only, never hardcoded hex.
  **Why:** the deck is the starting template for live executive workshops and must be rebrandable with one edit.
  **How to apply:** any new slide or colour must read from that file, not add a second source of truth in index.css.
- Do not publish the deck and do not ask the user questions during builds unless blocked.
  **Why:** the user asked.
