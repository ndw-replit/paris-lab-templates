---
name: Click-through testing in this workspace
description: How to drive the real app in a headless browser to verify role gating, approvals and AI drafting
---
The screenshot tool cannot click, so interactive checks (role switch, approve/reject, tooltips, AI draft) were verified with `playwright-core` installed in `/tmp/pw` (outside the repo) and the system browser at `/repl/tools/bin/chromium` (`--no-sandbox`), hitting `http://localhost:80/`.

**Why:** keeps test tooling out of the project while still proving the workshop checks end to end.
**How to apply:** clear localStorage first; Radix drawers sometimes need Escape pressed twice when a tooltip is open; disabled actions are wrapped in a `gate-disabled` span that carries the tooltip.
