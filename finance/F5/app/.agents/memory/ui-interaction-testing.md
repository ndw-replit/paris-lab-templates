---
name: Interactive UI testing in this workspace
description: How to verify clicks, role switches and dialogs when the screenshot tool cannot interact.
---
The screenshot tool can't click, switch roles, or read localStorage-driven state, so it can't verify the workflow (role switch → submit → approve, FR toggle, AI draft, reset).

**What works:** install `playwright-core` in a scratch dir outside the repo (e.g. `/tmp/e2e`) and launch with `executablePath: "/repl/tools/bin/chromium"`, `args: ["--no-sandbox"]`, against `http://localhost:80/`. The UI exposes `data-testid`s on all actions (`button-user-menu`, `menu-user-<userId>`, `button-lang-fr`, `button-ai-draft`, `button-approve`, etc.).

**Why:** this caught real layout bugs (inline spans without whitespace forming unbreakable runs that overflowed the audit table) that static screenshots missed.

**How to apply:** clear localStorage at the start and end of a run; it is the headless browser's own storage, not the user's preview. Close drawers with repeated Escape (the first Escape may only dismiss a tooltip). Use `page.route` to simulate AI route failures and check the error and Retry path.
