import { useMemo, useState } from 'react';
import { Download, FileSearch, Lock } from 'lucide-react';
import { useApp, personName } from '@/store/store';
import { BRAND } from '@/config/brand';
import { AUDIT_ACTIONS } from '@/data/types';
import { EmptyState, GuardedButton, downloadCsv, PageHeader, Panel, PersonChip } from '@/components/common';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { fmtDateTime } from '@/lib/format';
import { changeText } from '@/lib/audit-format';
import { TODAY } from '@/data/seed';
import { useToast } from '@/hooks/use-toast';

export default function AuditPage() {
  const { state, t, lang, gate, people } = useApp();
  const { toast } = useToast();
  const [action, setAction] = useState('all');
  const [personF, setPersonF] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const g = gate('exportAudit');

  const rows = useMemo(
    () =>
      [...state.audit]
        .reverse()
        .filter((e) => (action === 'all' || e.action === action) && (personF === 'all' || e.personId === personF) && (!from || e.at.slice(0, 10) >= from) && (!to || e.at.slice(0, 10) <= to)),
    [state.audit, action, personF, from, to],
  );
  const filtered = action !== 'all' || personF !== 'all' || from || to;

  const exportCsv = () => {
    downloadCsv(
      `${BRAND.storageKeyPrefix}-audit-${TODAY}.csv`,
      t.audit.csvHeader,
      rows.map((e) => [e.at.replace('T', ' '), personName(e.personId), t.roles[e.role], t.auditAction[e.action], e.recordId, e.recordLabel, e.changes.map((c) => changeText(t, lang, c)).join(' | ')]),
    );
    toast({ title: t.toast.exported(rows.length) });
  };

  return (
    <div>
      <PageHeader
        title={t.audit.title}
        subtitle={t.audit.subtitle}
        actions={
          <GuardedButton gate={g} size="sm" onClick={exportCsv} data-testid="button-export-csv">
            <Download /> {t.audit.export}
          </GuardedButton>
        }
      />
      <Panel
        bodyClassName="p-0"
        title={
          <span className="flex items-center gap-2">
            {t.audit.count(rows.length, state.audit.length)}
            <span className="tone tone-neutral">
              <Lock className="h-3 w-3" /> {t.audit.immutable}
            </span>
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={action} onValueChange={setAction}>
              <SelectTrigger className="h-8 w-[170px] bg-card text-[12px]" data-testid="filter-action">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.audit.allActions}</SelectItem>
                {AUDIT_ACTIONS.map((a) => (
                  <SelectItem key={a} value={a}>
                    {t.auditAction[a]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={personF} onValueChange={setPersonF}>
              <SelectTrigger className="h-8 w-[160px] bg-card text-[12px]" data-testid="filter-person">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.audit.allPeople}</SelectItem>
                {people.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.firstName} {p.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <label className="flex items-center gap-1 text-[11.5px] text-muted-foreground">
              {t.audit.from}
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[136px] bg-card text-[12px]" data-testid="filter-from" />
            </label>
            <label className="flex items-center gap-1 text-[11.5px] text-muted-foreground">
              {t.audit.to}
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[136px] bg-card text-[12px]" data-testid="filter-to" />
            </label>
          </div>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            icon={FileSearch}
            title={t.audit.emptyTitle}
            body={t.audit.emptyBody}
            action={
              filtered ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setAction('all');
                    setPersonF('all');
                    setFrom('');
                    setTo('');
                  }}
                  data-testid="button-clear-audit-filters"
                >
                  {t.common.clearFilters}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead className="border-b bg-muted/50 text-left text-[11.5px] text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">{t.audit.colTime}</th>
                  <th className="px-3 py-2 font-medium">{t.audit.colPerson}</th>
                  <th className="px-3 py-2 font-medium">{t.audit.colRole}</th>
                  <th className="px-3 py-2 font-medium">{t.audit.colAction}</th>
                  <th className="px-3 py-2 font-medium">{t.audit.colRecord}</th>
                  <th className="px-4 py-2 font-medium">{t.audit.colChanges}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((e) => (
                  <tr key={e.id} className="align-top" data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap px-4 py-2 text-muted-foreground num">
                      {fmtDateTime(e.at, lang)}
                      <div className="font-mono text-[10.5px] opacity-70">{e.id}</div>
                    </td>
                    <td className="px-3 py-2">
                      <PersonChip id={e.personId} />
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{t.roles[e.role]}</td>
                    <td className="px-3 py-2">
                      <span className={`tone ${e.action === 'approve' ? 'tone-success' : e.action === 'reject' ? 'tone-danger' : e.action === 'reset' ? 'tone-warn' : e.action === 'ai_draft' ? 'tone-accent' : e.action === 'go_live' ? 'tone-success' : 'tone-info'}`}>
                        {t.auditAction[e.action]}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="font-mono text-[11.5px] text-muted-foreground">{e.recordId}</span>
                      <div>{e.recordLabel}</div>
                    </td>
                    <td className="px-4 py-2">
                      {e.changes.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <ul className="space-y-0.5">
                          {e.changes.map((c, i) => (
                            <li key={i} className="max-w-[420px] break-words">
                              {changeText(t, lang, c)}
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
