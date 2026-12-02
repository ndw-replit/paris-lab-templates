---
name: AI suggest-fix prompting lessons
description: Why the suggest-fix route filters busy slots and frames external options as valid-once-confirmed; read before changing the AI prompt or payload.
---

- The job being fixed must never appear in any crew's busySlots sent to the model. When it did, the model sometimes reported a false overlap and answered "no complete fix" for JOB-906.
  **Why:** observed roughly 1 in 4 runs before filtering; workshops need the rental-van answer every time.
  **How to apply:** keep the filter on both client and server if the payload shape changes.
- The prompt must say an external option (rental van, subcontractor) counts as a valid fix once confirmed. Without that line the model often refused to propose RENTAL-VAN because it is "unconfirmed".
- Send external option labels and conditions already translated; the server appends `id: condition` as a fallback dependency, so an English condition would leak into French drafts.
