---
name: Segregation-of-duties ordering
description: Why walkthrough-pack approval eligibility checks "maker" before role in Prospect POC Studio.
---

Approval eligibility checks segregation of duties (created / last edited the pack) BEFORE the role permission.

**Why:** With the user's permission matrix only Ines can approve, and Ines can never edit a pack, so a role-first check meant the SoD notice never appeared. The user's acceptance check is "a maker cannot approve their own item", and the spec requires the SoD reason to be visible on screen in the Review tab, not only in a tooltip.

**How to apply:** Keep this order if the permission matrix or approval rules change; a maker (e.g. Antoine) must see the SoD notice and "Segregation of duties" in the approver-eligibility list. Role-only blockers (Paul, Camille when not the maker) still show the role reason.
