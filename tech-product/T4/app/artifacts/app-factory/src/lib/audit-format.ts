import type { AuditChange, AuditEntry, Criticality, IntegrationStatus, Lang, RequestStatus, SheetStatus } from '@/data/types';
import type { Translations } from '@/i18n/translations';
import { fmtDate } from '@/lib/format';
import { personName } from '@/store/store';

export function fieldLabel(t: Translations, f: AuditChange['field']): string {
  return t.fields[f];
}

export function valueLabel(t: Translations, lang: Lang, kind: AuditChange['kind'], v: string | null): string {
  if (v === null || v === '') return kind === 'criticality' ? t.notCritical : '—';
  switch (kind) {
    case 'sheetStatus':
      return t.sheetStatus[v as SheetStatus] ?? v;
    case 'requestStatus':
      return t.requestStatus[v as RequestStatus] ?? v;
    case 'criticality':
      return t.criticality[v as Criticality] ?? v;
    case 'integrationStatus':
      return t.integrationStatus[v as IntegrationStatus] ?? v;
    case 'person':
      return personName(v);
    case 'date':
      return fmtDate(v, lang);
    default:
      return v;
  }
}

export function changeText(t: Translations, lang: Lang, c: AuditChange): string {
  return `${fieldLabel(t, c.field)}: ${valueLabel(t, lang, c.kind, c.before)} → ${valueLabel(t, lang, c.kind, c.after)}`;
}

export function entrySummary(t: Translations, lang: Lang, e: AuditEntry): string {
  return e.changes.map((c) => changeText(t, lang, c)).join('; ');
}
