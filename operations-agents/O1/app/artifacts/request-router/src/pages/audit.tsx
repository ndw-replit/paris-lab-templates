import { useMemo } from 'react';
import { Link } from 'wouter';
import { Download, FilterX, Lock, ScrollText } from 'lucide-react';
import { brand } from '@/config/brand';
import { PEOPLE, TODAY, type AuditAction, type AuditEntry } from '@/data/seed';
import { check } from '@/domain/permissions';
import { useWorkspace, personById } from '@/store/workspace';
import { useI18n } from '@/i18n/language';
import { useQueryParams } from '@/lib/use-query-params';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { EmptyState, GuardedButton, PageHeader, PersonChip, useDocumentTitle } from '@/components/kit';
import { ChangeList, formatAuditValue, recordLabel } from '@/components/audit-format';

const ACTIONS: AuditAction[] = ['create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'book', 'role_switch', 'integration_refresh', 'reset', 'export'];

const ACTION_TONE: Partial<Record<AuditAction, string>> = {
  approve: 'bg-success/10 text-success',
  reject: 'bg-destructive/10 text-destructive',
  submit: 'bg-accent/25 text-gold-ink',
  book: 'bg-primary text-primary-foreground',
  ai_draft: 'bg-accent/15 text-gold-ink',
  create: 'bg-primary/[0.08] text-primary',
};

export default function AuditPage() {
  const { state, person, actions } = useWorkspace();
  const { t, fmt } = useI18n();
  const [params, setParams] = useQueryParams();
  useDocumentTitle(t('nav.audit'));
  const action = params.get('action') ?? 'all';
  const who = params.get('person') ?? 'all';
  const day = params.get('date') ?? 'all';

  const days = useMemo(() => Array.from(new Set(state.audit.map((e) => e.timestamp.slice(0, 10)))).sort().reverse(), [state.audit]);
  const rows = useMemo(
    () =>
      [...state.audit]
        .sort((a, b) => b.seq - a.seq)
        .filter((e) => (action === 'all' || e.action === action) && (who === 'all' || e.actorId === who) && (day === 'all' || e.timestamp.startsWith(day))),
    [state.audit, action, who, day],
  );
  const anyFilter = action !== 'all' || who !== 'all' || day !== 'all';
  const exportRes = check(person, 'export_audit');

  const exportCsv = () => {
    const header = [t('col.timestamp'), t('col.person'), t('col.role'), t('col.action'), t('col.record'), t('col.changes'), t('col.note')];
    const changeText = (e: AuditEntry) =>
      e.changes.map((c) => `${t(`audit.field.${c.field}`)}: ${formatAuditValue(c.kind, c.before, t, fmt)} -> ${formatAuditValue(c.kind, c.after, t, fmt)}`).join('; ');
    const lines = rows.map((e) => [e.timestamp.replace('T', ' '), personById(e.actorId).name, t(`role.${e.roleId}`), t(`audit.action.${e.action}`), recordLabel(e.recordId, t), changeText(e), e.note ?? '']);
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [header, ...lines].map((l) => l.map(esc).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${brand.storageKey}-audit-${TODAY}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    actions.logExport();
    toast({ title: t('toast.exported.title'), description: t('toast.exported.body', { count: rows.length }) });
  };

  return (
    <div>
      <PageHeader
        eyebrow={t('audit.eyebrow')}
        title={t('audit.title')}
        description={t('audit.description')}
        actions={
          <GuardedButton result={exportRes} size="sm" onClick={exportCsv} disabled={rows.length === 0} data-testid="button-export-csv">
            <Download />
            {t('audit.export')}
          </GuardedButton>
        }
      />

      <div className="mb-3 flex items-center gap-2.5 rounded-md border border-primary/15 bg-primary/[0.04] px-3.5 py-2 text-[12.5px] rise" data-testid="notice-append-only">
        <Lock className="h-4 w-4 shrink-0 text-primary" />
        <span><span className="font-semibold text-primary">{t('audit.appendOnly.title')}</span> <span className="text-foreground/75">{t('audit.appendOnly.body')}</span></span>
      </div>

      <div className="card-surface rise" style={{ animationDelay: '60ms' }}>
        <div className="flex flex-wrap items-center gap-2 border-b border-border/70 px-3 py-2.5">
          <Select value={action} onValueChange={(v) => setParams({ action: v })}>
            <SelectTrigger className={cn('h-8 w-auto min-w-[150px] gap-2 text-[12px]', action !== 'all' && 'border-primary/40')} data-testid="filter-action">
              <span className="text-muted-foreground">{t('col.action')}:</span><SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('filter.allActions')}</SelectItem>
              {ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`audit.action.${a}`)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={who} onValueChange={(v) => setParams({ person: v })}>
            <SelectTrigger className={cn('h-8 w-auto min-w-[150px] gap-2 text-[12px]', who !== 'all' && 'border-primary/40')} data-testid="filter-person">
              <span className="text-muted-foreground">{t('col.person')}:</span><SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('filter.allPeople')}</SelectItem>
              {PEOPLE.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={day} onValueChange={(v) => setParams({ date: v })}>
            <SelectTrigger className={cn('h-8 w-auto min-w-[150px] gap-2 text-[12px]', day !== 'all' && 'border-primary/40')} data-testid="filter-date">
              <span className="text-muted-foreground">{t('col.date')}:</span><SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('filter.allDates')}</SelectItem>
              {days.map((d) => <SelectItem key={d} value={d}><span className="capitalize">{fmt.dateShort(d)}</span></SelectItem>)}
            </SelectContent>
          </Select>
          {anyFilter && (
            <Button variant="ghost" size="sm" className="h-8 text-[12px]" onClick={() => setParams({ action: null, person: null, date: null })} data-testid="button-clear-audit-filters">
              <FilterX />
              {t('filter.clear')}
            </Button>
          )}
          <div className="ml-auto text-[12px] text-muted-foreground" data-testid="text-audit-count">{t('audit.count', { shown: rows.length, total: state.audit.length })}</div>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<ScrollText className="h-5 w-5" />} title={t('audit.empty.title')} body={t('audit.empty.body')} />
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full min-w-[1100px] text-[12.5px]">
              <thead className="border-b border-border/70 bg-muted/40 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">{t('col.timestamp')}</th>
                  <th className="px-3 py-2 font-medium">{t('col.person')}</th>
                  <th className="px-3 py-2 font-medium">{t('col.role')}</th>
                  <th className="px-3 py-2 font-medium">{t('col.action')}</th>
                  <th className="px-3 py-2 font-medium">{t('col.record')}</th>
                  <th className="px-3 py-2 font-medium">{t('col.changes')}</th>
                  <th className="px-3 py-2 font-medium">{t('col.note')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e, i) => (
                  <tr key={e.id} className="border-b border-border/50 align-top transition-colors last:border-0 hover:bg-muted/30 rise" style={{ animationDelay: `${Math.min(i, 18) * 16}ms` }} data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap px-3 py-2 tabular">
                      <div>{fmt.dateShort(e.timestamp)}</div>
                      <div className="text-[11.5px] text-muted-foreground">{fmt.time(e.timestamp)} · <span className="font-mono text-[10.5px]">{e.id}</span></div>
                    </td>
                    <td className="px-3 py-2"><PersonChip person={personById(e.actorId)} /></td>
                    <td className="max-w-[180px] px-3 py-2 text-[12px] text-muted-foreground">{t(`role.${e.roleId}`)}</td>
                    <td className="px-3 py-2">
                      <span className={cn('inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold', ACTION_TONE[e.action] ?? 'bg-muted text-foreground/80')}>{t(`audit.action.${e.action}`)}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {e.recordId.startsWith('RQ-') ? (
                        <Link href={`/inbox?request=${e.recordId}`} className="font-mono text-[12px] font-semibold text-primary hover:underline">{e.recordId}</Link>
                      ) : (
                        recordLabel(e.recordId, t)
                      )}
                    </td>
                    <td className="px-3 py-2"><ChangeList changes={e.changes} t={t} fmt={fmt} /></td>
                    <td className="max-w-[240px] px-3 py-2 text-[12px] text-foreground/80">{e.note ?? <span className="text-muted-foreground">—</span>}</td>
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
