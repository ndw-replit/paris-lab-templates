import type { TFn } from '@/i18n/language';
import type { TKey } from '@/i18n/translations';
import type { AuditEntry, AuditValue } from '@/types';

export function auditValue(v: AuditValue, t: TFn): string {
  switch (v.kind) {
    case 'status': return t(`status.${v.value}` as TKey);
    case 'role': return t(`role.${v.value}` as TKey);
    case 'integration': return t(`integ.${v.value}` as TKey);
    case 'text': return v.value;
    default: return '';
  }
}
export const auditAction = (e: AuditEntry, t: TFn) => t(`action.${e.action}` as TKey);
export const auditRole = (e: AuditEntry, t: TFn) => t(`role.${e.role}` as TKey);
