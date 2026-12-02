---
name: HR desk click-through verification
description: How to run real browser click-through checks on the HR Request Desk without the screenshot tool's limits
---
Headless click-through checks work with playwright-core installed in /tmp (npm i playwright-core) pointed at executablePath /repl/tools/bin/chromium with --no-sandbox, against http://localhost:80.

**Why:** the screenshot tool cannot click, so role switching, SoD, reject-with-reason, CSV download and the AI draft flow can only be verified this way.

**How to apply:** clear localStorage first (state persists there). The request drawer is a modal sheet; close it (Escape, sometimes twice because a tooltip eats the first) before clicking the header role switcher. Every interactive element has a data-testid.
