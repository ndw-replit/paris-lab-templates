---
name: Scripted browser checks
description: How to run interactive (click/role-switch/FR) checks of the web app from the shell, and quirks hit while doing it.
---

The Screenshot tool cannot click, switch roles, or set the EN/FR toggle (state lives in localStorage). For interactive verification, install `playwright-core` into a temp dir outside the workspace (e.g. /tmp/e2e) and launch the system Chromium at `/repl/tools/bin/chromium` with `--no-sandbox`, targeting `http://localhost:80/`.

**Why:** verifying role permissions, approvals, AI drafting, notifications and French text all need clicks and persisted browser state.

**How to apply:**
- Use the `data-testid` attributes already on the app's buttons, rows and inputs.
- After an action shows a toast while a drawer is open, the first Escape closes the toast, not the drawer (Radix layers stack). Press Escape until no `[role=dialog]` remains before clicking header controls.
- A fresh browser context starts from the seed, so tests are repeatable without using "Reset workspace".
