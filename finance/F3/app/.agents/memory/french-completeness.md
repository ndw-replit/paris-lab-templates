---
name: French completeness rule
description: Rule for keeping EN/FR switching complete in the Cash-Flow planner, including seeded data.
---

Every piece of text that ships with the app (seeded scenario names, descriptions, plan notes, audit notes, notification parameters) must be stored as a translation key, not a plain English string. Only text people type in the app stays as written.

**Why:** the user requires the EN/FR toggle to switch everything instantly, and "all audit values translated". The first build showed English seeded plan names and notes in French mode.
**How to apply:** when adding seed records or new audit/notification fields, add an EN + FR key (FR is type-checked to have every EN key) and render through the key-aware helpers (`scenarioName`, `auditValue` with `textKey`, `scenarioKey` notification param).
