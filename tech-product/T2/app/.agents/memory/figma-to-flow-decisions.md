---
name: Figma-to-Flow product decisions
description: Non-obvious role, audit and verification decisions for the Kestrel Figma-to-Flow workshop app
---

## Designer can edit research packs
Product Designer (Elise) and User Researcher (Julien) can both edit research-pack participants/tasks/results; only the researcher can run the AI draft; only the director (Sofia) approves.
**Why:** the seed shows Elise as last editor of v1.0 so the segregation-of-duties block can be shown for two different makers; a read-only designer would contradict the audit history.
**How to apply:** keep seed history and the permission map consistent — any seeded audit entry must be an action that person's role is allowed to do.

## Audit trail values
Audit entries store codes only (statuses, group ids, task keys, screen/check ids) and are translated at render, so EN/FR switching also translates history. Free-text notes are only for user-typed text (e.g. reject/cancel reasons).
**Why:** the brief requires audit entries to be translated too.
**How to apply:** never put English words in seed audit notes; use a change with a field code instead.

## Verifying store logic without a browser
The store and permissions run under `npx tsx` from the artifact directory with a tiny `globalThis.localStorage` shim (tsconfig `@/` paths resolve). Use a throwaway script to check role/SoD/booking/reset rules quickly; delete it afterwards.
