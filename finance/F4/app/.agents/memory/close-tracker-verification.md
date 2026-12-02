---
name: Close Tracker preview verification
description: How to check role-, language- and approval-dependent screens in Close Tracker when the screenshot tool cannot click or set localStorage.
---

The screenshot tool always loads a fresh browser as the default person (Julie, English), so it cannot show Paul's read-only view, French, or the CFO approval state.

**How to apply:** drive headless Chromium (`/repl/tools/bin/chromium --headless=new --remote-debugging-port=...`) over the DevTools protocol with Node's built-in `WebSocket`. Load `/` once so the seed is written, edit `close-tracker:workspace:vN` (`currentPersonId`) and `close-tracker:lang` in localStorage, reload, then read `disabled` on `data-testid` buttons and hover them to read the Radix tooltip text. Do not add URL switches to the app for this: it ships to workshops.

The API server workflow was found stopped once with no error in its logs; if "Draft with AI" returns 502 through the proxy, restart "artifacts/api-server: API Server" before debugging the route.

Wording rule beyond the user's forbidden list: avoid "simulated" in visible UI too. **Why:** the app must read as a finished enterprise product in executive workshops.
