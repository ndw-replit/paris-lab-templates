import { useMemo, useState } from 'react';
import { Download, ScrollText, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { brand } from '@/config/brand';
import { useT } from '@/i18n/translations';
import { useWorkspace } from '@/store/workspace';
import { PEOPLE, TODAY, personName, type AuditAction, type AuditEntry } from '@/data/seed';
import { EmptyState, Initials, PageHeader, PermButton, usePageTitle } from '@/components/common';
import { cn } from '@/lib/utils';

const ACTIONS: AuditAction[] = ['create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'execution', 'role_switch', 'integration_refresh', 'reset', 'upload'];

const actionTone: Partial<Record<AuditAction, string>> = {
  approve: 'text-[hsl(var(--ok))] bg-[hsl(var(--ok-soft))]',
  reject: 'text-[hsl(var(--danger))] bg-[hsl(var(--danger-soft))]',
  submit: 'text-[hsl(var(--info))] bg-[hsl(var(--info-soft))]',
  ai_draft: 'text-accent-foreground bg-accent/30',
  reset: 'text-[hsl(var(--warn))] bg-[hsl(var(--warn-soft))]',
};

const clip = (s: string, n = 70) => (s.length > n ? `${s.slice(0, n).trim()}…` : s);

export default function AuditPage() {
  usePageTitle('nav.audit');
  const ws = useWorkspace();
  const { t, tv, date, dateTime } = useT();
  const { toast } = useToast();
  const [action, setAction] = useState<'all' | AuditAction>('all');
  const [person, setPerson] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const rows = useMemo(
    () =>
      ws.audit
        .filter((a) => action === 'all' || a.action === action)
        .filter((a) => person === 'all' || a.actorId === person)
        .filter((a) => !from || a.ts.slice(0, 10) >= from)
        .filter((a) => !to || a.ts.slice(0, 10) <= to)
        .slice()
        .sort((a, b) => b.ts.localeCompare(a.ts)),
    [ws.audit, action, person, from, to],
  );

  const val = (v: string | null | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? date(v) : tv(v));
  const change = (a: AuditEntry) => (a.field ? `${tv(a.field)}: ${val(a.before) || '—'} → ${val(a.after) || '—'}` : '');

  const exportCsv = () => {
    const header = [t('field.timestamp'), t('field.person'), t('field.role'), t('field.action'), t('field.record'), t('field.change'), t('field.note')];
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = rows.map((a) => [dateTime(a.ts), personName(a.actorId), tv(`role.${a.role}`), t(`action.${a.action}`), a.recordLabel, change(a), a.note ?? ''].map(esc).join(','));
    const csv = '\ufeff' + [header.map(esc).join(','), ...lines].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${brand.shortName.toLowerCase()}-audit-trail-${TODAY}-${ws.lang}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast({ title: t('audit.exported'), description: t('audit.exportedBody', { n: rows.length }) });
  };

  return (
    <div>
      <PageHeader
        eyebrow={t('nav.audit')}
        title={t('audit.heading')}
        sub={t('audit.sub')}
        actions={
          <PermButton action="exportAudit" variant="outline" onClick={exportCsv} data-testid="button-export-csv">
            <Download className="h-4 w-4" />
            {t('audit.export')}
          </PermButton>
        }
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select value={action} onValueChange={(v) => setAction(v as typeof action)}>
          <SelectTrigger className="h-8 w-auto min-w-[200px] gap-1 bg-card text-[12.5px]" data-testid="filter-audit-action"><span className="text-muted-foreground">{t('field.action')}:</span><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('common.all')}</SelectItem>
            {ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`action.${a}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={person} onValueChange={setPerson}>
          <SelectTrigger className="h-8 w-auto min-w-[200px] gap-1 bg-card text-[12.5px]" data-testid="filter-audit-person"><span className="text-muted-foreground">{t('field.person')}:</span><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('common.all')}</SelectItem>
            {PEOPLE.filter((p) => p.role).map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {t('common.from')}
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[150px] bg-card text-[12.5px]" data-testid="input-audit-from" />
          {t('common.to')}
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[150px] bg-card text-[12.5px]" data-testid="input-audit-to" />
        </div>
        <Button variant="ghost" size="sm" onClick={() => { setAction('all'); setPerson('all'); setFrom(''); setTo(''); }} data-testid="button-clear-audit-filters">{t('common.clear')}</Button>
        <span className="ml-auto flex items-center gap-1.5 text-[12px] text-muted-foreground num"><Lock className="h-3 w-3" />{t('audit.entries', { n: rows.length })}</span>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full min-w-[1000px] text-[12.5px]" data-testid="table-audit">
          <thead className="border-b bg-muted/40 text-[11px] font-semibold text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 text-left">{t('field.timestamp')}</th>
              <th className="px-3 py-2.5 text-left">{t('field.person')}</th>
              <th className="px-3 py-2.5 text-left">{t('field.role')}</th>
              <th className="px-3 py-2.5 text-left">{t('field.action')}</th>
              <th className="px-3 py-2.5 text-left">{t('field.record')}</th>
              <th className="px-3 py-2.5 text-left">{t('field.change')}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((a) => (
              <tr key={a.id} className="row-hover align-top" data-testid={`row-audit-${a.id}`}>
                <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11.5px] text-muted-foreground">{dateTime(a.ts)}</td>
                <td className="px-3 py-2.5"><span className="inline-flex items-center gap-1.5 whitespace-nowrap"><Initials id={a.actorId} />{personName(a.actorId)}</span></td>
                <td className="px-3 py-2.5 text-muted-foreground">{tv(`role.${a.role}`)}</td>
                <td className="px-3 py-2.5"><span className={cn('whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold', actionTone[a.action] ?? 'bg-muted text-foreground/80')}>{t(`action.${a.action}`)}</span></td>
                <td className="max-w-[240px] px-3 py-2.5">{a.recordLabel}</td>
                <td className="max-w-[420px] px-3 py-2.5">
                  {a.field && (
                    <div title={change(a)}>
                      <span className="text-muted-foreground">{tv(a.field)}: </span>
                      <span className="text-muted-foreground line-through decoration-muted-foreground/40">{clip(val(a.before) || '—')}</span>
                      <span className="mx-1 text-muted-foreground">→</span>
                      <span className="font-medium">{clip(val(a.after) || '—')}</span>
                    </div>
                  )}
                  {a.note && <div className="mt-0.5 text-[11.5px] italic text-muted-foreground">{clip(a.note, 140)}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyState icon={ScrollText} title={t('audit.empty')} />}
      </div>
    </div>
  );
}
