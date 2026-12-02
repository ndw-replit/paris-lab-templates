import { useMemo, useState } from 'react';
import { useSearch } from 'wouter';
import { ArrowRight, Download, FileX2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PageHeader, Panel } from '@/components/app/page-header';
import { GatedButton } from '@/components/app/gated-button';
import { PersonAvatar } from '@/components/app/person-avatar';
import { EmptyState } from '@/components/app/empty-state';
import { useToast } from '@/hooks/use-toast';
import { useI18n, type TKey } from '@/i18n/use-i18n';
import { people, TODAY } from '@/data/seed';
import { csvCell, downloadFile } from '@/lib/download';
import { can } from '@/lib/permissions';
import { fullName, personById } from '@/lib/people';
import { AUDIT_ACTIONS, type AuditAction, type AuditEntry } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

const actionTone: Partial<Record<AuditAction, string>> = {
  approve: 'bg-[hsl(158_40%_93%)] text-[hsl(var(--success))]',
  reject: 'bg-destructive/10 text-destructive',
  submit: 'bg-[hsl(var(--accent-soft))] text-[hsl(32_70%_30%)]',
  ai_draft: 'bg-[hsl(var(--accent-soft))] text-[hsl(32_70%_30%)]',
  reset: 'bg-destructive/10 text-destructive',
};

export default function AuditPage() {
  const ws = useWorkspace();
  const i = useI18n();
  const { t } = i;
  const { toast } = useToast();
  const highlight = new URLSearchParams(useSearch()).get('entry');
  const [action, setAction] = useState('all');
  const [personF, setPersonF] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const rows = useMemo(() => [...ws.data.audit].reverse().sort((a, b) => b.at.localeCompare(a.at))
    .filter((e) => (action === 'all' || e.action === action) && (personF === 'all' || e.personId === personF)
      && (!from || e.at.slice(0, 10) >= from) && (!to || e.at.slice(0, 10) <= to)), [ws.data.audit, action, personF, from, to]);
  const filtered = action !== 'all' || personF !== 'all' || !!from || !!to;
  const clear = () => { setAction('all'); setPersonF('all'); setFrom(''); setTo(''); };
  const recordText = (e: AuditEntry) => `${t(`record.${e.record.type}` as TKey)}: ${e.record.label}`;
  const changeText = (e: AuditEntry) => e.changes.map((c) => `${t(`field.${c.field}` as TKey)}: ${i.value(c, 'before') || '—'} → ${i.value(c, 'after') || '—'}`).join('; ');

  const exportCsv = () => {
    const header = [t('au.time'), t('au.person'), t('au.role'), t('au.action'), t('au.record'), t('au.change'), t('au.detail')];
    const lines = rows.map((e) => [i.dateTime(e.at), fullName(personById(e.personId)), t(`role.${e.role}`), t(`action.${e.action}`), recordText(e), changeText(e), e.detail ?? ''].map(csvCell).join(','));
    downloadFile(`audit-trail-${TODAY}.csv`, '\uFEFF' + [header.map(csvCell).join(','), ...lines].join('\n'), 'text/csv;charset=utf-8');
    ws.logExport('audit', `audit-trail-${TODAY}.csv`, String(rows.length));
    toast({ title: t('toast.auditExported', { n: rows.length }) });
  };

  return (
    <>
      <PageHeader title={t('au.title')} subtitle={t('au.subtitle')}
        actions={<GatedButton check={can(ws.person, 'export_audit')} size="sm" onClick={exportCsv} disabled={rows.length === 0} data-testid="button-export-audit"><Download className="h-3.5 w-3.5" />{t('au.export')}</GatedButton>} />
      <Panel>
        <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
          <FilterBlock label={t('au.action')}>
            <Select value={action} onValueChange={setAction}>
              <SelectTrigger className="h-8 w-[190px] text-xs" data-testid="filter-audit-action"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all" className="text-xs">{t('au.allActions')}</SelectItem>{AUDIT_ACTIONS.map((a) => <SelectItem key={a} value={a} className="text-xs">{t(`action.${a}`)}</SelectItem>)}</SelectContent>
            </Select>
          </FilterBlock>
          <FilterBlock label={t('au.person')}>
            <Select value={personF} onValueChange={setPersonF}>
              <SelectTrigger className="h-8 w-[170px] text-xs" data-testid="filter-audit-person"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all" className="text-xs">{t('au.allPeople')}</SelectItem>{people.map((p) => <SelectItem key={p.id} value={p.id} className="text-xs">{fullName(p)}</SelectItem>)}</SelectContent>
            </Select>
          </FilterBlock>
          <FilterBlock label={t('au.from')}><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[150px] text-xs" data-testid="input-audit-from" /></FilterBlock>
          <FilterBlock label={t('au.to')}><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[150px] text-xs" data-testid="input-audit-to" /></FilterBlock>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-xs text-muted-foreground" data-testid="text-audit-count">{t('au.count', { n: rows.length })}</span>
            {filtered && <Button variant="ghost" size="sm" onClick={clear}>{t('common.clear')}</Button>}
          </div>
        </div>
        {rows.length === 0 ? <EmptyState icon={FileX2} title={t('au.empty')} body={t('au.emptyBody')} action={<Button size="sm" variant="outline" onClick={clear}>{t('common.clear')}</Button>} /> : (
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[1000px] text-[12.5px]">
              <thead className="bg-muted/50 text-left text-[11.5px] text-muted-foreground">
                <tr>{(['au.time', 'au.person', 'au.action', 'au.record', 'au.change', 'au.detail'] as TKey[]).map((k) => <th key={k} className="whitespace-nowrap px-3 py-2.5 font-medium">{t(k)}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id} className={cn('border-t align-top transition-colors hover:bg-muted/40', highlight === e.id && 'bg-[hsl(var(--accent-soft))]/60')} data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap px-3 py-2.5 tnum text-muted-foreground">{i.dateTime(e.at)}</td>
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-2"><PersonAvatar id={e.personId} size="xs" />
                        <span><span className="block whitespace-nowrap font-medium">{fullName(personById(e.personId))}</span><span className="block text-[11px] text-muted-foreground">{t(`role.${e.role}`)}</span></span>
                      </span>
                    </td>
                    <td className="px-3 py-2.5"><span className={cn('whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium', actionTone[e.action] ?? 'bg-[hsl(var(--primary-soft))] text-primary')}>{t(`action.${e.action}`)}</span></td>
                    <td className="px-3 py-2.5"><span className="block text-[11px] text-muted-foreground">{t(`record.${e.record.type}` as TKey)}</span><span className="font-mono text-[12px]">{e.record.label}</span></td>
                    <td className="px-3 py-2.5">
                      {e.changes.length === 0 ? <span className="text-muted-foreground">—</span> : (
                        <ul className="space-y-0.5">
                          {e.changes.map((c, k) => (
                            <li key={k} className="flex flex-wrap items-center gap-1">
                              <span className="text-muted-foreground">{t(`field.${c.field}` as TKey)}</span>
                              <span className="max-w-[180px] truncate rounded bg-muted px-1 tnum">{i.value(c, 'before') || '—'}</span>
                              <ArrowRight className="h-3 w-3 text-muted-foreground" />
                              <span className="max-w-[220px] truncate rounded bg-[hsl(var(--primary-soft))] px-1 font-medium text-primary tnum" title={i.value(c, 'after')}>{i.value(c, 'after') || '—'}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="max-w-[240px] px-3 py-2.5 text-muted-foreground">{e.detail ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
function FilterBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><p className="mb-1 text-[11px] font-medium text-muted-foreground">{label}</p>{children}</div>;
}
