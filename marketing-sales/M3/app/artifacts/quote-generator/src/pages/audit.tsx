import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Download, Lock, ScrollText } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState, GuardedButton, PageHeader, PersonChip, formatChangeValue } from '@/components/kit';
import { brand } from '@/config/brand';
import { personById, people } from '@/data/seed';
import type { AuditAction, AuditEntry } from '@/data/types';
import { useI18n } from '@/i18n';
import { roleCheck } from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

const ACTIONS: AuditAction[] = [
  'create',
  'edit',
  'aiDraft',
  'submit',
  'directorAuth',
  'cfoDiscountAuth',
  'approve',
  'reject',
  'duplicate',
  'newVersion',
  'roleSwitch',
  'integrationRefresh',
  'languageChange',
  'exportAudit',
  'reset',
];

const actionTone: Partial<Record<AuditAction, string>> = {
  approve: 'bg-[hsl(var(--success)/0.1)] text-[hsl(var(--success))]',
  reject: 'bg-destructive/10 text-destructive',
  submit: 'bg-[hsl(var(--accent-soft))] text-accent-foreground',
  directorAuth: 'bg-secondary text-primary',
  cfoDiscountAuth: 'bg-primary text-primary-foreground',
  aiDraft: 'bg-[hsl(var(--accent-soft))] text-accent-foreground',
  reset: 'bg-destructive/10 text-destructive',
};

export default function AuditPage() {
  const { t, fmt } = useI18n();
  const ws = useWorkspace();
  const [action, setAction] = useState<AuditAction | 'all'>('all');
  const [person, setPerson] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const rows = useMemo(
    () =>
      [...ws.state.audit]
        .filter(
          (e) =>
            (action === 'all' || e.action === action) &&
            (person === 'all' || e.personId === person) &&
            (!from || e.at.slice(0, 10) >= from) &&
            (!to || e.at.slice(0, 10) <= to),
        )
        .sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id)),
    [ws.state.audit, action, person, from, to],
  );

  const changesText = (e: AuditEntry) =>
    e.changes
      .map((c) => `${t(`field.${c.field}`)}: ${c.before !== undefined ? `${formatChangeValue(c.field, c.before, t, fmt)} → ` : ''}${formatChangeValue(c.field, c.after, t, fmt)}`)
      .join(' | ');

  const exportCsv = () => {
    const header = [t('audit.col.time'), t('audit.col.person'), t('audit.col.role'), t('audit.col.action'), t('audit.col.record'), t('audit.col.changes')];
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = [header, ...rows.map((e) => [e.at.replace('T', ' '), personById(e.personId).name, t(`role.${e.role}`), t(`action.${e.action}`), e.record, changesText(e)])].map((r) => r.map(esc).join(','));
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-trail-${brand.appToday}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    ws.logExport(rows.length);
    toast.success(t('audit.exportToast'), { description: t('audit.exportBody', { n: rows.length }) });
  };

  const anyFilter = action !== 'all' || person !== 'all' || from || to;

  return (
    <div>
      <PageHeader
        title={t('audit.title')}
        subtitle={t('audit.subtitle')}
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-secondary px-2.5 py-1 text-[11px] font-semibold text-primary">
              <Lock className="h-3 w-3" />
              {t('audit.appendOnly')}
            </span>
            <GuardedButton check={roleCheck(ws.me, 'exportAudit')} onClick={exportCsv} disabled={rows.length === 0} data-testid="button-export-audit">
              <Download className="mr-1.5 h-4 w-4" />
              {t('audit.export')}
            </GuardedButton>
          </>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select value={action} onValueChange={(v) => setAction(v as AuditAction | 'all')}>
          <SelectTrigger className="h-9 w-[220px] bg-card text-[12.5px]" data-testid="select-audit-action"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('audit.allActions')}</SelectItem>
            {ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`action.${a}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={person} onValueChange={setPerson}>
          <SelectTrigger className="h-9 w-[180px] bg-card text-[12.5px]" data-testid="select-audit-person"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('audit.allPeople')}</SelectItem>
            {people.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {t('audit.from')}
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-[150px] bg-card text-[12.5px]" data-testid="input-audit-from" />
        </label>
        <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {t('audit.to')}
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-[150px] bg-card text-[12.5px]" data-testid="input-audit-to" />
        </label>
        {anyFilter && (
          <Button variant="ghost" size="sm" className="text-[12px] text-muted-foreground" onClick={() => { setAction('all'); setPerson('all'); setFrom(''); setTo(''); }} data-testid="button-clear-audit">
            {t('quotes.clearFilters')}
          </Button>
        )}
        <span className="tnum ml-auto text-[12px] text-muted-foreground" data-testid="text-audit-count">{t('audit.count', { n: rows.length })}</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-[12.5px]">
            <thead className="border-b bg-secondary/40 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-semibold">{t('audit.col.time')}</th>
                <th className="px-3 py-2 text-left font-semibold">{t('audit.col.person')}</th>
                <th className="px-3 py-2 text-left font-semibold">{t('audit.col.action')}</th>
                <th className="px-3 py-2 text-left font-semibold">{t('audit.col.record')}</th>
                <th className="px-3 py-2 text-left font-semibold">{t('audit.col.changes')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e, i) => (
                <motion.tr key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.015, 0.25) }} className="border-b border-border/60 align-top last:border-0 hover:bg-muted/30" data-testid={`row-audit-${e.id}`}>
                  <td className="tnum whitespace-nowrap px-3 py-2 text-muted-foreground">
                    <div className="font-medium text-foreground">{fmt.date(e.at)}</div>
                    <div className="text-[11px]">{e.at.slice(11, 19)}</div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <PersonChip id={e.personId} />
                    <div className="pl-[26px] text-[11px] text-muted-foreground">{t(`role.${e.role}`)}</div>
                  </td>
                  <td className="px-3 py-2">
                    <span className={cn('inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold', actionTone[e.action] ?? 'bg-muted text-foreground')}>{t(`action.${e.action}`)}</span>
                  </td>
                  <td className="max-w-[260px] px-3 py-2 font-medium text-primary">{e.record}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-col gap-0.5">
                      {e.changes.length === 0 && <span className="text-muted-foreground">—</span>}
                      {e.changes.map((c, k) => (
                        <div key={k} className="text-[11.5px] leading-snug">
                          <span className="text-muted-foreground">{t(`field.${c.field}`)}: </span>
                          {c.before !== undefined && (
                            <>
                              <span className="tnum text-muted-foreground line-through decoration-muted-foreground/30">{formatChangeValue(c.field, c.before, t, fmt)}</span>
                              <span className="mx-1 text-muted-foreground">→</span>
                            </>
                          )}
                          <span className="tnum font-medium">{formatChangeValue(c.field, c.after, t, fmt)}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <EmptyState icon={<ScrollText className="h-5 w-5" />} title={t('audit.emptyTitle')} body={t('audit.emptyBody')} />}
      </div>
    </div>
  );
}
