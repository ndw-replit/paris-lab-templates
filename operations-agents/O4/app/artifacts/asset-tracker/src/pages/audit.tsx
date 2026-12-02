import { useMemo, useState } from 'react';
import { Download, FilterX, Lock, ScrollText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState, Gated, PageHeader, useNotify } from '@/components/common';
import { brand } from '@/config/brand';
import { PEOPLE, TODAY } from '@/data/seed';
import { makeI18n, useI18n } from '@/i18n';
import { PERSON_BY_ID, recordAuditExport, useAppState, useCurrentUser } from '@/lib/store';
import type { AuditAction, AuditEntry } from '@/lib/types';
import { cn } from '@/lib/utils';

const ACTIONS: AuditAction[] = ['create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'check_out', 'check_in', 'print_labels', 'integration_refresh', 'export', 'role_switch', 'reset'];

export default function AuditPage() {
  const i18n = useI18n();
  const { data } = useAppState();
  const { can, role } = useCurrentUser();
  const notify = useNotify();
  const [action, setAction] = useState('all');
  const [personId, setPersonId] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const rows = useMemo(
    () =>
      data.audit
        .filter((e) => (action === 'all' || e.action === action) && (personId === 'all' || e.personId === personId) && (!from || e.timestamp.slice(0, 10) >= from) && (!to || e.timestamp.slice(0, 10) <= to))
        .slice()
        .sort((a, b) => b.seq - a.seq),
    [data.audit, action, personId, from, to],
  );
  const filtered = action !== 'all' || personId !== 'all' || from || to;
  const exportReason = !can('audit.export') ? i18n.denyPermission('audit.export', role) : rows.length === 0 ? i18n.t('audit.nothingToExport') : null;

  const exportCsv = () => {
    const tr = makeI18n(i18n.lang);
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = ['audit.col.seq', 'audit.col.timestamp', 'audit.col.person', 'audit.col.role', 'audit.col.action', 'audit.col.recordType', 'audit.col.record', 'audit.col.changes', 'audit.col.note'] as const;
    const lines = [header.map((h) => esc(tr.t(h))).join(',')];
    rows.forEach((e: AuditEntry) => {
      const changes = e.changes.map((c) => `${tr.tk(`audit.field.${c.field}`)}: ${tr.auditValue(c, 'before')} → ${tr.auditValue(c, 'after')}`).join('; ');
      lines.push(
        [String(e.seq), e.timestamp.replace('T', ' '), PERSON_BY_ID[e.personId].name, tr.roleName(e.role), tr.tk(`action.${e.action}`), tr.tk(`audit.recordType.${e.recordType}`), tr.auditRecord(e, data.integrations), changes, e.noteKey ? tr.tk(`audit.note.${e.noteKey}`) : '']
          .map(esc)
          .join(','),
      );
    });
    const res = recordAuditExport(rows.length);
    if (!res.ok) { notify.err(res.error); return; }
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${brand.shortName}-${i18n.t('audit.fileName')}-${TODAY}-${i18n.lang}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify.ok(i18n.t('audit.toastExported', { n: rows.length }));
  };

  return (
    <div className="rise-in">
      <PageHeader
        eyebrow={i18n.t('audit.eyebrow')}
        title={i18n.t('audit.title')}
        subtitle={i18n.t('audit.subtitle')}
        actions={
          <Gated reason={exportReason}>
            <Button size="sm" disabled={!!exportReason} onClick={exportCsv} data-testid="button-export-csv"><Download className="mr-1.5 h-3.5 w-3.5" />{i18n.t('audit.export', { n: rows.length })}</Button>
          </Gated>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-card-border bg-card px-3 py-2.5 shadow-xs">
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className={cn('h-8 w-[190px] text-[12.5px]', action !== 'all' && 'border-primary/50 bg-secondary/60 text-primary')} data-testid="filter-action"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{i18n.t('audit.allActions')}</SelectItem>
            {ACTIONS.map((a) => <SelectItem key={a} value={a}>{i18n.tk(`action.${a}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={personId} onValueChange={setPersonId}>
          <SelectTrigger className={cn('h-8 w-[190px] text-[12.5px]', personId !== 'all' && 'border-primary/50 bg-secondary/60 text-primary')} data-testid="filter-person"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{i18n.t('audit.allPeople')}</SelectItem>
            {PEOPLE.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {i18n.t('audit.from')}
          <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[150px] text-[12.5px]" data-testid="input-from" />
          {i18n.t('audit.to')}
          <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="h-8 w-[150px] text-[12.5px]" data-testid="input-to" />
        </div>
        {filtered && (
          <Button variant="ghost" size="sm" className="h-8 text-[12px]" onClick={() => { setAction('all'); setPersonId('all'); setFrom(''); setTo(''); }} data-testid="button-clear-audit-filters">
            <FilterX className="mr-1 h-3.5 w-3.5" />{i18n.t('common.clearFilters')}
          </Button>
        )}
        <span className="ml-auto flex items-center gap-1.5 text-[11.5px] text-muted-foreground" data-testid="text-append-only"><Lock className="h-3 w-3" />{i18n.t('audit.appendOnly')}</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-xs">
        <div className="max-h-[calc(100dvh-250px)] overflow-auto">
          <table className="w-full min-w-[1000px] text-[12.5px]">
            <thead className="sticky top-0 z-10 bg-muted/95 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground backdrop-blur">
              <tr>
                <th className="px-3 py-2 font-medium">{i18n.t('audit.col.timestamp')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('audit.col.person')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('audit.col.role')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('audit.col.action')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('audit.col.record')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('audit.col.changes')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((e) => (
                <tr key={e.id} className="align-top transition-colors hover:bg-muted/40" data-testid={`row-audit-${e.id}`}>
                  <td className="num whitespace-nowrap px-3 py-2 text-muted-foreground">
                    <div>{i18n.formatDateTime(e.timestamp)}</div>
                    <div className="font-mono text-[10.5px]">{e.id}</div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-medium">{PERSON_BY_ID[e.personId].name}</td>
                  <td className="px-3 py-2 text-muted-foreground">{i18n.roleName(e.role)}</td>
                  <td className="whitespace-nowrap px-3 py-2"><span className="rounded bg-secondary px-1.5 py-0.5 text-[11.5px] font-semibold text-primary">{i18n.tk(`action.${e.action}`)}</span></td>
                  <td className="px-3 py-2">
                    <div className="text-[11px] text-muted-foreground">{i18n.tk(`audit.recordType.${e.recordType}`)}</div>
                    <div className="font-mono text-[12px]">{i18n.auditRecord(e, data.integrations)}</div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="space-y-0.5">
                      {e.changes.map((c, i) => (
                        <div key={i} className="text-[12px]">
                          <span className="text-muted-foreground">{i18n.tk(`audit.field.${c.field}`)}:</span>{' '}
                          <span className="text-muted-foreground line-through decoration-muted-foreground/40">{i18n.auditValue(c, 'before')}</span>
                          <span className="mx-1 text-muted-foreground">→</span>
                          <span className="font-medium">{i18n.auditValue(c, 'after')}</span>
                        </div>
                      ))}
                      {e.noteKey && <div className="text-[11.5px] italic text-accent-ink">{i18n.tk(`audit.note.${e.noteKey}`)}</div>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <EmptyState icon={ScrollText} title={i18n.t('audit.emptyTitle')} body={i18n.t('audit.emptyBody')} />}
        </div>
      </div>
    </div>
  );
}
