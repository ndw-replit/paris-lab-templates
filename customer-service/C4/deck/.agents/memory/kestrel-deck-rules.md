---
name: Kestrel SLA deck rules
description: Standing content and rebrand rules for the Kestrel Facilities SLA & Backlog Dashboard business-case slide deck.
---

- The deck is a reusable template for live executive workshops; it gets rebranded per customer.
- Company name and every palette colour live only in the deck's brand config file (applied as CSS variables at startup). Never hard-code hex values or the company name in slides or CSS.
  **Why:** the user asked that the deck be rebranded with one edit.
  **How to apply:** any new slide or chart reads colours via the theme tokens / CSS variables and the company name from the brand config.
- Never show the words demo, sample, synthetic, mock, fictional or test anywhere visible (slides, manifest titles, page title/meta). Present figures confidently as the business case.
  **Why:** the user asked.
- Use only the facts and numbers the user supplied; no invented ticket IDs, names, times or extra stats. Simple arithmetic from supplied data (e.g. headroom = SLA − actual) is acceptable.
  **Why:** the user asked.
- Do not publish this project.
  **Why:** the user asked.
