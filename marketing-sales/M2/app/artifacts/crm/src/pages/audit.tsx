import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, FilterX, Lock, ScrollText, ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useLang } from '@/i18n';
import { brandSlug } from '@/config/brand';
import { useStore, personName } from '@/lib/store';
import { downloadCsv } from '@/lib/csv';
import { TODAY, PEOPLE, SYSTEM_ID, type AuditAction, type AuditEntry } from '@/data/seed';
import { AsOfChip, EmptyState, GateButton, PageHeader, Panel, PersonAvatar, Stamp, fieldLabel, useChangeFormatter } from '@/components/kit';
import type { Dict } from '@/i18n/translations';
import { cn } from '@/lib/utils';

const ACTIONS: AuditAction[] = [
  'create',
  'edit',
  'aiDraft',
  'submit',
  'approve',
  'reject',
  'activityLogged',
  'nextStepEdited',
  'taskScheduled',
  'digestSaved',
  'digestExported',
  'auditExported',
  'roleSwitch',
  'integrationRefresh',
  'integrationSync',
  'reset',
];

const ACTION_TONE: Partial<Record<AuditAction, string>> = {
  approve: 'bg-success-soft text-success',
  reject: 'bg-stale-soft text-stale',
  submit: 'bg-accent-soft text-accent-strong',
  aiDraft: 'bg-accent text-accent-foreground',
  reset: 'bg-stale-soft text-stale',
  integrationSync: 'bg-muted text-muted-foreground',
  integrationRefresh: 'bg-muted text-muted-foreground',
};

export function recordLabel(e: AuditEntry, t: Dict): string {
  if (e.recordType === 'integration' && e.integration) return t.integrations[e.integration].name;
  if (e.recordType === 'workspace') return t.recordTypes.workspace;
  return e.recordLabel;
}

export default function Audit() {
  const store = useStore();
  const { t } = useLang();
  const { toast } = useToast();
  const fmt = useChangeFormatter();
  const [action, setAction] = useState<'all' | AuditAction>('all');
  const [person, setPerson] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const all = store.ws.audit;
  const rows = useMemo(
    () =>
      [...all]
        .filter((e) => action === 'all' || e.action === action)
        .filter((e) => person === 'all' || e.personId === person)
        .filter((e) => !from || e.ts.slice(0, 10) >= from)
        .filter((e) => !to || e.ts.slice(0, 10) <= to)
        .sort((a, b) => (a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0)),
    [all, action, person, from, to],
  );
  const filtered = action !== 'all' || person !== 'all' || from !== '' || to !== '';
  const clear = () => {
    setAction('all');
    setPerson('all');
    setFrom('');
    setTo('');
  };

  const exportCheck = store.can('exportAudit');
  const exportCsv = () => {
    const file = `${brandSlug}-audit-trail-${TODAY}.csv`;
    downloadCsv(
      file,
      [t.audit.timestamp, t.audit.person, t.audit.role, t.audit.action, t.audit.record, t.audit.changes],
      rows.map((e) => [
        e.ts.replace('T', ' '),
        e.personId === SYSTEM_ID ? t.audit.systemName : personName(e.personId),
        t.roles[e.role],
        t.auditActions[e.action],
        `${t.recordTypes[e.recordType]}: ${recordLabel(e, t)}`,
        e.changes.map((c) => `${fieldLabel(t, c.field)}: ${c.before !== undefined ? `${fmt(c, c.before)} -> ` : ''}${fmt(c, c.after)}`).join(' | '),
      ]),
    );
    store.recordExport('auditExported', file, rows.length);
    toast({ title: t.toasts.exported, description: t.toasts.exportedBody(file) });
  };

  return (
    <div>
      <PageHeader
        title={t.audit.title}
        subtitle={t.audit.subtitle}
        actions={
          <>
            <AsOfChip />
            <GateButton check={exportCheck} size="sm" variant="outline" className="h-9 bg-card" onClick={exportCsv} data-testid="button-export-audit">
              <Download className="mr-1.5 h-4 w-4" /> {t.common.exportCsv}
            </GateButton>
          </>
        }
      />

      <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-primary/15 bg-primary-soft px-4 py-2.5 text-sm text-primary" data-testid="notice-append-only">
        <Lock className="h-4 w-4 shrink-0" />
        {t.audit.appendOnly}
      </div>

      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <Select value={action} onValueChange={(v) => setAction(v as 'all' | AuditAction)}>
            <SelectTrigger className="h-8 w-[200px] bg-background text-sm" data-testid="select-audit-action">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.audit.allActions}</SelectItem>
              {ACTIONS.map((a) => (
                <SelectItem key={a} value={a}>
                  {t.auditActions[a]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={person} onValueChange={setPerson}>
            <SelectTrigger className="h-8 w-[180px] bg-background text-sm" data-testid="select-audit-person">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.audit.allPeople}</SelectItem>
              {PEOPLE.filter((p) => p.role).map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
              <SelectItem value={SYSTEM_ID}>{t.audit.systemName}</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {t.audit.from}
            <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="tabular h-8 w-[145px] bg-background text-sm" data-testid="input-audit-from" />
            {t.audit.to}
            <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="tabular h-8 w-[145px] bg-background text-sm" data-testid="input-audit-to" />
          </div>
          {filtered && (
            <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={clear} data-testid="button-clear-audit-filters">
              <FilterX className="mr-1.5 h-3.5 w-3.5" /> {t.common.clearFilters}
            </Button>
          )}
          <span className="tabular ml-auto text-xs text-muted-foreground" data-testid="text-audit-count">
            {t.audit.count(rows.length, all.length)}
          </span>
        </div>

        <div className="overflow-x-auto scroll-thin">
          <table className="w-full min-w-[1100px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                <th className="px-4 py-2.5 font-medium">{t.audit.timestamp}</th>
                <th className="px-4 py-2.5 font-medium">{t.audit.person}</th>
                <th className="px-4 py-2.5 font-medium">{t.audit.action}</th>
                <th className="px-4 py-2.5 font-medium">{t.audit.record}</th>
                <th className="px-4 py-2.5 font-medium">{t.audit.changes}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <motion.tr
                  key={e.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: Math.min(i, 12) * 0.02 }}
                  className="border-b border-border/70 align-top last:border-0 hover:bg-muted/25"
                  data-testid={`row-audit-${e.id}`}
                >
                  <td className="whitespace-nowrap px-4 py-3 text-foreground/80">
                    <Stamp ts={e.ts} />
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      <PersonAvatar name={e.personId === SYSTEM_ID ? t.audit.systemName : personName(e.personId)} size="xs" tone={e.personId === SYSTEM_ID ? 'muted' : 'primary'} />
                      <span>
                        <span className="block whitespace-nowrap font-medium">{e.personId === SYSTEM_ID ? t.audit.systemName : personName(e.personId)}</span>
                        <span className="block text-xs text-muted-foreground">{t.roles[e.role]}</span>
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold', ACTION_TONE[e.action] ?? 'bg-primary-soft text-primary')}>{t.auditActions[e.action]}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block text-xs text-muted-foreground">{t.recordTypes[e.recordType]}</span>
                    <span className="block font-medium">{recordLabel(e, t)}</span>
                  </td>
                  <td className="px-4 py-3">
                    {e.changes.length === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <ul className="space-y-1">
                        {e.changes.map((c, ci) => (
                          <li key={ci} className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                            <span className="font-medium text-muted-foreground">{fieldLabel(t, c.field)}</span>
                            {c.before !== undefined && (
                              <>
                                <span className="max-w-[220px] truncate rounded bg-stale-soft/70 px-1.5 py-0.5 text-foreground/70 line-through decoration-stale/40">{fmt(c, c.before)}</span>
                                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                              </>
                            )}
                            <span className="max-w-[320px] truncate rounded bg-success-soft/70 px-1.5 py-0.5 text-foreground/90" title={fmt(c, c.after)}>
                              {fmt(c, c.after)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <EmptyState
              icon={<ScrollText className="h-5 w-5" />}
              title={t.audit.emptyTitle}
              body={t.audit.emptyBody}
              action={
                <Button size="sm" variant="outline" onClick={clear}>
                  {t.common.clearFilters}
                </Button>
              }
            />
          )}
        </div>
      </Panel>
    </div>
  );
}
