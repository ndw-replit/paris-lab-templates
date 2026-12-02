---
name: Scripted preview verification
description: How to click through the Content & SEO Studio preview headlessly to verify role gating, workflow and numbers.
---
Use playwright-core (installed in a temp dir, not the project) with executablePath /repl/tools/bin/chromium and --no-sandbox, against http://localhost:80/. Clear localStorage first so the seed is loaded.

**Why:** the screenshot tool cannot click, and the required workshop checks (SoD, read-only role, checklist +20, reject reason) are all interactive.

**How to apply:** the page drawer and approval drawer are Radix sheets that block clicks on the header (role switcher), so press Escape until no [role=dialog][data-state=open] remains before switching person. Elements carry data-testid attributes (e.g. option-person-<id>, switch-checklist-<key>, button-approve, notice-sod).
