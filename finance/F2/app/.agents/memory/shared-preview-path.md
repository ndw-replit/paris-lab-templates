---
name: Shared preview path "/"
description: A second registered artifact also claims preview path "/"; what to do about it.
---

A "Budget vs Actuals Cockpit" artifact registered from `.local/conversation-workspace/...` also declares previewPath "/". It was not created for this project and was left untouched (as of 2026-12-01).

**Why:** the user did not ask for it, and removing another artifact is destructive.

**How to apply:** if `/` ever shows the budget cockpit or a 502 instead of AP Inbox, restart `artifacts/ap-inbox: web` and keep the cockpit's workflow stopped; do not delete the cockpit without asking.
