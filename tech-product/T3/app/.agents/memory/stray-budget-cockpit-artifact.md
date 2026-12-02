---
name: Stray Budget Cockpit artifact
description: An unrelated "Budget vs Actuals Cockpit" artifact registered from a .local scratch path also claims previewPath "/".
---

An artifact titled "Budget vs Actuals Cockpit" is registered from a path under `.local/conversation-workspace/...`, outside the pnpm workspace globs. It also claims previewPath "/" and has its own (normally stopped) workflow.

**Why:** it appeared during the Legacy Rebuilder build, is not part of this project, and was deliberately left untouched.
**How to apply:** do not start its workflow or delete it without asking. If the root preview ever shows the wrong app, check this artifact first and tell the user.
