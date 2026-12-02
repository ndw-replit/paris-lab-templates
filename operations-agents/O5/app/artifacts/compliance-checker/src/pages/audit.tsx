import { useMemo, useState } from 'react';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import { PageHeader, GatedButton, SelectNative, EmptyState, Initials } from '@/components/common';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PEOPLE, personName } from '@/data/seed';
import type { AuditAction, AuditEntry } from '@/lib/types';
import { formatValue } from '@/lib/audit-format';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Download, Lock, ScrollText, X } from 'lucide-react';

const ACTIONS: AuditAction[] = ['create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'run_checks', 'role_switch', 'integration_refresh', 'reset', 'export'];
const TONE: Partial<Record<AuditAction, string>> = {
  approve: 'bg-ok/10 text-ok border-ok/30', reject: 'bg-bad/10 text-bad border-bad/30', submit: 'bg-brand-accent/25 text-brand-accent-foreground border-brand-accent/50',
  run_checks: 'bg-primary/10 text-primary border-primary/25', ai_draft: 'bg-secondary text-primary border-primary/20', reset: 'bg-bad/5 text-bad border-bad/20',
};

export default function Audit() {
  const i = useI18n();
  const { t, tk, fmtDateTime } = i;
  const store = useStore();
  const [action, setAction] = useState<string>('all');
  const [person, setPerson] = useState<string>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sortKey, setSortKey] = useState<'ts' | 'person' | 'action'>('ts');
  const [desc, setDesc] = useState(true);

  const label = (a: AuditEntry) => (a.recordType === 'integration' ? tk('integ.' + a.recordId + '.name') : a.recordType === 'workspace' ? tk('recordType.workspace') : a.recordType === 'audit' ? tk('recordType.audit') : a.recordLabel);
  const vf = (c: AuditEntry['changes'][number], v: AuditEntry['changes'][number]['before']) => formatValue(c, v, { tk, fmtDate: i.fmtDate, fmtDateTime: i.fmtDateTime, fmtNum: i.fmtNum, t });

  const rows = useMemo(() => {
    let r = store.state.audit.filter((a) => (action === 'all' || a.action === action) && (person === 'all' || a.personId === person) && (!from || a.ts.slice(0, 10) >= from) && (!to || a.ts.slice(0, 10) <= to));
    r = [...r].sort((a, b) => {
      const x = sortKey === 'ts' ? a.ts : sortKey === 'person' ? personName(a.personId) : tk('action.' + a.action);
      const y = sortKey === 'ts' ? b.ts : sortKey === 'person' ? personName(b.personId) : tk('action.' + b.action);
      return (x < y ? -1 : x > y ? 1 : a.id.localeCompare(b.id)) * (desc ? -1 : 1);
    });
    return r;
  }, [store.state.audit, action, person, from, to, sortKey, desc, tk]);

  const exportCsv = () => {
    const esc = (s: string) => '"' + s.replace(/"/g, '""') + '"';
    const header = [t('audit.colId'), t('audit.colTime'), t('audit.colPerson'), t('field.role'), t('audit.colAction'), t('audit.colRecordType'), t('audit.colRecord'), t('audit.colChanges')];
    const lines = rows.map((a) => [a.id, a.ts, personName(a.personId), tk('role.' + a.role), tk('action.' + a.action), tk('recordType.' + a.recordType), a.recordId + ' ' + label(a),
      a.changes.map((c) => tk('field.' + c.field) + ': ' + vf(c, c.before) + ' -> ' + vf(c, c.after)).join(' | ')].map((x) => esc(String(x))).join(','));
    const blob = new Blob(['\ufeff' + [header.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const el = document.createElement('a');
    el.href = url;
    el.download = 'audit-trail-' + new Date().toISOString().slice(0, 10) + '.csv';
    el.click();
    URL.revokeObjectURL(url);
    store.recordExport(rows.length);
    toast.success(t('toast.exported', { n: rows.length }));
  };
  const SortBtn = ({ k, children }: { k: typeof sortKey; children: React.ReactNode }) => (
    <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => (sortKey === k ? setDesc(!desc) : (setSortKey(k), setDesc(k === 'ts')))} data-testid={'sort-audit-' + k}>
      {children}{sortKey === k && (desc ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
    </button>
  );
  const filtered = action !== 'all' || person !== 'all' || from || to;

  return (
    <div>
      <PageHeader
        title={t('audit.title')}
        subtitle={<span className="inline-flex items-center gap-1.5"><Lock className="size-3.5" />{t('audit.appendOnly')}</span>}
        actions={<GatedButton perm={store.can('export_audit')} size="sm" onClick={exportCsv} disabled={rows.length === 0} data-testid="button-export-csv"><Download className="size-3.5" />{t('audit.export', { n: rows.length })}</GatedButton>}
      />
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-card-border bg-card p-2">
        <SelectNative value={action} onChange={(e) => setAction(e.target.value)} data-testid="select-audit-action">
          <option value="all">{t('audit.allActions')}</option>
          {ACTIONS.map((a) => <option key={a} value={a}>{tk('action.' + a)}</option>)}
        </SelectNative>
        <SelectNative value={person} onChange={(e) => setPerson(e.target.value)} data-testid="select-audit-person">
          <option value="all">{t('audit.allPeople')}</option>
          {PEOPLE.map((p) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
        </SelectNative>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t('audit.from')}<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[150px]" data-testid="input-audit-from" /></label>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t('audit.to')}<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[150px]" data-testid="input-audit-to" /></label>
        {filtered && <Button variant="ghost" size="sm" onClick={() => { setAction('all'); setPerson('all'); setFrom(''); setTo(''); }} data-testid="button-audit-clear"><X className="size-3.5" />{t('common.clearFilters')}</Button>}
        <span className="ml-auto pr-2 text-xs text-muted-foreground tabular">{t('audit.count', { n: rows.length, total: store.state.audit.length })}</span>
      </div>
      <div className="overflow-hidden rounded-lg border border-card-border bg-card">
        {rows.length === 0 ? (
          <EmptyState icon={<ScrollText />} title={t('audit.emptyTitle')} body={t('audit.emptyBody')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="bg-muted/50">
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2.5 font-medium"><SortBtn k="ts">{t('audit.colTime')}</SortBtn></th>
                  <th className="px-3 py-2.5 font-medium"><SortBtn k="person">{t('audit.colPerson')}</SortBtn></th>
                  <th className="px-3 py-2.5 font-medium"><SortBtn k="action">{t('audit.colAction')}</SortBtn></th>
                  <th className="px-3 py-2.5 font-medium">{t('audit.colRecord')}</th>
                  <th className="px-3 py-2.5 font-medium">{t('audit.colChanges')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a, idx) => (
                  <tr key={a.id} className="row-hover border-b border-border/60 align-top last:border-0 rise" style={{ animationDelay: Math.min(idx, 20) * 15 + 'ms' }} data-testid={'row-audit-' + a.id}>
                    <td className="whitespace-nowrap px-3 py-2.5"><div className="tabular text-xs">{fmtDateTime(a.ts)}</div><div className="id-mono text-[10px] text-muted-foreground">{a.id}</div></td>
                    <td className="px-3 py-2.5"><div className="flex items-center gap-2"><Initials id={a.personId} /><div className="leading-tight"><div className="text-xs font-medium">{personName(a.personId)}</div><div className="text-[11px] text-muted-foreground">{tk('role.' + a.role)}</div></div></div></td>
                    <td className="px-3 py-2.5"><span className={cn('inline-flex whitespace-nowrap rounded border px-1.5 py-0.5 text-[11px] font-medium', TONE[a.action] ?? 'bg-muted text-foreground/80 border-border')}>{tk('action.' + a.action)}</span></td>
                    <td className="px-3 py-2.5 text-xs"><div className="text-[11px] text-muted-foreground">{tk('recordType.' + a.recordType)}</div><div>{label(a)}</div></td>
                    <td className="px-3 py-2.5 text-xs">
                      {a.changes.length === 0 ? <span className="text-muted-foreground">—</span> : (
                        <ul className="space-y-0.5">
                          {a.changes.map((c, ci) => (
                            <li key={ci} className="flex flex-wrap items-baseline gap-x-1.5">
                              <span className="text-muted-foreground">{tk('field.' + c.field)}</span>
                              {c.before !== null && c.before !== '' && <><span className="max-w-[200px] truncate text-bad/80 line-through decoration-bad/40">{vf(c, c.before)}</span><span className="text-muted-foreground">→</span></>}
                              <span className="max-w-[260px] truncate font-medium">{vf(c, c.after)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
