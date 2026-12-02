import { useMemo, useState } from 'react';
import { ArrowRight, Download, FileSearch, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Avatar, EmptyState, Guarded, PageHeader } from '@/components/kit';
import { PEOPLE, type AuditAction, type AuditEntry } from '@/data/seed';
import { fmtDateTime } from '@/i18n/format';
import type { TKey } from '@/i18n/translations';
import { personName } from '@/lib/close';
import { can } from '@/lib/permissions';
import { useStore } from '@/state/store';

const ACTIONS: AuditAction[] = ['task_status', 'task_due', 'task_owner', 'blocker_set', 'blocker_cleared', 'evidence_added', 'comm_created', 'comm_edited', 'ai_draft', 'comm_submitted', 'comm_approved', 'comm_rejected', 'role_switch', 'integration_refresh', 'workspace_reset'];

export default function AuditPage() {
  const { state, t, lang, me } = useStore();
  const [action, setAction] = useState('all');
  const [person, setPerson] = useState('all');
  const [from, setFrom] = useState('2026-11-25');
  const [to, setTo] = useState('2026-11-27');

  const val = (e: AuditEntry, v?: string) => {
    if (v === undefined || v === '') return '';
    switch (e.valueKind) {
      case 'taskStatus': return t(`status.${v}` as TKey);
      case 'commStatus': return t(`comm.${v}` as TKey);
      case 'integrationStatus': return t(`int.${v}` as TKey);
      case 'role': return t(`role.${v}` as TKey);
      case 'day': return t('day.n', { n: v });
      case 'person': return personName(v);
      default: return v;
    }
  };

  const rows = useMemo(
    () =>
      [...state.audit]
        .filter((e) => (action === 'all' || e.action === action) && (person === 'all' || e.personId === person))
        .filter((e) => (!from || e.at.slice(0, 10) >= from) && (!to || e.at.slice(0, 10) <= to))
        .sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id)),
    [state.audit, action, person, from, to],
  );

  const exportCsv = () => {
    const head = [t('col.time'), t('col.person'), t('col.role'), t('col.action'), t('col.record'), t('col.before'), t('col.after'), t('col.note')];
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = [head, ...rows.map((e) => [e.at.replace('T', ' '), personName(e.personId), t(`role.${e.role}` as TKey), t(`act.${e.action}` as TKey), e.recordId, val(e, e.before), val(e, e.after), e.note ?? ''])].map((r) => r.map(esc).join(','));
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `close-audit-trail-nov-2026-${lang}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t('toast.exported', { n: rows.length }));
  };

  return (
    <div>
      <PageHeader
        eyebrow={t('audit.eyebrow')}
        title={t('audit.title')}
        sub={<span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-st-done" />{t('audit.sub')}</span>}
        actions={
          <Guarded check={can(me, 'audit.export')} size="sm" className="h-8 gap-1.5" onClick={exportCsv} data-testid="button-export-csv">
            <Download className="h-3.5 w-3.5" /> {t('audit.export')}
          </Guarded>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-2 rise">
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="h-8 w-[200px] text-[12px]" data-testid="select-audit-action"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('audit.allActions')}</SelectItem>
            {ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`act.${a}` as TKey)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={person} onValueChange={setPerson}>
          <SelectTrigger className="h-8 w-[170px] text-[12px]" data-testid="select-audit-person"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('audit.allPeople')}</SelectItem>
            {PEOPLE.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {t('audit.from')}
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[140px] text-[12px]" data-testid="input-date-from" />
        </label>
        <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {t('audit.to')}
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[140px] text-[12px]" data-testid="input-date-to" />
        </label>
        <span className="ml-auto font-mono text-[11px] text-muted-foreground">{t('audit.count', { n: rows.length })}</span>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card shadow-sm rise">
        {rows.length === 0 ? (
          <EmptyState icon={FileSearch} title={t('audit.emptyTitle')} body={t('audit.emptyBody')} />
        ) : (
          <table className="w-full min-w-[900px] text-[12.5px]">
            <thead className="border-b bg-muted/50 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">{t('col.time')}</th>
                <th className="px-3 py-2 text-left">{t('col.person')}</th>
                <th className="px-3 py-2 text-left">{t('col.action')}</th>
                <th className="px-3 py-2 text-left">{t('col.record')}</th>
                <th className="px-3 py-2 text-left">{t('col.change')}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((e, i) => (
                <tr key={e.id} className="rise align-top hover:bg-muted/30" style={{ animationDelay: `${Math.min(i, 20) * 20}ms` }} data-testid={`row-audit-${e.id}`}>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-muted-foreground">{fmtDateTime(e.at, lang)}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Avatar name={personName(e.personId)} className="h-5 w-5 text-[9px]" />
                      <div className="leading-tight">
                        <p>{personName(e.personId)}</p>
                        <p className="text-[10px] text-muted-foreground">{t(`role.${e.role}` as TKey)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2"><span className="rounded bg-primary/[0.07] px-1.5 py-0.5 text-[11px] font-medium text-primary">{t(`act.${e.action}` as TKey)}</span></td>
                  <td className="px-3 py-2 font-mono text-[11px]">{e.recordId}</td>
                  <td className="px-3 py-2">
                    {(e.before || e.after) && (
                      <span className="flex flex-wrap items-center gap-1.5">
                        {e.before && <span className="rounded border bg-muted/60 px-1.5 text-[11px] text-muted-foreground line-through decoration-muted-foreground/40">{val(e, e.before)}</span>}
                        {e.before && e.after && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
                        {e.after && <span className="rounded border border-primary/20 bg-primary/[0.05] px-1.5 text-[11px] text-primary">{val(e, e.after)}</span>}
                      </span>
                    )}
                    {e.note && <p className="mt-0.5 max-w-[420px] text-[11px] text-muted-foreground">{e.note}</p>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
