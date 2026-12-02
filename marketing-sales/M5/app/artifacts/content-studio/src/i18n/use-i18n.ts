import { useCallback, useMemo } from 'react';
import { useWorkspace } from '@/store/workspace';
import { fmtDate, fmtDateTime, fmtNum, fmtPct, fmtSigned, fmtTime } from '@/lib/format';
import { fullName, personById } from '@/lib/people';
import type { Change, PersonId } from '@/lib/types';
import { translations, type TKey } from './translations';

export type TParams = Record<string, string | number>;

export function useI18n() {
  const { lang } = useWorkspace();
  const t = useCallback((key: TKey, params?: TParams) => {
    // Singular form: a "<key>.one" entry is used when {n} is singular for the language (FR: 0 and 1, EN: 1).
    const n = typeof params?.n === 'number' ? Math.abs(params.n) : null;
    const singular = n !== null && (lang === 'fr' ? n < 2 : n === 1);
    const oneKey = `${key}.one` as TKey;
    let s = (singular && translations[lang][oneKey]) || translations[lang][key] || key;
    if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
    return s;
  }, [lang]);

  /** Translate a stored before/after value according to its kind. */
  const value = useCallback((c: Change, which: 'before' | 'after') => {
    const v = c[which];
    if (v === '') return '';
    switch (c.kind) {
      case 'status': return t(`status.${v}` as TKey);
      case 'person': return fullName(personById(v as PersonId));
      case 'role': return t(`role.${v}` as TKey);
      case 'date': return fmtDate(v, lang);
      case 'datetime': return fmtDateTime(v, lang);
      case 'bool': return t(v === 'true' ? 'value.true' : 'value.false');
      case 'score': return `${v}/100`;
      case 'number': return fmtNum(Number(v), lang);
      case 'format': return t(`format.${v}` as TKey);
      default: return v;
    }
  }, [t, lang]);

  return useMemo(() => ({
    t, lang, value,
    num: (n: number) => fmtNum(n, lang),
    signed: (n: number) => fmtSigned(n, lang),
    pct: (n: number, signed = true) => fmtPct(n, lang, signed),
    date: (s: string) => fmtDate(s, lang),
    dateTime: (s: string) => fmtDateTime(s, lang),
    time: (s: string) => fmtTime(s, lang),
  }), [t, lang, value]);
}
export type { TKey };
