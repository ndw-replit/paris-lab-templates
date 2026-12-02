---
name: Portal data and wording rules
description: Non-obvious rules for the Self-Service Portal's numbers, audit labels and simulated integrations that future edits must keep.
---

- Simulated integration "Refresh" only updates last-sync time and status; it never changes record counts.
  **Why:** HubSpot's record count (10,050) equals the October call total on Overview; a drifting count made the two figures disagree in front of executives.
  **How to apply:** any new simulated sync/refresh must leave seeded numbers untouched.

- Audit-trail action labels are past tense ("Created", "Submitted", "Workspace reset"), and button labels use separate `common.*` keys.
  **Why:** the same key used to serve both buttons and audit rows, which produced imperative verbs ("Create", "Submit") in the log next to past-tense ones.
  **How to apply:** never reuse `t.actions.*` for button text.

- Call-reason labels (chart/table) stay in English in French mode: they are source data from HubSpot and "data stays as given" was a user rule.

- A second artifact ("Budget vs Actuals Cockpit") registered from `.local/conversation-workspace/...` also claims previewPath "/". It was not created for this project; leave it alone unless the user asks.
