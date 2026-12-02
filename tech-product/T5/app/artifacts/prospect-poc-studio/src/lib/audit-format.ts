import type { AuditEntry, Change } from '@/data/types';
import type { I18n } from '@/i18n';
import { personName } from '@/store/selectors';

export function formatValue(c: Change, v: string, i: I18n): string {
  if (!v) return '—';
  switch (c.kind) {
    case 'status': return i.t(`status.${v as 'draft'}`);
    case 'role': return i.t(`role.${v as 'salesDirector'}`);
    case 'module': return i.t(`module.${v as 'energy'}.name`);
    case 'date': return i.fmtDate(v);
    case 'datetime': return i.fmtDateTime(v);
    case 'person': return personName(v as 'antoine');
    case 'integrationStatus': return i.t(`integration.status.${v as 'connected'}`);
    default: return v;
  }
}

export function recordLabel(e: AuditEntry, i: I18n): string {
  if (e.recordType === 'module') return i.t(`module.${e.recordLabel as 'energy'}.name`);
  if (e.recordType === 'workspace') return i.t('record.workspace');
  return e.recordLabel;
}

export function auditCsvRows(entries: AuditEntry[], i: I18n): string[][] {
  const header = [i.t('audit.col.timestamp'), i.t('audit.col.person'), i.t('audit.col.role'), i.t('audit.col.action'), i.t('audit.col.recordType'), i.t('audit.col.record'), i.t('audit.col.field'), i.t('audit.col.before'), i.t('audit.col.after')];
  const rows: string[][] = [header];
  for (const e of entries) {
    const base = [i.fmtDateTime(e.at), personName(e.person), i.t(`role.${e.role}`), i.t(`action.${e.action}`), i.t(`record.${e.recordType}`), recordLabel(e, i)];
    if (!e.changes.length) rows.push([...base, '', '', '']);
    for (const c of e.changes) rows.push([...base, i.t(`field.${c.field}`), formatValue(c, c.before, i), formatValue(c, c.after, i)]);
  }
  return rows;
}
