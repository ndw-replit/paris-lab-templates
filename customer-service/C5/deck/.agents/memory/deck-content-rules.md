---
name: Visit Scheduler deck content rules
description: Standing user rules for the Kestrel Facilities / Visit Scheduler executive deck (wording bans, facts-only, rebrand file).
---

- Use only the facts and numbers the user supplied; never invent visit IDs, sites, times, technicians or euro figures. Matches are "eligible", never "confirmed".
- Never show the words demo, sample, synthetic, mock, fictional or test anywhere visible (slides, manifest titles, page title/meta).
- Do not publish the deck; do not ask the user questions during builds.
- Company name and all colours live in one file (artifacts/visit-scheduler-deck/src/brand.ts), applied at startup as CSS variables; slides must use theme tokens, never literal hex.

**Why:** the user stated these rules; the deck is a rebrandable template for live executive workshops.
**How to apply:** any edit to this deck, or any new deck built from it.
