import { useMemo, useState } from 'react';
import { Download, FileSearch, Lock } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { PEOPLE } from '@/data/seed';
import { downloadBlob, toCsv } from '@/lib/files';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { AuditAction } from '@/store/types';
import { EmptyState, GatedButton, Note, PageHeader, Panel, Ref, useDeny } from '@/components/common';
import { truncate } from '@/components/governance';

const ACTIONS: AuditAction[] = ['create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'role_switch', 'integration_refresh', 'reset', 'download', 'handoff_send', 'scenario_save'];

export default function AuditTrail() {
  const { t, dateTime, value, lang } = useI18n();
  const { state } = useStore();
  const deny = useDeny();
  const { toast } = useToast();
  const [action, setAction] = useState<'all' | AuditAction>('all');
  const [person, setPerson] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const rows = useMemo(
    () =>
      state.audit.filter((e) => {
        const d = e.ts.slice(0, 10);
        return (action === 'all' || e.action === action) && (person === 'all' || e.person === person) && (!from || d >= from) && (!to || d <= to);
      }),
    [state.audit, action, person, from, to],
  );
  const fieldLabel = (f: string) => (t.fields as Record<string, string>)[f] ?? f;

  const exportCsv = () => {
    const header = [t.audit.timestamp, t.audit.person, t.fields.role, t.audit.action, t.common.type, t.common.reference, t.audit.changes];
    const body = rows.map((e) => [
      dateTime(e.ts),
      e.person,
      t.roles[e.role],
      t.actions[e.action],
      t.recordTypes[e.recordType],
      e.recordRef,
      e.changes.map((c) => `${fieldLabel(c.field)}: ${value(c, 'before')} -> ${value(c, 'after')}`).join(' | '),
    ]);
    downloadBlob(toCsv([header, ...body]), `audit-trail-${lang}-${new Date().toISOString().slice(0, 10)}.csv`);
    toast({ title: fmt(t.audit.exported, { count: rows.length }) });
  };

  const filtered = action !== 'all' || person !== 'all' || from || to;

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.audit.title}
        subtitle={t.audit.subtitle}
        actions={
          <GatedButton reason={deny('export_audit')} onClick={exportCsv} data-testid="button-export-audit">
            <Download className="mr-1.5 h-4 w-4" />{t.audit.export}
          </GatedButton>
        }
      />
      <div className="rise rise-1"><Note icon={Lock} tone="info">{t.audit.locked}</Note></div>

      <Panel className="rise rise-2" bodyClassName="p-0">
        <div className="flex flex-wrap items-end gap-3 border-b border-border p-3">
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">{t.audit.action}</Label>
            <Select value={action} onValueChange={(v) => setAction(v as typeof action)}>
              <SelectTrigger className="h-9 w-[200px]" data-testid="select-audit-action"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.audit.allActions}</SelectItem>
                {ACTIONS.map((a) => <SelectItem key={a} value={a}>{t.actions[a]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">{t.audit.person}</Label>
            <Select value={person} onValueChange={setPerson}>
              <SelectTrigger className="h-9 w-[190px]" data-testid="select-audit-person"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.audit.allPeople}</SelectItem>
                {PEOPLE.map((p) => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">{t.common.from}</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-[150px]" data-testid="input-audit-from" />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">{t.common.to}</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-[150px]" data-testid="input-audit-to" />
          </div>
          {filtered && <Button variant="ghost" size="sm" onClick={() => { setAction('all'); setPerson('all'); setFrom(''); setTo(''); }}>{t.common.clearFilters}</Button>}
          <span className="ml-auto self-center text-xs text-muted-foreground">{fmt(t.common.rows, { count: rows.length })}</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={FileSearch} title={t.audit.emptyTitle} body={t.audit.emptyBody} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                  <th className="whitespace-nowrap px-4 py-2.5">{t.audit.timestamp}</th>
                  <th className="px-3 py-2.5">{t.audit.person}</th>
                  <th className="px-3 py-2.5">{t.audit.action}</th>
                  <th className="px-3 py-2.5">{t.audit.record}</th>
                  <th className="px-3 py-2.5">{t.audit.changes}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id} className="border-b border-border/60 align-top transition-colors last:border-0 hover:bg-secondary/30" data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap px-4 py-2.5 tabular text-muted-foreground">{dateTime(e.ts)}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium">{e.person}</div>
                      <div className="text-[11px] text-muted-foreground">{t.roles[e.role]}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex rounded-md bg-secondary px-2 py-0.5 text-[12px] font-medium text-secondary-foreground">{t.actions[e.action]}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-[11px] text-muted-foreground">{t.recordTypes[e.recordType]}</div>
                      <Ref>{e.recordRef}</Ref>
                    </td>
                    <td className="px-3 py-2.5">
                      {e.changes.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <ul className="space-y-0.5 text-xs">
                          {e.changes.map((c, i) => (
                            <li key={i}>
                              <span className="text-muted-foreground">{fieldLabel(c.field)}: </span>
                              {c.before != null && <><span className="text-muted-foreground line-through decoration-muted-foreground/40">{truncate(value(c, 'before'), 60)}</span><span className="mx-1 text-muted-foreground">→</span></>}
                              <span>{truncate(value(c, 'after'), 60)}</span>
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
