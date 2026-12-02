---
name: QA Scorer deck content rules
description: Content guardrails for the Kestrel Facilities QA Scorer business-case slides; read before editing any slide copy or figures.
---

- Use only the facts and numbers the user supplied; never add new statistics, euro values, dates or names.
  **Why:** the user said "use only these facts and numbers" and wants the figures presented as the business case.
  **How to apply:** any new copy must be traceable to the original brief (2% coverage, QA-01..QA-05 evidence, €120k = €80k + €40k, €60k year 1, 6-month payback, 1.0x ROI, 10-week rollout, go live 15 March 2027).
- Never show the words demo, sample, synthetic, mock, fictional or test anywhere visible (slides, manifest titles/descriptions, HTML meta).
  **Why:** explicit user rule.
- The five scoring criteria were not named by the user; the review-screen slide uses labels derived from the evidence (Empathy, Accurate answer, Resolution, Timed next step, Reference number) and shows no invented numeric scores (gaps flagged, total awaiting team-lead approval).
  **Why:** inventing per-criterion scores would break the "only these numbers" rule.
- Positive examples (QA-01, QA-03, QA-05) are "evidenced strengths", never perfect or 25/25. The "What it cost recently" slide carries no cash figure.
- Company name and colours live in one rebrand file (brand.ts) applied to CSS variables at startup; never hard-code brand hex values in slides.
  **Why:** the deck is a starting template for live executive workshops and must be rebrandable with one edit.
- The user does not want the deck published.
