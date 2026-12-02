---
name: Verifying role-specific UI in a real browser
description: How to check role switching, EN/FR and approval flows when the screenshot tool cannot interact or set localStorage.
---

The screenshot tool cannot click or set localStorage, so role-specific states (Internal Audit read-only, segregation of duties, French UI) can't be seen with it.

Working approach: install `playwright-core` outside the project (`/tmp/pw`, `npm i playwright-core`) and launch the system Chromium at `/repl/tools/bin/chromium` with `--no-sandbox`. Set the workspace localStorage keys (person, language, workspace store) before navigating, then drive the UI through its `data-testid`s.

**Why:** this keeps test tooling out of the project's dependencies and avoids adding a role-override URL parameter that could ship by accident.

**How to apply:** use this for end-to-end checks of permissions, approvals or language after changes to the brief builder or the permission matrix.
