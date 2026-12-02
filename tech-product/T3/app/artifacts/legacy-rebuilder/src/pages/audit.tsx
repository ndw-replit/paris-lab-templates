import { useMemo, useState } from 'react';
import { Download, FileClock, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { brand } from '@/config/brand';
import { useStore } from '@/store/store';
import { useT } from '@/i18n/translations';
import { canExportAudit } from '@/lib/permissions';
import { downloadCsv, toCsv } from '@/lib/costing';
import { AUDIT_ACTIONS, type AuditAction, type AuditEntry } from '@/lib/types';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { EmptyState, GuardedButton, Mono, PageHeader, Th } from '@/components/common';
import { cn } from '@/lib/utils';

const ACTION_TONE: Partial<Record<AuditAction, string>> = {
  approve: 'bg-[hsl(160_40%_92%)] text-[hsl(160_50%_24%)]',
  reject: 'bg-[hsl(9_70%_94%)] text-[hsl(9_60%_36%)]',
  submit: 'bg-[hsl(var(--accent-soft))] text-[hsl(35_70%_28%)]',
  ai_draft: 'bg-[hsl(var(--accent-soft))] text-[hsl(35_70%_28%)]',
  rate_change: 'bg-primary/10 text-primary',
  reset: 'bg-[hsl(9_70%_94%)] text-[hsl(9_60%_36%)]',
};

export function ActionBadge({ action }: { action: AuditAction }) {
  const { action: label } = useT();
  return <span className={cn('inline-flex whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium', ACTION_TONE[action] ?? 'bg-muted text-foreground')}>{label(action)}</span>;
}

export default function Audit() {
  const store = useStore();
  const { state, me } = store;
  const { t, dateTime, role, action: actionLabel, auditValue, auditField } = useT();
  const [action, setAction] = useState<'all' | AuditAction>('all');
  const [person, setPerson] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [open, setOpen] = useState<AuditEntry | null>(null);

  const people = useMemo(() => Array.from(new Set(state.audit.map((a) => a.person))).sort(), [state.audit]);
  const rows = state.audit.filter(
    (a) => (action === 'all' || a.action === action) && (person === 'all' || a.person === person) && (!from || a.at.slice(0, 10) >= from) && (!to || a.at.slice(0, 10) <= to),
  );
  const summary = (a: AuditEntry) => {
    const keys = Array.from(new Set([...Object.keys(a.before ?? {}), ...Object.keys(a.after ?? {})])).filter((k) => k !== 'note' && k !== 'explanation');
    return keys.slice(0, 3).map((k) => {
      const b = a.before?.[k];
      const af = a.after?.[k];
      return `${auditField(k)}: ${b !== undefined && b !== null ? `${auditValue(k, b)} → ` : ''}${af !== undefined ? auditValue(k, af) : '—'}`;
    }).join(' · ');
  };
  const check = canExportAudit(me);
  const exportCsv = () => {
    const csv = toCsv(
      ['id', 'timestamp', 'person', 'role', 'action', 'record', 'before', 'after'],
      rows.map((a) => [a.id, a.at, a.person, role(a.role), actionLabel(a.action), a.record,
        a.before ? Object.entries(a.before).map(([k, v]) => `${auditField(k)}=${auditValue(k, v)}`).join('; ') : '',
        a.after ? Object.entries(a.after).map(([k, v]) => `${auditField(k)}=${auditValue(k, v)}`).join('; ') : '']),
    );
    const name = `${brand.shortName}_audit-trail_${state.today}.csv`;
    downloadCsv(name, csv);
    store.logExport('AUDIT-TRAIL', { file: name, rows: rows.length });
    toast.success(t('toast.exported', { file: name }), { description: t('audit.exportedRows', { n: rows.length }) });
  };

  return (
    <div>
      <PageHeader
        title={t('audit.title')}
        subtitle={t('audit.subtitle')}
        actions={<GuardedButton check={check} onClick={exportCsv} disabled={!rows.length} data-testid="button-export-audit"><Download />{t('audit.export')}</GuardedButton>}
      />
      <div className="rounded-lg border border-card-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
          <Select value={action} onValueChange={(v) => setAction(v as 'all' | AuditAction)}>
            <SelectTrigger className="h-8 w-[200px] bg-background text-xs" data-testid="select-audit-action"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('audit.allActions')}</SelectItem>
              {AUDIT_ACTIONS.map((a) => <SelectItem key={a} value={a}>{actionLabel(a)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={person} onValueChange={setPerson}>
            <SelectTrigger className="h-8 w-[180px] bg-background text-xs" data-testid="select-audit-person"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('audit.allPeople')}</SelectItem>
              {people.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {t('audit.from')}
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[140px] bg-background text-xs" data-testid="input-audit-from" />
            {t('audit.to')}
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[140px] bg-background text-xs" data-testid="input-audit-to" />
          </div>
          {(action !== 'all' || person !== 'all' || from || to) && (
            <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => { setAction('all'); setPerson('all'); setFrom(''); setTo(''); }} data-testid="button-clear-audit-filters">{t('common.clear')}</Button>
          )}
          <span className="ml-auto flex items-center gap-1.5 text-[11px] text-muted-foreground"><Lock className="h-3 w-3" />{t('audit.appendOnly')} · {t('audit.count', { n: rows.length })}</span>
        </div>
        <div className="max-h-[calc(100dvh-240px)] overflow-auto scroll-thin">
          {rows.length === 0 ? (
            <EmptyState icon={<FileClock />} title={t('audit.empty')} body={t('audit.emptyBody')} />
          ) : (
            <table className="w-full text-[13px]">
              <thead><tr><Th>{t('audit.when')}</Th><Th>{t('audit.person')}</Th><Th>{t('audit.role')}</Th><Th>{t('audit.action')}</Th><Th>{t('audit.record')}</Th><Th>{t('audit.change')}</Th></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} onClick={() => setOpen(a)} className="row-hover cursor-pointer border-t border-border/70" data-testid={`row-audit-${a.id}`}>
                    <td className="num whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">{dateTime(a.at)}</td>
                    <td className="whitespace-nowrap px-3 py-2">{a.person}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">{role(a.role)}</td>
                    <td className="px-3 py-2"><ActionBadge action={a.action} /></td>
                    <td className="px-3 py-2"><Mono className="text-primary">{a.record}</Mono></td>
                    <td className="max-w-[380px] px-3 py-2 text-xs text-muted-foreground"><span className="line-clamp-1">{summary(a)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto scroll-thin sm:max-w-[560px]" data-testid="drawer-audit">
          {open && (
            <>
              <SheetHeader className="text-left">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[hsl(35_60%_38%)]"><Mono>{open.id}</Mono></div>
                <SheetTitle className="flex items-center gap-2 text-primary"><ActionBadge action={open.action} /><Mono className="text-base">{open.record}</Mono></SheetTitle>
                <SheetDescription>{open.person} · {role(open.role)} · {dateTime(open.at)}</SheetDescription>
              </SheetHeader>
              <div className="mt-5 overflow-hidden rounded-md border border-border">
                <table className="w-full text-xs">
                  <thead><tr><Th>{t('audit.field')}</Th><Th>{t('audit.before')}</Th><Th>{t('audit.after')}</Th></tr></thead>
                  <tbody>
                    {Array.from(new Set([...Object.keys(open.before ?? {}), ...Object.keys(open.after ?? {})])).map((k) => {
                      const b = open.before?.[k];
                      const af = open.after?.[k];
                      return (
                        <tr key={k} className="border-t border-border/70 align-top">
                          <td className="whitespace-nowrap px-3 py-2 font-medium">{auditField(k)}</td>
                          <td className="whitespace-pre-wrap px-3 py-2 text-muted-foreground">{b === undefined || b === null ? '—' : auditValue(k, b)}</td>
                          <td className="whitespace-pre-wrap px-3 py-2">{af === undefined || af === null ? '—' : auditValue(k, af)}</td>
                        </tr>
                      );
                    })}
                    {!open.before && !open.after && <tr><td colSpan={3} className="px-3 py-4 text-center text-muted-foreground">{t('audit.noValues')}</td></tr>}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted-foreground"><Lock className="h-3 w-3" />{t('audit.immutable')}</p>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
