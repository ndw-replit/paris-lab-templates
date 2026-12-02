import { format, parseISO } from 'date-fns';
import { enGB, fr as frLocale } from 'date-fns/locale';
import { brand, type Lang } from '@/config/brand';
import type { BookingBlock, Permission } from '@/lib/permissions';
import { rolesWith } from '@/lib/permissions';
import {
  PERSON_BY_ID,
  TECHNICIAN_BY_ID,
  setLanguage,
  useAppState,
  type ActionError,
} from '@/lib/store';
import type { AuditChange, AuditEntry, Integration, RoleId } from '@/lib/types';
import { translations, type TranslationKey } from './translations';

export type { TranslationKey };
export type TParams = Record<string, string | number>;

function interpolate(template: string, params?: TParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
}

/** Pure translator for a given language (usable outside React, e.g. CSV export). */
export function translate(lang: Lang, key: TranslationKey, params?: TParams): string {
  const table = translations[lang] as Record<string, string>;
  return interpolate(table[key] ?? (translations.en as Record<string, string>)[key] ?? key, params);
}

export function makeI18n(lang: Lang) {
  const locale = lang === 'fr' ? frLocale : enGB;
  const t = (key: TranslationKey, params?: TParams) => translate(lang, key, params);
  /** For dynamic keys built from data enums, e.g. tk(`status.${b.status}`). */
  const tk = (key: string, params?: TParams) => translate(lang, key as TranslationKey, params);

  const formatDate = (iso: string | null | undefined) =>
    iso ? format(parseISO(iso), lang === 'fr' ? 'd MMM yyyy' : 'd MMM yyyy', { locale }) : '—';
  const formatDateTime = (iso: string | null | undefined) =>
    iso ? format(parseISO(iso), lang === 'fr' ? "d MMM yyyy 'à' HH:mm" : 'd MMM yyyy, HH:mm', { locale }) : '—';
  const formatTime = (iso: string) => format(parseISO(iso), 'HH:mm', { locale });
  const formatWeekday = (iso: string) => format(parseISO(iso), 'EEE d MMM', { locale });
  const formatNumber = (n: number) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB').format(n);

  const roleName = (role: RoleId) => tk(`role.${role}`);

  /** Tooltip text explaining why a permission-gated control is disabled. */
  const denyPermission = (permission: Permission, currentRole: RoleId) => {
    if (currentRole === 'auditor') return t('deny.readOnly', { role: roleName(currentRole) });
    return t('deny.role', {
      role: roleName(currentRole),
      roles: rolesWith(permission).map(roleName).join(', '),
    });
  };

  /** Tooltip / inline text for a blocked booking action (includes segregation of duties). */
  const describeBlock = (block: BookingBlock, currentRole: RoleId) => {
    switch (block.reason) {
      case 'no_permission':
        return denyPermission(block.permission, currentRole);
      case 'wrong_status':
        return t('deny.wrong_status', { status: tk(`status.${block.status}`) });
      case 'sod_creator':
        return t('deny.sod_creator');
      case 'sod_editor':
        return t('deny.sod_editor');
    }
  };

  /** Message for a failed store action (use in an error toast). */
  const describeError = (error: ActionError, currentRole: RoleId) => {
    switch (error.reason) {
      case 'blocked':
        return describeBlock(error.block, currentRole);
      case 'no_permission':
        return denyPermission(error.permission, currentRole);
      case 'invalid':
        return tk(`error.invalid.${error.field}`);
      default:
        return tk(`error.${error.reason}`);
    }
  };

  /** Render a before/after value of an audit change in the current language. */
  const auditValue = (change: AuditChange, which: 'before' | 'after') => {
    const v = change[which];
    if (v === null || v === '') return t('audit.emptyValue');
    switch (change.type) {
      case 'status':
        return tk(`status.${v}`);
      case 'role':
        return roleName(v as RoleId);
      case 'person':
        return PERSON_BY_ID[v as keyof typeof PERSON_BY_ID]?.name ?? v;
      case 'technician':
        return TECHNICIAN_BY_ID[v as keyof typeof TECHNICIAN_BY_ID]?.name ?? v;
      case 'custody':
        return tk(`custody.${v}`);
      case 'integration_status':
        return tk(`integrationStatus.${v}`);
      case 'date':
        return formatDate(v);
      case 'datetime':
        return formatDateTime(v);
      case 'number':
        return formatNumber(Number(v));
      default:
        return v;
    }
  };

  /** Human label for an audit entry's record (integration ids become names). */
  const auditRecord = (entry: AuditEntry, integrations: Integration[]) => {
    if (entry.recordType === 'integration')
      return integrations.find((i) => i.id === entry.recordId)?.name ?? entry.recordId;
    return entry.recordId;
  };

  return {
    lang,
    locale,
    t,
    tk,
    formatDate,
    formatDateTime,
    formatTime,
    formatWeekday,
    formatNumber,
    roleName,
    denyPermission,
    describeBlock,
    describeError,
    auditValue,
    auditRecord,
    productName: brand.productName[lang],
  };
}

export type I18n = ReturnType<typeof makeI18n>;

/** React hook: translator bound to the current UI language, plus the language setter. */
export function useI18n(): I18n & { setLang: (lang: Lang) => void } {
  const { language } = useAppState();
  return { ...makeI18n(language), setLang: setLanguage };
}
