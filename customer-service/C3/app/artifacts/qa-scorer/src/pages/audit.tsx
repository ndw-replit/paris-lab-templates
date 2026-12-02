import { useState } from 'react';
import { useSearch } from 'wouter';
import { Download, Lock, ScrollText, ArrowRight } from 'lucide-react';
import { useWorkspace } from '@/store/workspace';
import { AUDIT_ACTIONS, PEOPLE, personById, type AuditAction, type AuditEntry, type ActorId } from '@/data/seed';
import { check } from '@/lib/permissions';
import { EmptyState, Guarded, PageHeader, Panel, useLabels } from '@/components/common';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import type { TKey } from '@/i18n/translations';
import { cn } from '@/lib/utils';

const DATES = ['2026-11-27'];

export default function Audit() {
  const { t, state, person, fmtDate, fmtDateTime, lang } = useWorkspace();
  const { actorName, valueText } = useLabels();
  const search = useSearch();
  const [action, setAction] = useState<'all' | AuditAction>('all');
  const [who, setWho] = useState<'all' | ActorId>((new URLSearchParams(search).get('person') as ActorId) ?? 'all');
  const [date, setDate] = useState('all');

  const rows = [...state.audit]
    .filter((e) => (action === 'all' || e.action === action) && (who === 'all' || e.actor === who) && (date === 'all' || e.ts.startsWith(date)))
    .reverse();

  const detailText = (e: AuditEntry) => {
    if (!e.detail) return '';
    const vars: Record<string, string | number> = { ...(e.detail.vars ?? {}) };
    if (e.detail.personVar) vars.name = personById(e.detail.personVar).name;
    if (e.detail.systemVar) vars.system = t(`int_${e.detail.systemVar}` as TKey);
    return t(e.detail.key, vars);
  };
  const changeText = (e: AuditEntry) => (e.changes ?? []).map((c) => `${t(c.field)}: ${valueText(c.before)} → ${valueText(c.after)}`).join('; ');

  const exportCheck = check(person, 'export_audit', t);
  const doExport = () => {
    const head = [t('col_time'), t('col_person'), t('col_role'), t('col_action'), t('col_record'), t('col_change')];
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = rows.map((e) => [
      new Date(e.ts).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB'),
      actorName(e.actor),
      e.role ? t(`role_${e.role}` as TKey) : t('person_system'),
      t(`act_${e.action}` as TKey),
      e.record,
      [detailText(e), changeText(e)].filter(Boolean).join(' | '),
    ].map(esc).join(','));
    const blob = new Blob(['\ufeff' + [head.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qa-scorer-audit-2026-11-27-${lang}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: t('toast_exported'), description: t('toast_exported_desc', { n: rows.length }) });
  };

  return (
    <div>
      <PageHeader
        title={t('au_title')}
        sub={t('au_sub')}
        actions={<Guarded variant="outline" check={exportCheck} onClick={doExport} data-testid="button-export-csv"><Download className="mr-1.5 h-4 w-4" />{t('export_csv')}</Guarded>}
      />
      <Panel
        bodyClass="p-0"
        title={
          <div className="flex flex-wrap gap-2 font-normal">
            <Select value={action} onValueChange={(v) => setAction(v as AuditAction)}>
              <SelectTrigger className="h-8 w-[200px] text-[12.5px]" data-testid="filter-action"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('all_actions')}</SelectItem>
                {AUDIT_ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`act_${a}` as TKey)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={who} onValueChange={(v) => setWho(v as ActorId)}>
              <SelectTrigger className="h-8 w-[180px] text-[12.5px]" data-testid="filter-person"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('all_people')}</SelectItem>
                <SelectItem value="system">{t('person_system')}</SelectItem>
                {PEOPLE.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={date} onValueChange={setDate}>
              <SelectTrigger className="h-8 w-[160px] text-[12.5px]" data-testid="filter-date"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('any_date')}</SelectItem>
                {DATES.map((d) => <SelectItem key={d} value={d}>{fmtDate(d)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        }
        actions={
          <div className="flex items-center gap-3 pt-1">
            <span className="text-[11.5px] text-muted-foreground tnum">{t('entries', { n: rows.length })}</span>
            <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary" title={t('append_only_body')} data-testid="text-append-only"><Lock className="h-3 w-3" />{t('append_only')}</span>
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState icon={<ScrollText className="h-5 w-5" />} title={t('au_empty')} action={<Button size="sm" variant="outline" onClick={() => { setAction('all'); setWho('all'); setDate('all'); }}>{t('clear_filters')}</Button>} />
        ) : (
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full text-[12.5px]">
              <thead className="border-b border-border bg-secondary/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  {(['col_time', 'col_person', 'col_action', 'col_record', 'col_change'] as const).map((k) => <th key={k} className="whitespace-nowrap px-3 py-2 font-semibold">{t(k)}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id} className="border-b border-border/60 align-top last:border-0 hover:bg-secondary/30" data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground tnum">{fmtDateTime(e.ts)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div className="font-medium">{actorName(e.actor)}</div>
                      <div className="text-[11px] text-muted-foreground">{e.role ? t(`role_${e.role}` as TKey) : 'HubSpot · Workday'}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-medium', e.actor === 'system' ? 'bg-secondary text-secondary-foreground' : ['approve'].includes(e.action) ? 'bg-[hsl(160_35%_91%)] text-[hsl(165_45%_24%)]' : ['reject', 'return_to_draft'].includes(e.action) ? 'bg-[hsl(6_70%_94%)] text-[hsl(4_60%_38%)]' : e.action === 'ai_draft' ? 'bg-accent/30 text-accent-foreground' : 'bg-primary/10 text-primary')}>
                        {t(`act_${e.action}` as TKey)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium text-primary tnum">{e.record}</td>
                    <td className="px-3 py-2.5">
                      {e.detail && <div className="text-muted-foreground">{detailText(e)}</div>}
                      {(e.changes ?? []).map((c, i) => (
                        <div key={i} className="flex flex-wrap items-center gap-1.5">
                          <span className="text-muted-foreground">{t(c.field)}:</span>
                          <span className="rounded bg-secondary px-1.5 line-through decoration-muted-foreground/50">{valueText(c.before)}</span>
                          <ArrowRight className="h-3 w-3 text-muted-foreground" />
                          <span className="rounded bg-accent/25 px-1.5 font-medium">{valueText(c.after)}</span>
                        </div>
                      ))}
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
