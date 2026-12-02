import type { Language } from '@/config/brand';
import { makeFormatters, translate, type Formatters } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { people, periods } from '@/data/seed';
import type { AuditEntry, AuditRecordRef, AuditValue } from './types';

/** Turns a stored audit value into display text in the given language. */
export function formatAuditValue(
  value: AuditValue | null | undefined,
  t: (key: TranslationKey) => string,
  fmt: Formatters,
): string {
  if (!value) return '';
  switch (value.kind) {
    case 'text':
      return value.value;
    case 'key':
      return t(value.key);
    case 'money':
      return fmt.money(value.value);
    case 'date':
      return fmt.date(value.value);
    case 'datetime':
      return fmt.dateTime(value.value);
    case 'person':
      return people.find((p) => p.id === value.personId)?.name ?? value.personId;
    case 'number':
      return fmt.number(value.value);
  }
}

/** Splits a record key "INV-FIL-8801|2026-10-24" into its parts. */
export function splitInvoiceKey(key: string): { invoiceNumber: string; receivedDate: string } {
  const [invoiceNumber, receivedDate] = key.split('|');
  return { invoiceNumber, receivedDate: receivedDate ?? '' };
}

/** Human label for an invoice key, e.g. "INV-FIL-8801 · 24 Oct 2026". */
export function invoiceLabel(key: string, fmt: Formatters): string {
  const { invoiceNumber, receivedDate } = splitInvoiceKey(key);
  return receivedDate ? `${invoiceNumber} · ${fmt.date(receivedDate)}` : invoiceNumber;
}

/** Human label for the record an audit entry refers to. */
export function recordLabel(ref: AuditRecordRef, t: (key: TranslationKey) => string, fmt: Formatters): string {
  switch (ref.type) {
    case 'invoice':
      return invoiceLabel(ref.id, fmt);
    case 'resolution':
    case 'evidence':
      return ref.invoiceKey ? `${ref.id} · ${invoiceLabel(ref.invoiceKey, fmt)}` : ref.id;
    case 'integration':
      return ref.label ?? ref.id;
    case 'matching': {
      const period = periods.find((p) => p.id === ref.id);
      return period ? t(period.labelKey) : ref.id;
    }
    case 'session':
      return people.find((p) => p.id === ref.id)?.name ?? ref.id;
    case 'workspace':
      return t('record.workspace');
    case 'audit':
      return t('record.audit');
  }
}

/** Finds the invoice an audit entry belongs to (for "open record" links). */
export function auditInvoiceKey(entry: AuditEntry): string | undefined {
  if (entry.record.type === 'invoice') return entry.record.id;
  return entry.record.invoiceKey;
}

function csvCell(v: string): string {
  return /[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** Builds the audit trail CSV in the given language (values translated, data unchanged). */
export function auditToCsv(entries: AuditEntry[], lang: Language): string {
  const t = (key: TranslationKey) => translate(lang, key);
  const fmt = makeFormatters(lang);
  const header: TranslationKey[] = [
    'field.timestamp',
    'field.person',
    'field.role',
    'field.auditAction',
    'field.recordType',
    'field.record',
    'field.changedField',
    'field.before',
    'field.after',
    'field.note',
  ];
  const lines = [['#', ...header.map((k) => t(k))].map(csvCell).join(',')];
  for (const e of entries) {
    const person = people.find((p) => p.id === e.personId);
    lines.push(
      [
        String(e.seq),
        e.ts.replace('T', ' '),
        person?.name ?? e.personId,
        t(`role.${e.role}` as TranslationKey),
        t(`audit.action.${e.action}` as TranslationKey),
        t(`record.${e.record.type}` as TranslationKey),
        recordLabel(e.record, t, fmt),
        e.field ? t(e.field) : '',
        formatAuditValue(e.before, t, fmt),
        formatAuditValue(e.after, t, fmt),
        formatAuditValue(e.note, t, fmt),
      ]
        .map(csvCell)
        .join(','),
    );
  }
  return '\uFEFF' + lines.join('\r\n');
}

/** Triggers a browser download of text content. */
export function downloadText(filename: string, content: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
