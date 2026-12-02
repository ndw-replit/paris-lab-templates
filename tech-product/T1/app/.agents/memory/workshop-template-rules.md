---
name: Workshop template rules
description: Standing constraints for Prototype Studio, the executive-workshop template app
---
Prototype Studio is reused as the starting template for live executive workshops, so it must behave like a finished product with no external dependencies beyond Replit AI Integrations.

- Never show demo, sample, synthetic, mock, fictional, dummy or placeholder in UI text (EN or FR, including input hints).
- Seed numbers are contractual: 25 comments; arrival visibility 7, receipt confirmation 5, phone booking 4; brief = 5 pilot sites, 2 weeks, halve phone bookings (118 to 59).
- Business date is Fri 27 Nov 2026; new stamps are UTC ISO strings while seed stamps carry +01:00, so always sort timestamps by parsed date, never by string.
- AI output must never fall back to canned text; show the error and a Retry.

**Why:** the user's acceptance checks are run live with executives; string-sorted timestamps once put new audit entries below seeded ones.
**How to apply:** any change to seed data, copy, or list ordering.
