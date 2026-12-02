import { personById } from './people';
import { nowStamp, uid } from './clock';
import type { AuditAction, AuditEntry, Change, PersonId, RecordType } from './types';

/** Builds an append-only audit entry stamped with TODAY and the current time. */
export function makeEntry(
  personId: PersonId, action: AuditAction, record: { type: RecordType; label: string; ref?: string },
  changes: Change[] = [], detail?: string,
): AuditEntry {
  return { id: uid('a'), at: nowStamp(), personId, role: personById(personId).role, action, record, changes, detail };
}
