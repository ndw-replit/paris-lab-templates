---
name: Browser click-through testing in this workspace
description: How to run real interaction tests (clicks, role switches, dialogs) when the screenshot tool can't interact
---
The screenshot tool cannot click, so interaction checks (role permissions, approve/reject, dialogs, AI brief error + Retry) were verified with a throwaway Playwright script.

**How to apply:** `npm i playwright-core` in a /tmp folder (not the workspace) and launch with `executablePath: '/repl/tools/bin/chromium'`, `args: ['--no-sandbox']`, against `http://localhost:80/`. Close the register drawer (press Escape, sometimes twice when a tooltip is open) before clicking header controls, because the modal overlay blocks them. Use `page.route` to force a 502 on `/api/ai/renewal-brief` to test the error path.

**Why:** the user requires every page and role rule to be checked in the preview before handover; this was the only way to exercise clicks.
