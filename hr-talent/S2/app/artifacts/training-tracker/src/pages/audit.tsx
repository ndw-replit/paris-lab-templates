import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, FileSearch, LockKeyhole } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { brand } from '@/config/brand';
import { people, type AuditAction } from '@/data/seed';
import { checkPermission } from '@/lib/domain';
import { useT } from '@/i18n/use-t';
import { useWorkspace } from '@/state/workspace';
import { AuditChanges, auditValueText, Avatar, EmptyState, GuardedButton, PageHeader, Pill } from '@/components/kit';

const ACTIONS: AuditAction[] = ['create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'role_switch', 'integration_refresh', 'reset'];
const actionTone: Partial<Record<AuditAction, 'ok' | 'danger' | 'gold' | 'navy'>> = { approve: 'ok', reject: 'danger', submit: 'gold', ai_draft: 'navy', reset: 'danger' };

const csvCell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;

export default function AuditPage() {
  const tr = useT();
  const { t, fmtDateTime } = tr;
  const { state, person } = useWorkspace();
  const { toast } = useToast();
  const [action, setAction] = useState('all');
  const [who, setWho] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const entries = useMemo(
    () =>
      [...state.audit]
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.id.localeCompare(a.id))
        .filter((e) => action === 'all' || e.action === action)
        .filter((e) => who === 'all' || e.personId === who)
        .filter((e) => !from || e.timestamp.slice(0, 10) >= from)
        .filter((e) => !to || e.timestamp.slice(0, 10) <= to),
    [state.audit, action, who, from, to],
  );

  const exportCheck = checkPermission(person, 'export_audit');
  const filtersOn = action !== 'all' || who !== 'all' || from || to;

  const exportCsv = () => {
    const header = ['ID', t('audit.timestamp'), t('audit.person'), t('audit.role'), t('audit.action'), t('audit.record'), t('audit.recordId'), t('field.status'), t('audit.changes')];
    const lines = entries.map((e) => {
      const changes = e.changes.map((c) => `${t(`field.${c.field}`)}: ${auditValueText(c.before, tr, c.field)} -> ${auditValueText(c.after, tr, c.field)}`).join(' | ');
      const status = e.changes.find((c) => c.field === 'status');
      return [e.id, fmtDateTime(e.timestamp), people.find((p) => p.id === e.personId)?.name ?? e.personId, t(`role.${e.role}`), t(`action.${e.action}`), e.recordType === 'integration' ? t(e.recordLabel) : e.recordLabel, e.recordId,
        status ? auditValueText(status.after, tr) : '', changes].map(csvCell).join(',');
    });
    const blob = new Blob(['\ufeff' + [header.map(csvCell).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${brand.storageKey}-audit-${state.language}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: t('audit.exported'), description: t('audit.exportedBody', { n: entries.length }) });
  };

  return (
    <div>
      <PageHeader eyebrow={brand.companyName} title={t('audit.title')} description={t('audit.subtitle')}
        actions={<GuardedButton check={exportCheck} onClick={exportCsv} data-testid="button-export-csv"><Download />{t('audit.export')}</GuardedButton>} />

      <div className="rounded-xl border border-[hsl(var(--primary)/0.15)] bg-[hsl(var(--primary-soft))] px-4 py-3 mb-4 flex items-center gap-2.5 text-[12.5px]" data-testid="notice-immutable">
        <LockKeyhole className="size-4 text-primary shrink-0" />
        <span className="text-primary font-medium">{t('audit.immutable')}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="h-8 w-[200px] bg-card text-[12.5px]" data-testid="filter-action"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('audit.allActions')}</SelectItem>
            {ACTIONS.map((a) => <SelectItem key={a} value={a}>{t(`action.${a}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={who} onValueChange={setWho}>
          <SelectTrigger className="h-8 w-[190px] bg-card text-[12.5px]" data-testid="filter-person"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('audit.allPeople')}</SelectItem>
            {people.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">{t('audit.from')}
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[150px] bg-card tnum" data-testid="filter-from" />
        </label>
        <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">{t('audit.to')}
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[150px] bg-card tnum" data-testid="filter-to" />
        </label>
        {filtersOn && <Button variant="ghost" size="sm" className="h-8" onClick={() => { setAction('all'); setWho('all'); setFrom(''); setTo(''); }}>{t('common.clearFilters')}</Button>}
        <span className="ml-auto text-xs text-muted-foreground tnum">{t('audit.count', { n: entries.length })}</span>
      </div>

      <div className="rounded-xl border border-card-border bg-card overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-[12.5px] min-w-[920px]">
            <thead className="bg-secondary/60 text-[11.5px] text-muted-foreground border-b">
              <tr>
                {(['audit.timestamp', 'audit.person', 'audit.action', 'audit.record', 'audit.changes'] as const).map((k) => <th key={k} className="px-3 py-2.5 text-left font-medium">{t(k)}</th>)}
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => {
                const p = people.find((x) => x.id === e.personId);
                return (
                  <motion.tr key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 20) * 0.015 }} className="border-b last:border-0 align-top hover:bg-secondary/30" data-testid={`row-audit-${e.id}`}>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="tnum">{fmtDateTime(e.timestamp)}</div>
                      <div className="text-[10.5px] font-mono text-muted-foreground">{e.id}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Avatar initials={p?.initials ?? '?'} className="size-6 text-[10px]" />
                        <div><div className="font-medium">{p?.name}</div><div className="text-[11px] text-muted-foreground">{t(`role.${e.role}`)}</div></div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5"><Pill tone={actionTone[e.action] ?? 'neutral'}>{t(`action.${e.action}`)}</Pill></td>
                    <td className="px-3 py-2.5"><div className="font-medium">{e.recordType === 'integration' ? t(e.recordLabel) : e.recordLabel}</div><div className="text-[11px] font-mono text-muted-foreground">{e.recordId}</div></td>
                    <td className="px-3 py-2.5"><AuditChanges changes={e.changes} /></td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {entries.length === 0 && <EmptyState icon={<FileSearch className="size-5" />} title={t('audit.emptyTitle')} body={t('audit.emptyBody')} />}
      </div>
    </div>
  );
}
