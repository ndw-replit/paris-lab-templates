import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Download, FilterX, Lock, ScrollText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState, GButton, PageHeader, PersonAvatar, fieldLabel, useAuditValue } from '@/components/kit';
import { useT } from '@/i18n/use-t';
import { useWorkspace } from '@/lib/store';
import type { AuditAction, AuditEntry, PersonId, ThemeId } from '@/lib/types';
import { byNewest } from '@/lib/clock';

const ACTIONS: AuditAction[] = ['create', 'edit', 'aiDraft', 'submit', 'approve', 'reject', 'roleSwitch', 'integrationRefresh', 'reset', 'export'];
const localDay = (iso: string) => format(parseISO(iso), 'yyyy-MM-dd');

export default function AuditPage() {
  const { data, actions } = useWorkspace();
  const { t, f, date } = useT();
  const renderValue = useAuditValue();
  const [action, setAction] = useState<'all' | AuditAction>('all');
  const [personF, setPersonF] = useState<'all' | PersonId>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const rows = useMemo(
    () =>
      [...data.audit]
        .filter(
          (a) =>
            (action === 'all' || a.action === action) &&
            (personF === 'all' || a.personId === personF) &&
            (!from || localDay(a.at) >= from) &&
            (!to || localDay(a.at) <= to),
        )
        .sort((a, b) => byNewest(a.at, b.at) || b.id.localeCompare(a.id)),
    [data.audit, action, personF, from, to],
  );
  const active = action !== 'all' || personF !== 'all' || !!from || !!to;
  const clear = () => {
    setAction('all');
    setPersonF('all');
    setFrom('');
    setTo('');
  };

  const label = (a: AuditEntry) => (a.recordType === 'theme' ? (t.themes[a.recordId as ThemeId] ?? a.recordLabel) : a.recordLabel);

  const exportCsv = () => {
    const snapshot = rows;
    if (!actions.recordExport(snapshot.length)) return;
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = [t.audit.colTime, 'ID', t.audit.colPerson, t.audit.colRole, t.audit.colAction, t.audit.colRecord, t.audit.colChanges, t.audit.colNote];
    const lines = snapshot.map((a) => {
      const p = data.people.find((x) => x.id === a.personId);
      const changes = a.changes.map((c) => `${fieldLabel(t, c.field)}: ${renderValue(c, c.before)} → ${renderValue(c, c.after)}`).join('; ');
      return [date(a.at, 'dateTime'), a.id, p?.name ?? a.personId, t.roles[a.role], t.actions[a.action], `${t.recordTypes[a.recordType]} ${a.recordId} · ${label(a)}`, changes, a.note ?? ''].map(esc).join(',');
    });
    const blob = new Blob(['\ufeff' + [header.map(esc).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${t.audit.fileName}-${format(new Date(), 'yyyyMMdd-HHmm')}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title={t.audit.title}
        subtitle={t.audit.subtitle}
        actions={
          <GButton perm="audit.export" onClick={exportCsv} data-testid="button-export-csv">
            <Download />
            {t.audit.export}
          </GButton>
        }
      />
      <div className="mb-3 flex items-center gap-2 rounded-md border border-primary/15 bg-primary/[0.04] px-3 py-2 text-[12.5px] text-primary rise" data-testid="text-append-only">
        <Lock className="size-3.5" />
        {t.audit.appendOnly}
      </div>
      <div className="panel rise">
        <div className="flex flex-wrap items-center gap-2 border-b border-border/70 px-3 py-2.5">
          <Select value={action} onValueChange={(v) => setAction(v as typeof action)}>
            <SelectTrigger className="h-8 w-[200px] text-xs" data-testid="filter-action"><span className="text-muted-foreground">{t.audit.action}:</span><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.all}</SelectItem>
              {ACTIONS.map((a) => <SelectItem key={a} value={a}>{t.actions[a]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={personF} onValueChange={(v) => setPersonF(v as typeof personF)}>
            <SelectTrigger className="h-8 w-[190px] text-xs" data-testid="filter-person"><span className="text-muted-foreground">{t.audit.person}:</span><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.all}</SelectItem>
              {data.people.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {t.audit.from}
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[140px] text-xs" data-testid="input-date-from" />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {t.audit.to}
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[140px] text-xs" data-testid="input-date-to" />
          </label>
          {active && (
            <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={clear} data-testid="button-clear-audit-filters"><FilterX />{t.common.clearFilters}</Button>
          )}
          <span className="ml-auto text-[11.5px] text-muted-foreground tnum">{f(t.audit.entries, { count: rows.length })}</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={ScrollText} title={t.audit.empty} hint={t.audit.emptyHint} action={<Button size="sm" variant="outline" onClick={clear}>{t.common.clearFilters}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]" data-testid="table-audit">
              <thead>
                <tr className="border-b border-border/70 bg-muted/30 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="whitespace-nowrap px-4 py-2">{t.audit.colTime}</th>
                  <th className="px-2 py-2">{t.audit.colPerson}</th>
                  <th className="px-2 py-2">{t.audit.colAction}</th>
                  <th className="px-2 py-2">{t.audit.colRecord}</th>
                  <th className="px-2 py-2">{t.audit.colChanges}</th>
                  <th className="px-4 py-2">{t.audit.colNote}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const p = data.people.find((x) => x.id === a.personId);
                  return (
                    <tr key={a.id} className="row-hover border-b border-border/50 align-top last:border-0" data-testid={`row-audit-${a.id}`}>
                      <td className="whitespace-nowrap px-4 py-2 tnum">
                        <div>{date(a.at, 'dateTime')}</div>
                        <div className="font-mono text-[10.5px] text-muted-foreground">{a.id}</div>
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          <PersonAvatar person={p} size="xs" />
                          <div>
                            <div className="whitespace-nowrap font-medium">{p?.name}</div>
                            <div className="whitespace-nowrap text-[11px] text-muted-foreground">{t.roles[a.role]}</div>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 font-medium">{t.actions[a.action]}</td>
                      <td className="px-2 py-2">
                        <div className="text-[11px] text-muted-foreground">{t.recordTypes[a.recordType]} · <span className="font-mono">{a.recordId}</span></div>
                        <div className="max-w-[220px] truncate">{label(a)}</div>
                      </td>
                      <td className="px-2 py-2">
                        {a.changes.length === 0 ? (
                          <span className="text-muted-foreground">{t.audit.noChanges}</span>
                        ) : (
                          <ul className="space-y-0.5">
                            {a.changes.map((c, i) => (
                              <li key={i} className="max-w-[420px]">
                                <span className="text-muted-foreground">{fieldLabel(t, c.field)}: </span>
                                <span className="text-[hsl(6_45%_42%)] line-through decoration-[hsl(6_45%_42%)]/40">{renderValue(c, c.before)}</span>
                                <span className="mx-1 text-muted-foreground">→</span>
                                <span className="font-medium text-[hsl(158_45%_26%)]">{renderValue(c, c.after)}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                      <td className="max-w-[260px] px-4 py-2 text-[11.5px] italic text-foreground/75">{a.note ?? ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
