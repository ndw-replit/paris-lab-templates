import { useMemo, useState } from 'react';
import { ArrowRight, Download, FileLock2, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/common/date-picker';
import { EmptyState } from '@/components/common/empty-state';
import { Guard } from '@/components/common/guard';
import { PageHeader } from '@/components/common/page-header';
import { Panel } from '@/components/common/panel';
import { PersonAvatar } from '@/components/common/person-chip';
import { PEOPLE } from '@/data/seed';
import type { AuditAction, PersonId } from '@/data/types';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { auditCsvRows, formatValue, recordLabel } from '@/lib/audit-format';
import { downloadCsv } from '@/lib/export-csv';
import { TODAY_ISO } from '@/lib/clock';
import { usePermissions } from '@/lib/permissions';
import { personName } from '@/store/selectors';
import { useAppState } from '@/store/store';
import { cn } from '@/lib/utils';

const ACTIONS: AuditAction[] = ['create', 'edit', 'aiDraft', 'submit', 'approve', 'reject', 'roleSwitch', 'integrationRefresh', 'reset'];
const ACTION_TONE: Partial<Record<AuditAction, string>> = {
  approve: 'bg-[hsl(var(--st-approved-bg))] text-[hsl(var(--st-approved))]',
  reject: 'bg-[hsl(var(--st-rejected-bg))] text-[hsl(var(--st-rejected))]',
  submit: 'bg-[hsl(var(--st-submitted-bg))] text-[hsl(var(--st-submitted))]',
  aiDraft: 'bg-[hsl(var(--accent-soft))] text-accent-foreground',
  create: 'bg-primary/[0.08] text-primary',
};

export default function AuditPage() {
  const s = useAppState();
  const i18n = useI18n();
  const { t, fmtDateTime } = i18n;
  const { can, reason } = usePermissions();
  const { toast } = useToast();
  const [action, setAction] = useState<'all' | AuditAction>('all');
  const [person, setPerson] = useState<'all' | PersonId>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const entries = useMemo(
    () => s.audit.filter((e) => (action === 'all' || e.action === action) && (person === 'all' || e.person === person) && (!from || e.at.slice(0, 10) >= from) && (!to || e.at.slice(0, 10) <= to)),
    [s.audit, action, person, from, to],
  );
  const clear = () => { setAction('all'); setPerson('all'); setFrom(''); setTo(''); };

  return (
    <div>
      <PageHeader
        eyebrow={t('audit.eyebrow')}
        title={t('nav.audit')}
        description={t('audit.description')}
        actions={
          <Guard blocked={!can('exportAudit')} reason={reason('exportAudit')}>
            <Button size="sm" variant="outline" disabled={!can('exportAudit')} data-testid="button-export-csv"
              onClick={() => {
                downloadCsv(`audit-trail-${TODAY_ISO}.csv`, auditCsvRows(entries, i18n));
                toast({ title: t('toast.exported'), description: t('toast.exportedBody', { n: entries.length }) });
              }}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />{t('audit.export')}
            </Button>
          </Guard>
        }
      />
      <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-[12px] text-muted-foreground" data-testid="notice-append-only">
        <FileLock2 className="h-3.5 w-3.5 text-primary" />{t('audit.appendOnly')}
      </div>
      <Panel
        title={t('audit.tableTitle', { n: entries.length, total: s.audit.length })}
        bodyClassName="p-0"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={action} onValueChange={(v) => setAction(v as 'all' | AuditAction)}>
              <SelectTrigger className="h-8 w-[170px] bg-card text-[12px]" data-testid="filter-action"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filter.allActions')}</SelectItem>
                {ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`action.${a}`)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={person} onValueChange={(v) => setPerson(v as 'all' | PersonId)}>
              <SelectTrigger className="h-8 w-[170px] bg-card text-[12px]" data-testid="filter-person"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('filter.allPeople')}</SelectItem>
                {PEOPLE.map((p) => <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1 text-[11.5px] text-muted-foreground">
              <div className="w-[132px]"><DatePicker value={from} onChange={setFrom} testId="filter-from" emptyLabel={t('filter.anyDate')} clearLabel={t('filter.clearDate')} /></div>
              <span>{t('filter.to')}</span>
              <div className="w-[132px]"><DatePicker value={to} onChange={setTo} testId="filter-to" emptyLabel={t('filter.anyDate')} clearLabel={t('filter.clearDate')} /></div>
            </div>
          </div>
        }
      >
        {entries.length === 0 ? (
          <EmptyState icon={SearchX} title={t('audit.emptyTitle')} body={t('audit.emptyBody')} action={<Button size="sm" variant="outline" onClick={clear}>{t('filter.clear')}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-[12.5px]">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  <th className="px-3 py-2 pl-4">{t('audit.col.timestamp')}</th>
                  <th className="px-3 py-2">{t('audit.col.person')}</th>
                  <th className="px-3 py-2">{t('audit.col.action')}</th>
                  <th className="px-3 py-2">{t('audit.col.record')}</th>
                  <th className="px-3 py-2">{t('audit.col.changes')}</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="border-b border-border/60 align-top last:border-0 hover:bg-muted/30" data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap px-3 py-2.5 pl-4 tabular-nums text-muted-foreground">{fmtDateTime(e.at)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <PersonAvatar id={e.person} />
                        <div className="leading-tight">
                          <div className="whitespace-nowrap font-medium">{personName(e.person)}</div>
                          <div className="whitespace-nowrap text-[11px] text-muted-foreground">{t(`role.${e.role}`)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5"><span className={cn('whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold', ACTION_TONE[e.action] ?? 'bg-muted text-foreground/80')}>{t(`action.${e.action}`)}</span></td>
                    <td className="px-3 py-2.5">
                      <div className="text-[10.5px] uppercase tracking-wide text-muted-foreground">{t(`record.${e.recordType}`)}</div>
                      <div className="font-medium">{recordLabel(e, i18n)}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      {e.changes.length === 0 ? <span className="text-muted-foreground">—</span> : (
                        <ul className="space-y-1">
                          {e.changes.map((c, idx) => (
                            <li key={idx} className="flex flex-wrap items-center gap-1.5 text-[12px]">
                              <span className="text-muted-foreground">{t(`field.${c.field}`)}{t('common.colon')}</span>
                              <span className="max-w-[220px] truncate rounded bg-muted px-1.5 py-px text-foreground/70 line-through decoration-foreground/30" title={formatValue(c, c.before, i18n)}>{formatValue(c, c.before, i18n)}</span>
                              <ArrowRight className="h-3 w-3 text-muted-foreground" />
                              <span className="max-w-[260px] truncate rounded bg-primary/[0.07] px-1.5 py-px font-medium text-primary" title={formatValue(c, c.after, i18n)}>{formatValue(c, c.after, i18n)}</span>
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
      </Panel>
    </div>
  );
}
