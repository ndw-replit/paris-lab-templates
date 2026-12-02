import type { AuditEntry, Change, Person } from '@/lib/types';
import { nowTs } from '@/lib/dates';

export function latestTs(audit: AuditEntry[]): string | undefined {
  return audit.length ? audit[audit.length - 1].ts : undefined;
}

/** Append-only: returns a new array with the entry appended. */
export function appendAudit(
  audit: AuditEntry[],
  person: Person,
  e: Omit<AuditEntry, 'id' | 'ts' | 'personId' | 'role'> & { ts?: string },
): AuditEntry[] {
  const max = audit.reduce((m, a) => Math.max(m, Number(a.id.slice(4)) || 0), 0);
  const entry: AuditEntry = {
    ...e,
    id: 'AUD-' + String(max + 1).padStart(4, '0'),
    ts: e.ts ?? nowTs(latestTs(audit)),
    personId: person.id,
    role: person.role,
  };
  return [...audit, entry];
}

export function change(field: string, kind: Change['kind'], before: Change['before'], after: Change['after']): Change {
  return { field, kind, before, after };
}
