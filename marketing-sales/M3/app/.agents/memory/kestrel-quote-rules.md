---
name: Kestrel quote workflow rules
description: Non-obvious product rules agreed for the Kestrel Quote & Proposal Generator (approval bands, SoD, verification figures).
---
- Discount bands: <=5% sales rep, >5–10% director authorisation (recorded before submit, by someone other than the maker), >10% CFO confirms inside the approve dialog. CFO gives final approval in every band.
  **Why:** user's spec for the executive workshop. **How to apply:** keep pricing.ts / workflow.ts consistent with this when changing anything.
- On a submitted version, the segregation-of-duties reason is shown before the role reason, so a maker sees "you created or last edited this version" on Approve.
  **Why:** user required "the screen says so" for self-approval.
- Acceptance figures (must keep matching): Clinique Serenval 2 sites / 60 HVAC / 4 inspections, list €154,600, 12% saves €18,552, net €136,048, 3-year net €408,144.
- No banned words in UI (demo, sample, synthetic, mock, fictional, dummy, placeholder, plus French equivalents).
- An unrelated "budget-cockpit" artifact registered under .local/... also claims previewPath "/"; it is not part of this project — leave it alone.
