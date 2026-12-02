---
name: Browser testing in this workspace
description: How to drive real-browser interaction checks of the web artifacts (Playwright setup, Chromium path, selector quirks).
---

Interaction checks are run with a throwaway Playwright script, not a project dependency.

- Install `playwright-core` in a scratch folder outside the project (e.g. `/tmp/pw`), and launch with `executablePath: '/repl/tools/bin/chromium'`, `args: ['--no-sandbox']`, against `http://localhost:80/`.
- Clear `localStorage` first; the app's whole workspace lives there, and stale state hides seed changes.
- Toasts are `ol li` elements (no `role="status"`), so read them through `document.querySelectorAll('ol li')`.
- Disabled controls are wrapped in a `Gate` span that intercepts pointer events; hover with `{ force: true }` to see the "why disabled" tooltip.

**Why:** the built-in screenshot tool cannot click, switch roles or open dialogs, and the user asked for every flow (roles, approvals, AI brief, CSV, reset) to be confirmed in the preview.
**How to apply:** for any change to permissions, workflow or translations, rerun a script like this before reporting back.
