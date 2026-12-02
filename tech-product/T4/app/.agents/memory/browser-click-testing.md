---
name: Browser click-through testing in this workspace
description: How to run scripted UI checks (clicks, tooltips, downloads) against the preview when the screenshot tool cannot interact.
---

Scripted UI checks work with `playwright-core` installed in a scratch dir outside the repo (e.g. `/tmp/pwtest`, `npm i playwright-core`) and the system Chromium at `/repl/tools/bin/chromium` (launch with `--no-sandbox`), hitting `http://localhost:80/`.

**Why:** the screenshot tool cannot click, hover or open dialogs, and the Spreadsheet-to-App Factory acceptance checks (role gating tooltips, segregation of duties, submit/approve/reject flow, threshold change, CSV export, AI draft and Retry) all need interaction.

**How to apply:** set the person/lang in localStorage (`kestrel-app-factory:person`, `:lang`) before navigating instead of clicking the role switcher; disabled buttons are wrapped in a span, so hover the parent element to read the tooltip. Keep the scratch install out of the workspace.
