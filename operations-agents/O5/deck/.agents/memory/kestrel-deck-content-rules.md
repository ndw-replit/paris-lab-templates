---
name: Kestrel deck content rules
description: Wording and fact constraints for the Compliance Checker business-case deck that must hold on every edit
---

- Banned visible words: demo, sample, synthetic, mock, fictional, test (also avoid words containing them, e.g. latest, attest, contest).
- **Why:** the user asked; the deck is presented to executives as the real business case.
- **How to apply:** grep slide files and the manifest for these words after any edit.

- Use only the user-supplied facts. On the supplier checks screen, never invent names for the 20 compliant suppliers, never name people as gap owners, and never claim a specific supplier has submitted evidence.
- **Why:** the user said "use only these facts and numbers".

- Rebranding is one edit in the deck's `src/brand.ts`; slide files and `index.css` must not hard-code brand hex values or the company name.
- **Why:** the deck is the starting template for live executive workshops and must be rebrandable with one edit.
