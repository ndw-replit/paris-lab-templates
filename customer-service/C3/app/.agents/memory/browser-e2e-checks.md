---
name: Scripted browser checks in this workspace
description: How to run click-through checks of the web app when no test framework is installed.
---

No Playwright is installed in the project. For click-through verification, install `playwright-core` in a scratch folder outside the workspace (e.g. /tmp/e2e) and launch the system Chromium at `/repl/tools/bin/chromium` with `--no-sandbox`, hitting `http://localhost:80/`.

**Why:** the screenshot tool cannot click or keep localStorage state, and role/approval flows in QA Scorer only show up after interactions.

**How to apply:** clear localStorage first, drive the UI by `data-testid`, and when scanning for forbidden words check visible text plus placeholder/title/aria-label attributes only — the dev overlay script injected into the page contains the word "placeholder" and causes false positives.
