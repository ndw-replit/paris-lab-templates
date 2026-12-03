---
name: Headless UI verification
description: How to click through the app (roles, drawer tabs, approvals, AI call) when the screenshot tool can't interact.
---

The screenshot tool can't click, switch roles or open the drawer, so interactive checks (read-only role, segregation of duties, reject-needs-reason, AI draft, FR toggle) were run with puppeteer-core installed in /tmp (not in the workspace) against the Chromium at `/repl/tools/bin/chromium`, hitting `http://localhost:80/`.

**Why:** the required workshop checks are all behind clicks; code reading alone missed layout issues (table overflow at 1280px, untranslated requisition title in FR).
**How to apply:** switch person/language by writing the app's localStorage keys (`kestrel-shortlister.person`, `kestrel-shortlister.lang`) then reloading; click via the `data-testid` attributes; hover a disabled button's wrapper span to read its "why" tooltip. Keep the script outside the repo.
