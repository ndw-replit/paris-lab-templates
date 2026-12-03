import { useState } from 'react';
import { Download } from 'lucide-react';
import { PageHeader, Panel } from '@/components/page-header';
import { FilterSelect } from '@/components/deployment-utils';
import { GuardedButton } from '@/components/guarded-button';
import { PEOPLE } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { downloadCsv } from '@/lib/csv';
import { fmtDateTime } from '@/lib/format';
import { permissionGate, personById } from '@/lib/permissions';
import { useStore } from '@/store/store';
import type { PersonId } from '@/lib/types';
export default function Audit() {
  const { t, lang } = useI18n();
  const { ws, person, logExport } = useStore();
  const [action, setAction] = useState('all'), [actor, setActor] = useState('all'), [from, setFrom] = useState(''), [to, setTo] = useState('');
  const actions = [...new Set(ws.audit.map((e) => e.action))];
  const rows = [...ws.audit].filter((e) => (action === 'all' || e.action === action) && (actor === 'all' || e.personId === actor) && (!from || e.at.slice(0, 10) >= from) && (!to || e.at.slice(0, 10) <= to)).reverse();
  const value = (v?: string) => {
    if (!v) return '—';
    if (['draft', 'submitted', 'approved', 'rejected'].includes(v)) return t(`status.${v}`);
    return personById(v as PersonId)?.name ?? v;
  };
  const record = (v: string) => v.startsWith('@') ? t(`record.${v.slice(1)}`) : ['hr', 'competency', 'resourcing', 'replit_ai'].includes(v) ? t(`integration.${v}`) : v;
  const headers = ['time', 'actor', 'role', 'action', 'record', 'change', 'detail'].map((key) => t(key === 'role' ? 'col.role' : `audit.${key}`));
  const data = rows.map((e) => [fmtDateTime(e.at, lang), personById(e.personId)?.name ?? '', t(`role.${e.role}`), t(`action.${e.action}`), record(e.record), `${value(e.before)} → ${value(e.after)}`, e.detail ?? '']);
  return <>
    <PageHeader eyebrow={t('nav.audit')} title={t('audit.title')} description={t('audit.description')} actions={<GuardedButton size="sm" gate={permissionGate(person, 'export_audit')} onClick={() => { downloadCsv('SLB-audit-2027.csv', [headers, ...data]); logExport('@audit', rows.length); }} data-testid="button-export-audit"><Download className="mr-2 h-4 w-4" />{t('common.export')}</GuardedButton>} />
    <Panel title={t('audit.title')} actions={<span className="text-xs text-muted-foreground">{t('audit.count', { shown: rows.length, total: ws.audit.length })}</span>}>
      <div className="flex flex-wrap items-center gap-4 border-b p-3">
        <FilterSelect label={t('audit.action')} value={action} onChange={setAction}>{actions.map((a) => <option key={a} value={a}>{t(`action.${a}`)}</option>)}</FilterSelect>
        <FilterSelect label={t('audit.actor')} value={actor} onChange={setActor}>{PEOPLE.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</FilterSelect>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">{t('audit.from')}<input className="h-9 border border-input bg-background px-2 text-foreground" type="date" aria-label={t('audit.from')} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">{t('audit.to')}<input className="h-9 border border-input bg-background px-2 text-foreground" type="date" aria-label={t('audit.to')} value={to} onChange={(e) => setTo(e.target.value)} /></label>
        {(action !== 'all' || actor !== 'all' || from || to) && <button className="text-xs text-primary" onClick={() => { setAction('all'); setActor('all'); setFrom(''); setTo(''); }}>{t('common.clear')}</button>}
      </div>
      <div className="overflow-x-auto"><table className="desk-table"><thead><tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{data.map((cells, i) => <tr key={rows[i].id}>{cells.map((cell, j) => <td key={j} className={j === 6 ? 'max-w-[260px] whitespace-pre-wrap text-muted-foreground' : 'whitespace-nowrap'}>{cell || '—'}</td>)}</tr>)}</tbody></table>{!rows.length && <p className="p-10 text-center text-sm text-muted-foreground">{t('common.empty')}</p>}</div>
    </Panel>
  </>;
}
