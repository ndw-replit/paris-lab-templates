import { ArrowRight } from 'lucide-react';
import type { AuditChange, AuditValueKind, PersonId } from '@/data/seed';
import { personById } from '@/store/workspace';
import type { Formatters } from '@/i18n/language';

type T = (key: string, params?: Record<string, string | number>) => string;

/** Render a stored audit value: enum codes translated at display time, data as-is. */
export function formatAuditValue(kind: AuditValueKind, v: AuditChange['before'], t: T, fmt: Formatters): string {
  if (v === null || v === undefined || v === '') return '—';
  switch (kind) {
    case 'boolean':
      return v ? t('common.yes') : t('common.no');
    case 'amount':
      return fmt.eur(Number(v));
    case 'person':
      return personById(String(v) as PersonId).name;
    case 'role':
      return t(`role.${v}`);
    case 'approvalStatus':
      return t(`approval.${v}`);
    case 'bookingState':
      return t(`booking.${v}`);
    case 'route':
      return t(`route.${v}`);
    case 'requestType':
      return t(`type.${v}`);
    case 'integrationStatus':
      return t(`integration.status.${v}`);
    case 'datetime': {
      const s = String(v);
      return s.length <= 10 ? fmt.dateShort(s) : fmt.dateTime(s);
    }
    default:
      return typeof v === 'number' ? fmt.num(v) : String(v);
  }
}

export function recordLabel(recordId: string, t: T): string {
  if (recordId.startsWith('RQ-')) return recordId;
  if (recordId === 'workspace') return t('audit.record.workspace');
  if (recordId === 'audit') return t('audit.record.audit');
  if (['gmail', 'm365', 'sap', 'replit_ai'].includes(recordId)) return t(`integration.name.${recordId}`);
  if (['claire', 'camille', 'julien', 'paul'].includes(recordId)) return personById(recordId as PersonId).name;
  return recordId;
}

export function ChangeList({ changes, t, fmt }: { changes: AuditChange[]; t: T; fmt: Formatters }) {
  if (changes.length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="space-y-0.5">
      {changes.map((c, i) => (
        <div key={i} className="flex flex-wrap items-center gap-1 text-[12px] leading-snug">
          <span className="text-muted-foreground">{t(`audit.field.${c.field}`)}</span>
          <span className="max-w-[180px] truncate rounded bg-muted px-1 text-foreground/70 line-through decoration-foreground/25" title={formatAuditValue(c.kind, c.before, t, fmt)}>
            {formatAuditValue(c.kind, c.before, t, fmt)}
          </span>
          <ArrowRight className="h-3 w-3 text-muted-foreground" />
          <span className="max-w-[220px] truncate rounded bg-primary/[0.06] px-1 font-medium text-primary" title={formatAuditValue(c.kind, c.after, t, fmt)}>
            {formatAuditValue(c.kind, c.after, t, fmt)}
          </span>
        </div>
      ))}
    </div>
  );
}
