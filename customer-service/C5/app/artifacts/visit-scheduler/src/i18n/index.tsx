import { useCallback } from 'react';
import { translations, type TKey } from './translations';
import { useStore } from '@/domain/store';
import type { Lang } from '@/domain/types';

export type Params = Record<string, string | number>;

export function translate(lang: Lang, key: TKey, params?: Params): string {
  let s = translations[lang][key] ?? translations.en[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

export function isKey(k: string): k is TKey {
  return k in translations.en;
}

export function useT() {
  const { lang } = useStore();
  return useCallback((key: TKey, params?: Params) => translate(lang, key, params), [lang]);
}

const DOW: TKey[] = ['day_Sun', 'day_Mon', 'day_Tue', 'day_Wed', 'day_Thu', 'day_Fri', 'day_Sat'];

export function fmtDate(lang: Lang, iso: string, withYear = false): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const base = `${translate(lang, DOW[dow])} ${d} ${translate(lang, `month_${m}` as TKey)}`;
  return withYear ? `${base} ${y}` : base;
}

export function fmtShortDate(lang: Lang, iso: string): string {
  const [, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${translate(lang, `month_${m}` as TKey)}`;
}

export function fmtStamp(lang: Lang, stamp: string, withSeconds = false): string {
  const time = stamp.slice(11, withSeconds ? 19 : 16);
  return `${fmtShortDate(lang, stamp)} ${stamp.slice(0, 4)} · ${time}`;
}
