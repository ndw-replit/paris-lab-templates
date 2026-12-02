import { useMemo, useState } from 'react';
import { Download, Lock, SearchX } from 'lucide-react';
import { EmptyState, Gate, PageHeader, Pill, report } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { brand } from '@/config/brand';
import { PEOPLE } from '@/data/seed';
import { canExportAudit, personById } from '@/domain/permissions';
import { formatDateTime, formatEur, formatEurK, formatInteger, formatPercent } from '@/domain/format';
import { translate, useT } from '@/i18n';
import { logAuditExport, useCurrentUser, useWorkspace } from '@/state/workspace';
import type { AuditAction, AuditChange, AuditEntry, AuditValue, Lang } from '@/domain/types';

const ACTIONS: AuditAction[] = ['create', 'edit', 'aiDraft', 'submit', 'approve', 'reject', 'roleSwitch', 'integrationRefresh', 'reset', 'export'];

export function auditValue(v: AuditValue, lang: Lang): string {
  const t = (k: string, p?: Record<string, string | number>) => translate(lang, k, p);
  switch (v.kind) {
    case 'status': return t(`status.${v.value}`);
    case 'role': return t(`role.${v.value}`);
    case 'eurK': return formatEurK(v.value, lang, Number.isInteger(v.value) ? 0 : 1);
    case 'eur': return formatEur(v.value, lang);
    case 'percent': return formatPercent(v.value, lang);
    case 'week': return t('common.weekN', { week: v.value });
    case 'datetime': return formatDateTime(v.value, lang);
    case 'count': return formatInteger(v.value, lang);
    case 'integrationStatus': return t(`integration.status.${v.value}`);
    case 'text': return v.value;
    case 'textKey': return t(v.value);
    case 'none': return '—';
  }
}

function changeLabel(c: AuditChange, lang: Lang): string {
  const field = translate(lang, `auditField.${c.field}`);
  if (c.field === 'movementWeek' || c.field === 'movementAmount') {
    const subj = c.subject ?? (c.subjectCategory ? translate(lang, `category.${c.subjectCategory}`) : '');
    return `${field} · ${subj}${c.subjectWeek ? ` (${translate(lang, 'common.wk', { week: c.subjectWeek })})` : ''}`;
  }
  return c.subject && !c.field.startsWith('rhoneMetro') ? `${field} · ${c.subject}` : field;
}

const recordText = (a: AuditEntry, lang: Lang) => `${translate(lang, `auditRecord.${a.recordType}`)}: ${a.recordLabelKey ? translate(lang, a.recordLabelKey) : a.recordLabel}`;

export default function Audit() {
  const { t, lang } = useT();
  const ws = useWorkspace();
  const user = useCurrentUser();
  const [action, setAction] = useState('all');
  const [person, setPerson] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const exportCheck = canExportAudit(user);

  const rows = useMemo(() => {
    return [...ws.audit]
      .reverse()
      .filter((a) => (action === 'all' || a.action === action) && (person === 'all' || a.userId === person) && (!from || a.timestamp.slice(0, 10) >= from) && (!to || a.timestamp.slice(0, 10) <= to));
  }, [ws.audit, action, person, from, to]);

  const exportCsv = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const header = [t('audit.timestamp'), t('audit.person'), t('audit.role'), t('audit.action'), t('audit.record'), t('audit.changes'), t('audit.note')];
    const lines = rows.map((a) => [
      formatDateTime(a.timestamp, lang),
      personById(a.userId).name,
      t(`role.${a.role}`),
      t(`auditAction.${a.action}`),
      recordText(a, lang),
      a.changes.map((c) => `${changeLabel(c, lang)}: ${auditValue(c.before, lang)} -> ${auditValue(c.after, lang)}`).join('; '),
      a.noteKey ? t(a.noteKey) : a.note ?? '',
    ].map(esc).join(','));
    const blob = new Blob(['\uFEFF' + [header.map(esc).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${brand.shortName.toLowerCase()}-audit-trail-${lang}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    report(logAuditExport(rows.length), 'audit.exportedOk', { count: rows.length });
  };

  const clear = () => { setAction('all'); setPerson('all'); setFrom(''); setTo(''); };

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader title={t('audit.title')} subtitle={t('audit.subtitle')}>
        <Pill tone="navy"><Lock className="h-3 w-3" />{t('audit.locked')}</Pill>
        <Gate check={exportCheck}>
          <Button size="sm" disabled={!exportCheck.allowed || rows.length === 0} onClick={exportCsv} data-testid="button-export-audit"><Download className="h-3.5 w-3.5" />{t('audit.export')}</Button>
        </Gate>
      </PageHeader>

      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-card-border bg-card px-3 py-2">
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="h-8 w-[200px] text-[12.5px]" data-testid="select-audit-action"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">{t('audit.allActions')}</SelectItem>
            {ACTIONS.map((a) => <SelectItem key={a} value={a} className="text-[12.5px]">{t(`auditAction.${a}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={person} onValueChange={setPerson}>
          <SelectTrigger className="h-8 w-[190px] text-[12.5px]" data-testid="select-audit-person"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">{t('audit.allPeople')}</SelectItem>
            {PEOPLE.map((p) => <SelectItem key={p.id} value={p.id} className="text-[12.5px]">{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">{t('audit.dateFrom')}<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[140px] text-[12.5px]" data-testid="input-audit-from" /></label>
        <label className="flex items-center gap-1.5 text-[12px] text-muted-foreground">{t('audit.dateTo')}<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[140px] text-[12.5px]" data-testid="input-audit-to" /></label>
        <span className="ml-auto text-[11.5px] text-muted-foreground" data-testid="text-audit-count">{t('audit.count', { count: rows.length, total: ws.audit.length })}</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card">
        {rows.length === 0 ? (
          <EmptyState icon={SearchX} title={t('audit.empty')} body={t('audit.emptyBody')} action={<Button size="sm" variant="outline" onClick={clear}>{t('movements.clearFilters')}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed text-[12px]" data-testid="table-audit">
              <colgroup><col className="w-[120px]" /><col className="w-[112px]" /><col className="w-[104px]" /><col className="w-[118px]" /><col className="w-[150px]" /><col /><col className="w-[24%]" /></colgroup>
              <thead className="border-b border-border bg-secondary/60 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-semibold">{t('audit.timestamp')}</th>
                  <th className="px-3 py-2 font-semibold">{t('audit.person')}</th>
                  <th className="px-3 py-2 font-semibold">{t('audit.role')}</th>
                  <th className="px-3 py-2 font-semibold">{t('audit.action')}</th>
                  <th className="px-3 py-2 font-semibold">{t('audit.record')}</th>
                  <th className="px-3 py-2 font-semibold">{t('audit.changes')}</th>
                  <th className="px-3 py-2 font-semibold">{t('audit.note')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a, i) => (
                  <tr key={a.id} className="rise border-b border-border/60 align-top last:border-0 hover:bg-secondary/40" style={{ animationDelay: `${Math.min(i, 20) * 18}ms` }} data-testid={`row-audit-${a.id}`}>
                    <td className="num px-3 py-2 text-muted-foreground">{formatDateTime(a.timestamp, lang)}</td>
                    <td className="px-3 py-2 font-medium text-primary">{personById(a.userId).name}</td>
                    <td className="px-3 py-2 text-muted-foreground">{t(`role.${a.role}`)}</td>
                    <td className="px-3 py-2"><Pill className="whitespace-normal text-left leading-snug" tone={a.action === 'reject' ? 'bad' : a.action === 'approve' ? 'good' : a.action === 'submit' || a.action === 'aiDraft' ? 'warn' : 'navy'}>{t(`auditAction.${a.action}`)}</Pill></td>
                    <td className="px-3 py-2"><div className="text-[10.5px] uppercase tracking-wide text-muted-foreground">{t(`auditRecord.${a.recordType}`)}</div><div className="break-words">{a.recordLabelKey ? t(a.recordLabelKey) : a.recordLabel}</div></td>
                    <td className="px-3 py-2">
                      {a.changes.length === 0 ? <span className="text-muted-foreground">—</span> : (
                        <ul className="space-y-0.5">
                          {a.changes.map((c, j) => (
                            <li key={j} className="break-words leading-snug">
                              <span className="text-muted-foreground">{changeLabel(c, lang)}: </span>
                              <span className="num">{auditValue(c.before, lang)}</span>
                              <span className="mx-1 text-accent">→</span>
                              <span className="num font-medium text-primary">{auditValue(c.after, lang)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="break-words px-3 py-2 text-foreground/80">{a.noteKey ? t(a.noteKey) : a.note ?? <span className="text-muted-foreground">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
