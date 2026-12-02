---
name: CRM click-through testing and UI gotchas
description: How to run headless click-through tests of the Kestrel CRM, and UI rules learned from them.
---

## Headless click-through testing
Playwright/puppeteer are not in the project. Install `puppeteer-core` in a scratch dir under /tmp (not the workspace) and launch with `executablePath: '/repl/tools/bin/chromium'`, `--no-sandbox`. Hit `http://localhost:80/...` and drive the app through its `data-testid` attributes.
**Why:** the screenshot tool cannot click, and role/approval flows need many interactions.
**How to apply:** whenever role rules, segregation of duties, digest or audit behaviour need re-verifying after changes. Clear localStorage first so the seed loads.

## Toasts sit top-right, below the header
Toasts were moved from bottom-right to top-right under the header.
**Why:** at bottom-right a toast (e.g. after "Draft next step") covered the drawer's "Save and submit" button, so the click silently did nothing.
**How to apply:** don't move toasts back to the bottom while drawers keep their action buttons in a bottom footer.

## French UI must not show English server text
The AI error box shows a translated hint; the raw server error is only in a hover title.
**Why:** server error strings are English and appeared inside the French UI.
