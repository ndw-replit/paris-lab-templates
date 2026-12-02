import type { Change } from '@/lib/types';
import { personName } from '@/data/seed';

type Fmt = { tk: (k: string) => string; fmtDate: (d: string) => string; fmtDateTime: (d: string) => string; fmtNum: (n: number) => string; t: (k: 'common.yes' | 'common.no') => string };

export function formatValue(c: Change, v: Change['before'], f: Fmt): string {
  if (v === null || v === undefined || v === '') return '—';
  switch (c.kind) {
    case 'status': return f.tk('approval.' + v);
    case 'role': return f.tk('role.' + v);
    case 'rule': return f.tk('rule.' + v);
    case 'column': return f.tk('column.' + v);
    case 'language': return String(v).toUpperCase();
    case 'person': return personName(String(v));
    case 'date': return f.fmtDate(String(v));
    case 'datetime': return f.fmtDateTime(String(v));
    case 'number': return f.fmtNum(Number(v));
    case 'integrationStatus': return f.tk('integStatus.' + v);
    case 'bool': return v ? f.t('common.yes') : f.t('common.no');
    default: return String(v);
  }
}
