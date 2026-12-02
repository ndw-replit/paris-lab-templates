import { useCallback, useMemo } from 'react';
import { useLocation, useSearch } from 'wouter';

/** Read/write URL query params on the current page (replace, not push). */
export function useQueryParams(): [URLSearchParams, (updates: Record<string, string | null | undefined>) => void] {
  const search = useSearch();
  const [location, setLocation] = useLocation();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const update = useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const p = new URLSearchParams(search);
      for (const [k, v] of Object.entries(updates)) {
        if (v === null || v === undefined || v === '' || v === 'all') p.delete(k);
        else p.set(k, v);
      }
      const qs = p.toString();
      setLocation(`${location}${qs ? `?${qs}` : ''}`, { replace: true });
    },
    [search, location, setLocation],
  );
  return [params, update];
}
