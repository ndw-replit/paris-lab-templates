---
name: Stray Budget Cockpit artifact
description: An unrelated artifact registered at "/" that lives under .local/; leave it alone.
---

A "Budget vs Actuals Cockpit" artifact is registered from `.local/conversation-workspace/.../artifacts/budget-cockpit`, also at preview path "/". It was not created for this project and the user never asked for it. As of 1 Dec 2026 it does not hijack "/": the preview serves Candidate Shortlister.

**Why:** modifying or removing it was out of scope and could affect something outside this project.
**How to apply:** don't edit or delete it; if the preview at "/" ever shows the budget app instead of Candidate Shortlister, tell the user rather than fixing it silently.
