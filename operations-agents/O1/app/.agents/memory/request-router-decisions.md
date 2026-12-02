---
name: Request Router product decisions
description: Non-obvious product/permission decisions for the Kestrel Request Router workshop app that future edits should stay consistent with.
---

- Segregation of duties is shown with built-in data: RQ-708's routing decision was created by Claire Fontaine (the only approver role), so she is blocked from approving it.
  **Why:** with the stated roles only the site manager can approve and she cannot edit, so without a seeded maker case the rule would never be visible in a workshop.
  **How to apply:** keep at least one submitted exception whose createdBy/lastEditedBy is the site manager.
- Permission choices not given by the user: audit export = site manager + auditor; integration refresh = site manager + ops coordinator; reset workspace and role switch = all roles.
  **Why:** user only said the auditor exports; reset must always be available to workshop facilitators.
- Reset workspace restores seed data (including audit history) and then appends a 'reset' entry; it keeps the current person and language.
  **Why:** the user asked for append-only audit entries but also a full seed restore for repeated workshops.
- Request type labels are translated on display; stored values stay as the CSV gives them.
- AI prompt keeps the source safety flag unless the email shows a clear hazard; without that guidance the model flagged RQ-729 (rope-access survey) as safety, which would break the "3 safety flags" figure if accepted.
- AI route asks the model for an `appliedRule` and checks it against the rules for the proposed amount/safety; on mismatch it retries once, then returns an error.
  **Why:** with minimal reasoning, gpt-5-mini sometimes wrote "standard flow applies" for a €12,500 request.
