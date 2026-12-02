---
name: Browser click-through testing
description: How to drive real clicks in the app when the screenshot tool cannot interact
---

The screenshot tool cannot click, so role switches, approvals and the AI flow need a scripted browser.
A Chromium binary exists at `/repl/tools/bin/chromium`; install `playwright-core` in `/tmp/e2e` (outside the workspace) and launch it with `executablePath` and `--no-sandbox`, against `http://localhost:80`.

**Why:** verifying the approval workflow, segregation-of-duties notice, read-only role and French UI requires interaction, and nothing in the repo should depend on test tooling.
**How to apply:** clear localStorage first so the seed loads; close the starter drawer (Escape) before clicking the header, because the drawer overlay intercepts clicks.
