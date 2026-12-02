import { useCallback, useMemo } from 'react';
import { en, fr, type TKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';
import { formatEur, formatEurK, formatPercent } from '@/domain/format';
import type { AuditValue, Cause, Denial, Lang, PlanAction, Scenario } from '@/domain/types';

export type Params = Record<string, string | number | undefined>;
export type TFn = (key: string, params?: Params) => string;

const dicts: Record<Lang, Record<string, string>> = { en, fr };

export function translate(lang: Lang, key: string, params?: Params): string {
  const raw = dicts[lang][key] ?? (en as Record<string, string>)[key] ?? key;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, p: string) => (params[p] !== undefined ? String(params[p]) : `{${p}}`));
}

/** Format domain params (amounts, roles, statuses...) for display */
export function formatParams(params: Record<string, string | number>, lang: Lang): Params {
  const t = (k: string) => translate(lang, k);
  const out: Params = {};
  for (const [k, v] of Object.entries(params)) {
    if (typeof v === 'number' && (k === 'amount')) out[k] = formatEurK(v, lang, Number.isInteger(v) ? 0 : 1);
    else if (typeof v === 'number' && (k === 'interestEur' || k === 'costEur')) out[k] = formatEur(v, lang);
    else if (typeof v === 'number' && k === 'ratePct') out[k] = formatPercent(v, lang);
    else if (k === 'role') out[k] = t(`role.${v}`);
    else if (k === 'status') out[k] = t(`status.${v}`).toLowerCase();
    else if (k === 'permission') out[k] = t(`permission.${v}`).toLowerCase();
    else if (k === 'category') out[k] = t(`category.${v}`);
    else if (k === 'scenarioKey') out.scenario = t(String(v));
    else out[k] = v;
  }
  return out;
}

export function useLang(): Lang {
  return useWorkspace().language;
}

export function useT() {
  const lang = useLang();
  const t = useCallback<TFn>((key, params) => translate(lang, key, params), [lang]);
  return useMemo(
    () => ({
      t,
      lang,
      denial: (d: Denial) => translate(lang, `deny.${d.code}`, formatParams(d.params, lang)),
      cause: (c: Cause) => translate(lang, `cause.${c.code}`, formatParams(c.params, lang)),
      action: (a: PlanAction) => translate(lang, `planAction.${a.kind}`, formatParams(a.params, lang)),
      scenarioName: (s: Scenario | undefined) => (s ? (s.nameKey ? translate(lang, s.nameKey) : s.name) : ''),
      scenarioDesc: (s: Scenario | undefined) => (s ? (s.descriptionKey ? translate(lang, s.descriptionKey) : s.description) : ''),
      p: (params: Record<string, string | number>) => formatParams(params, lang),
    }),
    [lang, t],
  );
}

export type { TKey, AuditValue };
