---
name: Browser testing recipe
description: How to run real click-through tests in this workspace when no testing tool is available
---
The screenshot tool cannot click, so interactive checks (role switching, wizard, approvals, AI dialog) were verified by scripting Chromium.

- Chromium binary: /repl/tools/bin/chromium. Install `playwright-core` in a scratch dir under /tmp (keep it out of the project).
- Launch args that work: --no-sandbox --disable-gpu --disable-dev-shm-usage. Set page.setDefaultTimeout(8000) or a single failure eats the shell timeout.
- Run long scripts in the background or under ~4 minutes; output only appears at the end when piped.
- `[data-testid^="slot-"]` also matches the container `slot-grid`; use tighter prefixes.
- Use page.route to fake a 502 from /api/ai/draft-brief to test the AI error + Retry path.

**Why:** a first run hung silently and several failures were selector mistakes, not app bugs.
**How to apply:** whenever an interaction needs verification before reporting done.
