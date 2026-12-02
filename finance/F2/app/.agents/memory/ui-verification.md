---
name: Verifying gated UI without a test framework
description: How to check disabled buttons, tooltips and role switching in AP Inbox when the screenshot tool cannot interact or set localStorage.
---

The screenshot tool cannot click, hover or set localStorage, so role-specific UI (Paul read-only, segregation of duties) can't be checked with it.

**How to apply:** drive headless Chromium over the DevTools protocol from a plain Node script (Node 24 has global `WebSocket` and `fetch`; Chromium is at `/repl/tools/bin/chromium`, launch with `--headless=new --remote-debugging-port=<port> --no-sandbox`). Set `ap-inbox:person` / `ap-inbox:language` in localStorage, navigate to `http://localhost/<route>`, and read `[data-testid]` elements.

Gotchas found:
- Use `el.matches(':disabled')`, not `el.disabled`: the resolution form disables inputs through a `<fieldset disabled>`, so the textarea's own `disabled` property stays false.
- Radix tooltips don't open on programmatic `focus()` in headless mode; send `Input.dispatchMouseEvent` mouseMoved over the wrapper span, wait ~700 ms, then read `[role="tooltip"]`.
- No Playwright/Puppeteer or PIL in this environment; don't spend time installing them for one-off checks.
