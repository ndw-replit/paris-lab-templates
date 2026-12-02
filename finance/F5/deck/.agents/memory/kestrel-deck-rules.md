---
name: Kestrel business case deck rules
description: Standing content and branding rules for the Payroll & Expense Audit Checker executive deck (workshop template).
---

- Company name, colours and font live only in the deck's theme file and are applied as CSS variables at load; slide files and index.css hold no brand hex codes or company name.
  **Why:** the user wants the deck rebranded with one edit, because it is the starting template for live executive workshops.
  **How to apply:** any new slide or edit must read colours via Tailwind tokens / CSS variables and the company name from the theme file.

- Never show the words demo, sample, synthetic, mock, fictional or test anywhere visible (slides, manifest titles/descriptions, page title/meta). Present figures confidently as the business case.
  **Why:** the user asked.
  **How to apply:** grep visible copy for these words after every edit.

- Use only the facts and numbers the user supplied (no derived counts or extra figures). Savings are annual company-wide projections, not €739 × 12.
  **Why:** the user asked.
