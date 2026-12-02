---
name: Browser regression testing
description: How to drive the web app headless for multi-step, multi-role checks the screenshot tool can't do.
---

The screenshot tool can't click, so role switching, approvals, AI drafts and reset were verified with a headless browser script instead.

- Install `playwright-core` in a scratch folder outside the workspace (e.g. /tmp) — don't add it to the project.
- Launch with `executablePath: '/repl/tools/bin/chromium'` and `--no-sandbox`; hit `http://localhost:80/` (the shared proxy), clear localStorage first so the seed loads.
- The app exposes `data-testid` on every interactive control, so scripts can target them directly.

**Why:** the user requires every page and workflow to work in the preview before handoff; this covers clicks and permissions the static screenshot can't.
