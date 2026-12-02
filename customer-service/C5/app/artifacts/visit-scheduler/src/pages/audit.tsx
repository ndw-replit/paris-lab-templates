import { useMemo, useState } from 'react';
import { Download, FileSearch, Lock, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { brand } from '@/config/brand';
import { useStore } from '@/domain/store';
import { roleGate } from '@/domain/permissions';
import type { ActionKey, AuditEntry, Lang, Workspace } from '@/domain/types';
import { fmtDate, isKey, translate } from '@/i18n';
import type { TKey } from '@/i18n/translations';
import { EmptyState, FilterSelectLabel, GatedButton, Mono, PageHeader, Th } from '@/components/app/common';
import { FilterSelect } from './requests';

const ACTIONS: ActionKey[] = ['create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'role_switch', 'integration_refresh', 'reset', 'run_matching', 'manager_review', 'link_record', 'prepare_reminder', 'export'];

function renderValue(ws: Workspace, lang: Lang, field: string | undefined, v: string | undefined): string {
  if (v === undefined || v === '') return '';
  const tr = (k: string) => (isKey(k) ? translate(lang, k) : v);
  switch (field) {
    case 'status':
      return tr(`status_${v}`);
    case 'coverType':
      return tr(`cover_${v}`);
    case 'coverOption':
      return tr(`cover_option_${v}`);
    case 'technicianId':
    case 'crossAreaTechId':
      return ws.technicians.find((x) => x.id === v)?.name ?? v;
    case 'person': {
      const p = ws.people.find((x) => x.id === v);
      return p ? `${p.firstName} ${p.lastName} (${translate(lang, `role_${p.role}`)})` : v;
    }
    case 'proposedDate':
      return fmtDate(lang, v, true);
    case 'lastSync':
      return v.length >= 16 ? `${fmtDate(lang, v)} ${v.slice(11, 19)}` : v;
    default:
      return v;
  }
}

function fieldLabel(lang: Lang, f?: string) {
  if (!f) return '';
  const k = `field_${f}`;
  return isKey(k) ? translate(lang, k) : f;
}

function noteText(lang: Lang, e: AuditEntry) {
  const parts: string[] = [];
  if (e.noteKey) parts.push(translate(lang, e.noteKey, e.noteParams));
  if (e.note) parts.push(e.note);
  return parts.join(' · ');
}

export default function AuditPage() {
  const { ws, lang, person, recordExport } = useStore();
  const { toast } = useToast();
  const t = (k: TKey, p?: Record<string, string | number>) => translate(lang, k, p);
  const [action, setAction] = useState('all');
  const [who, setWho] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const name = (id: string) => {
    const p = ws.people.find((x) => x.id === id);
    return p ? `${p.firstName} ${p.lastName}` : id;
  };

  const filtered = useMemo(
    () =>
      [...ws.audit]
        .reverse()
        .filter(
          (e) =>
            (action === 'all' || e.actionKey === action) &&
            (who === 'all' || e.personId === who) &&
            (!from || e.timestamp.slice(0, 10) >= from) &&
            (!to || e.timestamp.slice(0, 10) <= to),
        ),
    [ws.audit, action, who, from, to],
  );

  const exportGate = roleGate(person.role, 'export');
  const doExport = () => {
    const head = [t('col_time'), t('col_person'), t('col_role'), t('col_action'), t('col_record'), t('col_field'), t('col_before'), t('col_after'), t('col_note')];
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = filtered.map((e) =>
      [
        e.timestamp.replace('T', ' '),
        name(e.personId),
        t(`role_${e.roleKey}`),
        t(`action_${e.actionKey}`),
        e.recordId,
        fieldLabel(lang, e.field),
        renderValue(ws, lang, e.field, e.before),
        renderValue(ws, lang, e.field, e.after),
        noteText(lang, e),
      ]
        .map(esc)
        .join(','),
    );
    const csv = '\uFEFF' + [head.map(esc).join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${brand.shortName.toLowerCase()}-audit-trail-${lang}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    recordExport(filtered.length);
    toast({ title: t('toast_export'), description: t('toast_export_d', { n: filtered.length }) });
  };

  const anyFilter = action !== 'all' || who !== 'all' || from || to;
  const clear = () => {
    setAction('all');
    setWho('all');
    setFrom('');
    setTo('');
  };

  return (
    <div>
      <PageHeader
        title={t('au_title')}
        sub={t('au_sub')}
        eyebrow={
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground">
            <Lock className="size-3" /> {t('entries', { n: ws.audit.length })}
          </span>
        }
        actions={
          <GatedButton gate={exportGate} size="sm" onClick={doExport} data-testid="button-export-csv">
            <Download /> {t('export_csv')}
          </GatedButton>
        }
      />
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-card-border bg-card px-3 py-2.5 shadow-xs rise">
        <FilterSelect label={t('filter_action')} value={action} onChange={setAction} testId="select-audit-action" options={[{ value: 'all', label: t('all') }, ...ACTIONS.map((a) => ({ value: a, label: t(`action_${a}`) }))]} />
        <FilterSelect label={t('filter_person')} value={who} onChange={setWho} testId="select-audit-person" options={[{ value: 'all', label: t('all') }, ...ws.people.map((p) => ({ value: p.id, label: `${p.firstName} ${p.lastName}` }))]} />
        <label className="flex items-center gap-2">
          <FilterSelectLabel>{t('date_from')}</FilterSelectLabel>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[150px] bg-background text-[13px]" data-testid="input-date-from" />
        </label>
        <label className="flex items-center gap-2">
          <FilterSelectLabel>{t('date_to')}</FilterSelectLabel>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[150px] bg-background text-[13px]" data-testid="input-date-to" />
        </label>
        <div className="ml-auto flex items-center gap-3">
          <span className="num text-xs text-muted-foreground">{t('results', { n: filtered.length, total: ws.audit.length })}</span>
          {anyFilter && (
            <Button size="sm" variant="ghost" className="h-7" onClick={clear} data-testid="button-clear-audit-filters">
              <X /> {t('clear_filters')}
            </Button>
          )}
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-xs">
        <div className="max-h-[calc(100dvh-260px)] overflow-auto">
          <table className="w-full min-w-[990px] text-[12.5px]" data-testid="table-audit">
            <thead className="sticky top-0 z-[1] border-b border-border bg-muted/90 backdrop-blur">
              <tr>
                <Th>{t('col_time')}</Th>
                <Th>{t('col_person')}</Th>
                <Th>{t('col_action')}</Th>
                <Th>{t('col_record')}</Th>
                <Th>{t('col_field')}</Th>
                <Th>{t('col_before')}</Th>
                <Th>{t('col_after')}</Th>
                <Th>{t('col_note')}</Th>
              </tr>
            </thead>
            <tbody className="stagger" key={`${action}${who}${from}${to}`}>
              {filtered.map((e) => (
                <tr key={e.id} className="border-b border-border/60 align-top last:border-0 hover:bg-muted/40" data-testid={`row-audit-${e.id}`}>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <Mono className="text-muted-foreground">{e.timestamp.slice(0, 10)}</Mono> <Mono>{e.timestamp.slice(11, 19)}</Mono>
                  </td>
                  <td className="px-3 py-2">
                    <p className="font-medium whitespace-nowrap">{name(e.personId)}</p>
                    <p className="text-[11px] text-muted-foreground">{t(`role_${e.roleKey}`)}</p>
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={cn(
                        'inline-block rounded border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
                        e.actionKey === 'approve' && 'border-success/25 bg-success-soft text-success',
                        e.actionKey === 'reject' && 'border-destructive/25 bg-danger-soft text-destructive',
                        e.actionKey === 'ai_draft' && 'border-primary/20 bg-primary-soft text-primary',
                        e.actionKey === 'submit' && 'border-primary/20 bg-primary-soft text-primary',
                        e.actionKey === 'reset' && 'border-accent-strong/30 bg-accent-soft text-accent-foreground',
                        !['approve', 'reject', 'ai_draft', 'submit', 'reset'].includes(e.actionKey) && 'border-border bg-muted/60',
                      )}
                    >
                      {t(`action_${e.actionKey}`)}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <Mono className="whitespace-normal">{e.recordId}</Mono>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">{fieldLabel(lang, e.field)}</td>
                  <td className="max-w-[170px] px-3 py-2 text-muted-foreground">
                    <span className="line-clamp-3 break-words">{renderValue(ws, lang, e.field, e.before)}</span>
                  </td>
                  <td className="max-w-[180px] px-3 py-2">
                    <span className="line-clamp-3 break-words">{renderValue(ws, lang, e.field, e.after)}</span>
                  </td>
                  <td className="min-w-[160px] max-w-[240px] px-3 py-2 text-muted-foreground">
                    <span className="line-clamp-3">{noteText(lang, e)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <EmptyState icon={FileSearch} title={t('au_empty_title')} body={t('au_empty_body')} action={<Button size="sm" variant="outline" onClick={clear}>{t('clear_filters')}</Button>} />}
        </div>
      </div>
    </div>
  );
}
