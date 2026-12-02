import { useMemo, useState } from 'react';
import { ArrowRight, Download, Lock, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState, FilterSelect, Gate, PageHeader, Panel, SortHead, useSort } from '@/components/bits';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/i18n/language';
import type { TKey } from '@/i18n/translations';
import { auditAction, auditRole, auditValue } from '@/lib/audit-format';
import { dateTime } from '@/lib/format';
import { deny } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';
import type { AuditAction, AuditEntry } from '@/types';

const ACTIONS: AuditAction[] = ['create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'assign_owner', 'role_switch', 'integration_refresh', 'reset', 'scenario_save'];
type K = 'ts' | 'person' | 'action' | 'record';
const actionTone: Partial<Record<AuditAction, string>> = {
  approve: 'bg-[hsl(var(--risk-on-track))]', reject: 'bg-[hsl(var(--risk-breached))]', submit: 'bg-[hsl(var(--accent))]',
  ai_draft: 'bg-[hsl(var(--accent))]', reset: 'bg-foreground',
};

export default function Audit() {
  const { t, lang } = useLanguage();
  const { state, me, people } = useStore();
  const { toast } = useToast();
  const [action, setAction] = useState('all');
  const [person, setPerson] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const dayKey = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const rows = useMemo(() => state.audit.filter((e) =>
    (action === 'all' || e.action === action) && (person === 'all' || e.person === person) &&
    (!from || dayKey(e.ts) >= from) && (!to || dayKey(e.ts) <= to)), [state.audit, action, person, from, to]);
  const { sorted, key, dir, toggle } = useSort<AuditEntry, K>(rows, {
    ts: (e) => +new Date(e.ts), person: (e) => e.person, action: (e) => auditAction(e, t), record: (e) => e.record,
  }, 'ts', 'desc');
  const exportDeny = deny(me.role, 'export_audit');
  const filtered = action !== 'all' || person !== 'all' || from || to;

  const exportCsv = () => {
    if (exportDeny) return;
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const head = [t('au.col.time'), t('au.col.person'), t('au.col.role'), t('au.col.action'), t('au.col.record'), t('au.col.before'), t('au.col.after'), 'ID'];
    const lines = sorted.map((e) => [dateTime(e.ts, lang), e.person, auditRole(e, t), auditAction(e, t), e.record, auditValue(e.before, t), auditValue(e.after, t), e.id].map(esc).join(','));
    const blob = new Blob(['\ufeff' + [head.map(esc).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-trail-2026-11-27-${lang}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: t('toast.exported'), description: t('toast.exportedBody', { n: sorted.length }) });
  };

  return (
    <div>
      <PageHeader eyebrow={t('nav.section2')} title={t('au.title')} subtitle={t('au.subtitle')}
        actions={<Gate reason={exportDeny}><Button size="sm" onClick={exportCsv} disabled={!!exportDeny} data-testid="button-export-csv"><Download />{t('au.export')}</Button></Gate>}
      />
      <div className="mb-3 flex items-center gap-2 rounded-md border border-dashed bg-card px-3 py-2 text-[12px] text-muted-foreground" data-testid="text-append-only">
        <Lock className="size-3.5" />{t('au.appendOnly')}
      </div>
      <Panel
        title={t('au.title')}
        sub={t('common.results', { n: sorted.length })}
        right={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <FilterSelect value={action} onChange={setAction} testId="filter-audit-action" options={[{ value: 'all', label: t('au.allActions') }, ...ACTIONS.map((a) => ({ value: a, label: t(`action.${a}` as TKey) }))]} />
            <FilterSelect value={person} onChange={setPerson} testId="filter-audit-person" options={[{ value: 'all', label: t('au.allPeople') }, ...people.map((p) => ({ value: p.name, label: p.name }))]} />
            <label className="flex items-center gap-1 text-[11px] text-muted-foreground">{t('au.from')}<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[140px] text-xs" data-testid="input-audit-from" /></label>
            <label className="flex items-center gap-1 text-[11px] text-muted-foreground">{t('au.to')}<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[140px] text-xs" data-testid="input-audit-to" /></label>
          </div>
        }
      >
        {sorted.length === 0 ? (
          <EmptyState icon={SearchX} title={t('au.empty')} action={filtered ? <Button size="sm" variant="outline" onClick={() => { setAction('all'); setPerson('all'); setFrom(''); setTo(''); }} data-testid="button-clear-audit">{t('common.clear')}</Button> : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-[12.5px]" data-testid="table-audit">
              <thead className="border-b bg-muted/40">
                <tr>
                  <SortHead label={t('au.col.time')} active={key === 'ts'} dir={dir} onClick={() => toggle('ts')} testId="sort-audit-ts" />
                  <SortHead label={t('au.col.person')} active={key === 'person'} dir={dir} onClick={() => toggle('person')} testId="sort-audit-person" />
                  <th className="h-9 px-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t('au.col.role')}</th>
                  <SortHead label={t('au.col.action')} active={key === 'action'} dir={dir} onClick={() => toggle('action')} testId="sort-audit-action" />
                  <SortHead label={t('au.col.record')} active={key === 'record'} dir={dir} onClick={() => toggle('record')} testId="sort-audit-record" />
                  <th className="h-9 px-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t('au.col.before')} / {t('au.col.after')}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((e, i) => (
                  <tr key={e.id} className="fade-up border-b last:border-0" style={{ animationDelay: `${Math.min(i, 14) * 25}ms` }} data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap px-3 py-2.5 tabular text-muted-foreground">{dateTime(e.ts, lang)}</td>
                    <td className="px-3 font-medium">{e.person}</td>
                    <td className="px-3 text-muted-foreground">{auditRole(e, t)}</td>
                    <td className="px-3"><span className="inline-flex items-center gap-1.5"><span className={cn('size-1.5 rounded-full bg-primary/60', actionTone[e.action])} />{auditAction(e, t)}</span></td>
                    <td className="px-3 font-medium tabular">{e.record}</td>
                    <td className="px-3">
                      {e.before.kind === 'none' && e.after.kind === 'none' ? <span className="text-muted-foreground">—</span> : (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-muted-foreground">{auditValue(e.before, t) || '—'}</span>
                          <ArrowRight className="size-3 text-muted-foreground" />
                          <span className="font-medium">{auditValue(e.after, t) || '—'}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
