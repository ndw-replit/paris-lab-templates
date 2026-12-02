---
name: SLA dashboard interactive verification
description: How to click-test the SLA & Backlog Dashboard (roles, SoD, storm, AI) when the screenshot tool cannot interact
---
The screenshot tool cannot click, and the app's state (role, language, plans) lives in localStorage, so role-gated screens can't be screenshotted directly. A Chromium binary exists at `/repl/tools/bin/chromium`; install `playwright-core` into a scratch folder under /tmp (never into the project) and drive the app at `http://127.0.0.1:80/` using the `data-testid` hooks.

**Why:** the user's acceptance checks are behavioural (Paul read-only, maker cannot approve, storm 2→6 / uncovered 4, AI error shows Retry) and need real clicks.

**How to apply:** clear localStorage first; close open Radix sheets (Escape until no `[role=dialog][data-state=open]`) before using the header role switcher; normalise non-breaking spaces in number text before comparing. /tmp is wiped if the sandbox restarts — reinstall then.
