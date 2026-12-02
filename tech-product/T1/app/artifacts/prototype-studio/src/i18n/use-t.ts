import { useCallback, useMemo } from 'react';
import { useWorkspace } from '@/lib/store';
import type { Lang } from '@/lib/types';
import { formatDate, getDict, interpolate, type DateKind } from './format';

export function useT() {
  const { lang } = useWorkspace();
  const t = useMemo(() => getDict(lang), [lang]);
  const date = useCallback((iso: string | undefined | null, kind: DateKind = 'date') => (iso ? formatDate(lang, iso, kind) : ''), [lang]);
  return { t, f: interpolate, lang, date };
}

export function useLang(): [Lang, (l: Lang) => void] {
  const { lang, actions } = useWorkspace();
  return [lang, actions.setLang];
}
