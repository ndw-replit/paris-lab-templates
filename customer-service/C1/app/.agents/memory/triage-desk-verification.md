---
name: Triage Desk verification approach
description: How to verify Triage Desk role/approval flows end to end, and preview quirks found while doing it.
---

- Signed-in-style role flows (role switcher, approvals, segregation of duties) cannot be checked with the screenshot tool, which only loads a fresh page. Use Playwright from `/mnt/pid2/node_modules/playwright` with Chromium at `/repl/tools/bin/chromium` against `http://localhost:80`, clearing localStorage first.
  **Why:** state lives in localStorage and the role switcher needs clicks.
  **How to apply:** close the ticket drawer (Escape) before clicking header controls; the drawer is modal and blocks them.
- Do not use `sticky` table headers inside `overflow-x-auto` wrappers; the wrapper becomes the scroll container and the header drifts over the first row.
- AI draft prompt: give the closing example in the target language, otherwise French drafts end with "Kind regards,".
