import { Fragment, useEffect, useMemo, useState } from 'react';
import { useSearch } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Download, FileSearch, Lock } from 'lucide-react';
import { brand } from '@/config/brand';
import { AUDIT_ACTIONS, PEOPLE, type AuditAction, type AuditEntry } from '@/data/seed';
import { useI18n } from '@/i18n';
import { useStore } from '@/lib/store';
import { can } from '@/lib/permissions';
import { TODAY } from '@/lib/today';
import { PageHeader } from '@/components/page-header';
import { GuardedButton } from '@/components/guarded-button';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const ACTION_TONE: Record<AuditAction, string> = {
  create: 'bg-secondary text-secondary-foreground',
  edit: 'bg-secondary text-secondary-foreground',
  ai_draft: 'bg-[hsl(var(--accent)/0.3)] text-accent-foreground',
  submit: 'bg-[hsl(var(--accent)/0.3)] text-accent-foreground',
  approve: 'bg-[hsl(var(--ok)/0.14)] text-[hsl(var(--ok))]',
  reject: 'bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))]',
  role_switch: 'bg-muted text-muted-foreground',
  integration_refresh: 'bg-muted text-muted-foreground',
  reset: 'bg-[hsl(var(--destructive)/0.1)] text-[hsl(var(--destructive))]',
};

const csvCell = (v: string | undefined) => `"${(v ?? '').replace(/"/g, '""')}"`;

export default function Audit() {
  const { t, f } = useI18n();
  const { state, user } = useStore();
  const { toast } = useToast();
  const search = useSearch();
  const [action, setAction] = useState<'all' | AuditAction>('all');
  const [person, setPerson] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(search).get('person');
    if (p && PEOPLE.some((x) => x.id === p)) setPerson(p);
  }, [search]);

  const people = useMemo(() => {
    const ids = new Set(state.audit.map((a) => a.personId));
    return PEOPLE.filter((p) => ids.has(p.id) || p.roleId);
  }, [state.audit]);

  const entries = useMemo(
    () =>
      [...state.audit]
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
        .filter((a) => action === 'all' || a.action === action)
        .filter((a) => person === 'all' || a.personId === person)
        .filter((a) => !from || a.timestamp.slice(0, 10) >= from)
        .filter((a) => !to || a.timestamp.slice(0, 10) <= to),
    [state.audit, action, person, from, to],
  );

  const exportCsv = () => {
    const header = ['id', 'timestamp', 'person', 'role', 'action', 'record_type', 'record', 'before', 'after', 'detail'];
    const lines = entries.map((e: AuditEntry) =>
      [e.id, e.timestamp, e.personName, e.role, e.action, e.recordType, e.recordLabel, e.before, e.after, e.detail].map(csvCell).join(','),
    );
    const blob = new Blob(['\ufeff' + [header.join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${brand.shortName.toLowerCase()}-audit-trail-${TODAY}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast({ title: t('toast.exportTitle'), description: t('toast.exportDesc', { n: entries.length }) });
  };

  const filtered = action !== 'all' || person !== 'all' || !!from || !!to;
  const clear = () => {
    setAction('all');
    setPerson('all');
    setFrom('');
    setTo('');
  };

  return (
    <div>
      <PageHeader
        eyebrow={t('audit.eyebrow')}
        title={t('nav.audit')}
        description={t('audit.subtitle')}
        actions={
          <GuardedButton check={can(user, 'audit.export')} size="sm" onClick={exportCsv} disabled={entries.length === 0} data-testid="button-export-csv">
            <Download /> {t('audit.export')}
          </GuardedButton>
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-t-lg border border-b-0 bg-card px-3 py-2.5">
        <Select value={action} onValueChange={(v) => setAction(v as 'all' | AuditAction)}>
          <SelectTrigger className="h-8 w-[180px] text-[13px]" data-testid="select-audit-action"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('audit.allActions')}</SelectItem>
            {AUDIT_ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`action.${a}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={person} onValueChange={setPerson}>
          <SelectTrigger className="h-8 w-[180px] text-[13px]" data-testid="select-audit-person"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('audit.allPeople')}</SelectItem>
            {people.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <span>{t('audit.from')}</span>
          <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[140px] text-[12.5px]" data-testid="input-date-from" />
          <span>{t('audit.to')}</span>
          <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="h-8 w-[140px] text-[12.5px]" data-testid="input-date-to" />
        </div>
        {filtered && <Button variant="ghost" size="sm" className="h-8" onClick={clear} data-testid="button-clear-audit">{t('common.clearFilters')}</Button>}
        <span className="ml-auto inline-flex items-center gap-1.5 text-[12px] text-muted-foreground tabular-nums">
          <Lock className="h-3.5 w-3.5" /> {t('audit.count', { n: entries.length, total: state.audit.length })}
        </span>
      </div>

      <div className="overflow-hidden rounded-b-lg border bg-card">
        {entries.length === 0 ? (
          <div className="p-4">
            <EmptyState icon={FileSearch} title={t('audit.emptyTitle')} description={t('audit.emptyDesc')} action={<Button size="sm" variant="outline" onClick={clear}>{t('common.clearFilters')}</Button>} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-[12.5px]" data-testid="table-audit">
              <thead className="border-b bg-muted/40 text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                <tr>
                  <th className="w-6" />
                  <th className="px-3 py-2.5 text-left font-medium">{t('audit.colTime')}</th>
                  <th className="px-3 py-2.5 text-left font-medium">{t('audit.colPerson')}</th>
                  <th className="px-3 py-2.5 text-left font-medium">{t('audit.colAction')}</th>
                  <th className="px-3 py-2.5 text-left font-medium">{t('audit.colRecord')}</th>
                  <th className="px-3 py-2.5 text-left font-medium">{t('audit.colChange')}</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => {
                  const open = expanded === e.id;
                  const long = (e.before?.length ?? 0) > 40 || (e.after?.length ?? 0) > 40 || !!e.detail;
                  return (
                    <Fragment key={e.id}>
                      <tr onClick={() => long && setExpanded(open ? null : e.id)} className={cn('border-b transition-colors', long && 'cursor-pointer hover:bg-muted/40', open && 'bg-muted/40')} data-testid={`row-audit-${e.id}`}>
                        <td className="pl-3">{long && <ChevronDown className={cn('h-3.5 w-3.5 text-muted-foreground transition-transform', open && 'rotate-180')} />}</td>
                        <td className="whitespace-nowrap px-3 py-2 tabular-nums text-muted-foreground">{f.dateTime(e.timestamp)}</td>
                        <td className="whitespace-nowrap px-3 py-2">
                          <div className="font-medium text-foreground">{e.personName}</div>
                          <div className="text-[11px] text-muted-foreground">{e.role}</div>
                        </td>
                        <td className="px-3 py-2"><span className={cn('whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold', ACTION_TONE[e.action])}>{t(`action.${e.action}`)}</span></td>
                        <td className="max-w-[250px] px-3 py-2"><div className="truncate">{e.recordLabel}</div></td>
                        <td className="max-w-[300px] px-3 py-2">
                          {e.before || e.after ? (
                            <div className="flex items-center gap-1.5 text-[12px]">
                              {e.before && <span className="max-w-[120px] truncate text-muted-foreground line-through decoration-muted-foreground/40">{e.before}</span>}
                              {e.before && e.after && <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" />}
                              {e.after && <span className="max-w-[150px] truncate font-medium text-foreground">{e.after}</span>}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                      </tr>
                      <AnimatePresence initial={false}>
                        {open && (
                          <tr className="border-b bg-muted/25">
                            <td />
                            <td colSpan={5} className="px-3 py-0">
                              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-3 py-3 md:grid-cols-2">
                                {e.before && <Block label={t('audit.before')} text={e.before} />}
                                {e.after && <Block label={t('audit.after')} text={e.after} strong />}
                                {e.detail && <Block label={t('audit.detail')} text={e.detail} />}
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
        <Lock className="h-3 w-3" /> {t('audit.appendOnly')}
      </p>
    </div>
  );
}

function Block({ label, text, strong }: { label: string; text: string; strong?: boolean }) {
  return (
    <div className="rounded-md border bg-card px-3 py-2">
      <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</div>
      <div className={cn('whitespace-pre-wrap text-[12.5px] leading-relaxed', strong ? 'text-foreground' : 'text-foreground/75')}>{text}</div>
    </div>
  );
}
