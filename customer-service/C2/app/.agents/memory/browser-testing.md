---
name: Scripted browser checks
description: How to click through the portal headlessly and the quirks that cause false failures.
---

- `puppeteer-core` (install in /tmp, not the project) + `/repl/tools/bin/chromium --no-sandbox` works against `http://localhost:80/<route>`. Downloads: CDP `Browser.setDownloadBehavior`.
- /tmp is wiped on sandbox restart; workflows also stop and need restarting (preview returns 502 until then).
- Radix: when a gated button's tooltip is open inside a Sheet, the first Escape only closes the tooltip. Press Escape until no `[role="dialog"]` remains.
- `innerText` applies CSS `text-transform`, so uppercase labels read as "1 RESULT"; match case-insensitively.
- The AI draft hides the textarea while loading; wait for `ai-loading` to appear and then disappear, not for the textarea value.
