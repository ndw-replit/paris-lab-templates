---
name: Kestrel deck content and rebrand rules
description: Standing rules for the Kestrel Facilities Self-Service Portal business-case deck (wording bans, facts-only, single rebrand file).
---

- Never show the words demo, sample, synthetic, mock, fictional or test anywhere visible (slides, manifest titles/descriptions, index.html), including inside other words such as "latest".
- Use only the facts and numbers the user supplied; no invented names, dates, reference codes or status labels (the portal UI on the "how it works" slide uses grey bars for data values).
- Company name and every colour live in one file (src/brand.ts) that sets the CSS variables at startup; slides use theme tokens only, never hex values.

**Why:** the user asked for this; the deck is the starting template for live executive workshops and must rebrand with one edit.
**How to apply:** check every edit to this deck against these rules; grep for the banned words before presenting.
