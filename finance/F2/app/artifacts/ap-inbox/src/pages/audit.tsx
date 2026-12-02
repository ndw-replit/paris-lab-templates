import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { Download, Lock, ScrollText, X, ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader, Panel } from '@/components/page-header';
import { GuardedButton } from '@/components/guarded-button';
import { EmptyState } from '@/components/empty-state';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';
import { useActionFeedback } from '@/hooks/use-action-feedback';
import { auditInvoiceKey, formatAuditValue, recordLabel } from '@/domain/auditFormat';
import type { AuditAction } from '@/domain/types';

const ACTIONS: AuditAction[] = ['create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'role_switch', 'integration_refresh', 'reset', 'run_matching', 'export'];
const ALL = '__all';

export default function Audit() {
  const { t, fmt, lang } = useI18n();
  const { data, people, peopleById, can, exportAudit } = useWorkspace();
  const feedback = useActionFeedback();
  const [action, setAction] = useState<string>(ALL);
  const [personId, setPersonId] = useState<string>(ALL);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const entries = useMemo(
    () =>
      [...data.audit]
        .sort((a, b) => b.seq - a.seq)
        .filter((e) => (action === ALL || e.action === action) && (personId === ALL || e.personId === personId) && (!from || e.ts.slice(0, 10) >= from) && (!to || e.ts.slice(0, 10) <= to)),
    [data.audit, action, personId, from, to],
  );
  const anyFilter = action !== ALL || personId !== ALL || !!from || !!to;
  const clear = () => { setAction(ALL); setPersonId(ALL); setFrom(''); setTo(''); };

  return (
    <div>
      <PageHeader
        title={t('nav.audit')}
        subtitle={<span className="inline-flex items-center gap-1.5"><Lock className="h-3 w-3" />{t('audit.subtitle')}</span>}
        actions={
          <GuardedButton check={can.exportAudit()} size="sm" className="h-8 gap-1.5" onClick={() => feedback(exportAudit(entries, lang), { count: entries.length })} data-testid="button-export-audit">
            <Download className="h-3.5 w-3.5" /> {t('audit.exportCsv')}
          </GuardedButton>
        }
      />
      <Panel className="rise rise-1">
        <div className="flex flex-wrap items-center gap-2 border-b border-border/70 p-3">
          <Select value={action} onValueChange={setAction}>
            <SelectTrigger className="h-8 w-[200px] bg-card text-xs" data-testid="filter-audit-action"><span className="mr-1 text-muted-foreground">{t('field.auditAction')}:</span><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL} className="text-xs">{t('common.all')}</SelectItem>
              {ACTIONS.map((a) => <SelectItem key={a} value={a} className="text-xs">{t(`audit.action.${a}` as TranslationKey)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={personId} onValueChange={setPersonId}>
            <SelectTrigger className="h-8 w-[190px] bg-card text-xs" data-testid="filter-audit-person"><span className="mr-1 text-muted-foreground">{t('field.person')}:</span><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL} className="text-xs">{t('common.all')}</SelectItem>
              {people.map((p) => <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t('field.dateFrom')}<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[140px] bg-card text-xs" data-testid="input-audit-from" /></label>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">{t('field.dateTo')}<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[140px] bg-card text-xs" data-testid="input-audit-to" /></label>
          {anyFilter && <Button variant="ghost" size="sm" className="h-8 gap-1 text-xs" onClick={clear}><X className="h-3 w-3" />{t('common.clearFilters')}</Button>}
          <span className="ml-auto inline-flex items-center gap-2 text-[11.5px] text-muted-foreground">
            <span className="tnum">{t('audit.count', { count: entries.length, total: data.audit.length })}</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide"><Lock className="h-3 w-3" />{t('audit.immutable')}</span>
          </span>
        </div>
        {entries.length === 0 ? (
          <EmptyState icon={ScrollText} title={t('audit.empty')} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-[12px]">
              <thead className="bg-muted/50 text-left text-[11px] text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">#</th>
                  <th className="px-3 py-2 font-medium">{t('field.timestamp')}</th>
                  <th className="px-3 py-2 font-medium">{t('field.person')}</th>
                  <th className="px-3 py-2 font-medium">{t('field.auditAction')}</th>
                  <th className="px-3 py-2 font-medium">{t('field.record')}</th>
                  <th className="px-3 py-2 font-medium">{t('field.changedField')}</th>
                  <th className="px-3 py-2 font-medium">{t('field.before')} → {t('field.after')}</th>
                  <th className="px-3 py-2 font-medium">{t('field.note')}</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => {
                  const key = auditInvoiceKey(e);
                  const before = formatAuditValue(e.before, t, fmt);
                  const after = formatAuditValue(e.after, t, fmt);
                  const label = recordLabel(e.record, t, fmt);
                  return (
                    <tr key={e.id} className="border-t border-border/60 align-top hover:bg-muted/30" data-testid={`row-audit-${e.seq}`}>
                      <td className="tnum px-3 py-2 text-muted-foreground">{e.seq}</td>
                      <td className="tnum whitespace-nowrap px-3 py-2">{fmt.dateTime(e.ts)}</td>
                      <td className="whitespace-nowrap px-3 py-2"><span className="font-medium">{peopleById[e.personId]?.name ?? e.personId}</span><span className="block text-[11px] text-muted-foreground">{t(`role.${e.role}` as TranslationKey)}</span></td>
                      <td className="whitespace-nowrap px-3 py-2"><span className="rounded bg-primary/8 px-1.5 py-0.5 text-[11px] font-medium text-primary ring-1 ring-inset ring-primary/15">{t(`audit.action.${e.action}` as TranslationKey)}</span></td>
                      <td className="px-3 py-2">
                        <span className="block text-[10.5px] uppercase tracking-wide text-muted-foreground">{t(`record.${e.record.type}` as TranslationKey)}</span>
                        {key ? (
                          <Link href={`/inbox?invoice=${encodeURIComponent(key)}`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline" data-testid={`link-audit-record-${e.seq}`}>{label}<ArrowRight className="h-3 w-3" /></Link>
                        ) : (
                          <span className="font-medium">{label}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">{e.field ? t(e.field) : ''}</td>
                      <td className="max-w-[340px] px-3 py-2">
                        {(before || after) && (
                          <span className="leading-relaxed">
                            {before && <span className="text-muted-foreground line-through decoration-muted-foreground/40">{before}</span>}
                            {before && after && <span className="mx-1 text-muted-foreground">→</span>}
                            {after && <span className="font-medium">{after}</span>}
                          </span>
                        )}
                      </td>
                      <td className="max-w-[220px] px-3 py-2 text-muted-foreground">{formatAuditValue(e.note, t, fmt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
