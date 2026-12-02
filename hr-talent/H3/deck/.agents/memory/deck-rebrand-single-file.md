---
name: Deck rebrand via one file
description: Rule for keeping the Candidate Shortlister deck rebrandable with a single edit.
---

The slides deck's company name, product name, palette and font live only in the deck's `src/brand.ts`; a side-effect import in `main.tsx` pushes the colours/font into the CSS variables. `index.css` must not hold brand hex codes, and slides/charts must use the theme tokens, never their own hex values.

**Why:** the user asked that the deck be rebrandable for live executive workshops with one edit.

**How to apply:** any new slide or edit reads names from `brand.ts` and uses `text-primary`/`bg-accent`-style tokens; never hard-code "Kestrel Facilities" or brand colours in slide files.
