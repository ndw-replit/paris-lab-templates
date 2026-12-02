---
name: Browser E2E testing recipe
description: How to click-test the Compliance Checker UI end-to-end from the shell (headless Chromium is available).
---

Headless click-through tests work with `playwright-core` installed in a scratch dir under /tmp plus the system Chromium at `/repl/tools/bin/chromium` (launch with `executablePath` and `--no-sandbox`), against `http://localhost:80/`.

**Why:** the Screenshot tool cannot click, and role switching / approval flows need interaction to verify (roles, segregation of duties, evidence closing gaps only after approval).

**How to apply:**
- Clear `localStorage` first to start from the seed; the audit trail survives "Reset workspace" but not a localStorage clear.
- Side sheets (supplier drawer, gap/review panels) are modal and block header clicks; press Escape before using the role switcher.
- The UI exposes `data-testid`s on KPIs, board columns, gap cards, review rows and every gated button.
