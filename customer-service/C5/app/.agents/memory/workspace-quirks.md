---
name: Workspace quirks (foreign artifact, browser checks)
description: An unrelated artifact registered at "/" from a hidden folder, and how to run click-through checks headlessly.
---

**Foreign artifact:** a "Budget vs Actuals Cockpit" artifact (another client's app) is registered from a hidden `.local/conversation-workspace/...` folder, also at previewPath "/". It was not created for this project. Leave it alone and do not start its workflow, which would clash with Visit Scheduler at "/". Mention it to the user rather than deleting it.
**Why:** the user did not create it here, and deleting another artifact cannot be undone.

**Headless click-through checks:** the screenshot tool can't click. `npm i playwright-core` in a /tmp folder, with `executablePath: '/repl/tools/bin/chromium'` and `--no-sandbox`, drives the preview at `http://localhost:80`. Radix drawers block header clicks, so press Escape until no `[role="dialog"]` remains before switching role or language.
**How to apply:** use it to re-verify the client's acceptance checks (17/3 matching, Paul read-only, SoD) after any change to domain logic.
