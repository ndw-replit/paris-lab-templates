import { useMemo, useState } from 'react';
import { Download, FilterX, Lock, ScrollText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageHeader } from '@/components/page-header';
import { GuardedButton } from '@/components/guarded-button';
import { EmptyState } from '@/components/empty-state';
import { RecBadge, StatusBadge } from '@/components/badges';
import { PEOPLE } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { downloadCsv } from '@/lib/csv';
import { fmtDateTime } from '@/lib/format';
import { gate, personById } from '@/lib/permissions';
import type { ActionKey, AuditEntry, DecisionStatus, PersonId, Recommendation } from '@/lib/types';
import { useStore } from '@/store/store';

const ACTIONS: ActionKey[] = ['create', 'edit', 'ai_draft', 'submit', 'approve', 'reject', 'revise', 'role_switch', 'evidence_note', 'recommendation_change', 'integration_refresh', 'export', 'reset'];

type T = (k: string, v?: Record<string, string | number>) => string;

export function auditRecord(record: string, t: T) {
  return record.startsWith('@') ? t(`record.${record.slice(1)}`) : record;
}

function valueText(e: AuditEntry, v: string | undefined, t: T) {
  if (v == null) return '';
  switch (e.field) {
    case 'status':
      return t(`status.${v}`);
    case 'recommendation':
      return t(`rec.${v}`);
    case 'person': {
      const p = personById(v as PersonId);
      return p ? `${p.name} (${t(`role.${p.role}`)})` : v;
    }
    case 'integration_status':
      return t(`integration.status.${v}`);
    case 'records':
      return t('audit.records', { n: v });
    default:
      return v;
  }
}

/** Plain-text change description in the current language (used for CSV). */
export function changeText(e: AuditEntry, t: T) {
  const b = valueText(e, e.before, t);
  const a = valueText(e, e.after, t);
  if (b && a) return `${b} → ${a}`;
  return a || b;
}

export function AuditChange({ entry: e }: { entry: AuditEntry }) {
  const { t } = useI18n();
  if (e.field === 'status' && e.after) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
        {e.before && <StatusBadge status={e.before as DecisionStatus} />}
        {e.before && '→'}
        <StatusBadge status={e.after as DecisionStatus} />
      </span>
    );
  }
  if (e.field === 'recommendation' && e.after) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
        {e.before && <RecBadge rec={e.before as Recommendation} />}
        {e.before && '→'}
        <RecBadge rec={e.after as Recommendation} />
      </span>
    );
  }
  const txt = changeText(e, t);
  return txt ? <span className="text-[11.5px] text-muted-foreground">{txt}</span> : null;
}

export default function Audit() {
  const { t, lang } = useI18n();
  const { ws, person, logExport } = useStore();
  const [action, setAction] = useState<string>('all');
  const [who, setWho] = useState<string>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const rows = useMemo(
    () =>
      [...ws.audit]
        .sort((a, b) => b.at.localeCompare(a.at))
        .filter((e) => (action === 'all' || e.action === action) && (who === 'all' || e.personId === who) && (!from || e.at.slice(0, 10) >= from) && (!to || e.at.slice(0, 10) <= to)),
    [ws.audit, action, who, from, to],
  );
  const filtered = action !== 'all' || who !== 'all' || !!from || !!to;
  const clear = () => {
    setAction('all');
    setWho('all');
    setFrom('');
    setTo('');
  };

  const exportCsv = () => {
    const header = [t('audit.col.time'), t('audit.col.person'), t('audit.col.role'), t('audit.col.action'), t('audit.col.record'), t('audit.col.change'), t('audit.col.detail')];
    const data = rows.map((e) => [fmtDateTime(e.at, lang), personById(e.personId)?.name ?? '', t(`role.${e.role}`), t(`action.${e.action}`), auditRecord(e.record, t), changeText(e, t), e.detail ?? '']);
    downloadCsv(`audit-trail-${lang}.csv`, [header, ...data]);
    logExport('@audit', data.length);
  };

  return (
    <div>
      <PageHeader
        eyebrow={t('audit.eyebrow')}
        title={t('audit.title')}
        description={t('audit.description')}
        actions={
          <GuardedButton gate={gate(person, 'export_audit')} size="sm" className="h-8 gap-1.5" onClick={exportCsv} disabled={rows.length === 0} data-testid="button-export-audit">
            <Download className="h-3.5 w-3.5" />
            {t('audit.export')}
          </GuardedButton>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2 rise-in">
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className="h-8 w-[210px] bg-card text-[12px]" data-testid="filter-audit-action">
            <span className="text-muted-foreground">{t('audit.col.action')}:</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">{t('filter.all')}</SelectItem>
            {ACTIONS.map((a) => (
              <SelectItem key={a} value={a} className="text-[12.5px]">{t(`action.${a}`)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={who} onValueChange={setWho}>
          <SelectTrigger className="h-8 w-[200px] bg-card text-[12px]" data-testid="filter-audit-person">
            <span className="text-muted-foreground">{t('audit.col.person')}:</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-[12.5px]">{t('filter.all')}</SelectItem>
            {PEOPLE.map((p) => (
              <SelectItem key={p.id} value={p.id} className="text-[12.5px]">{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <span>{t('audit.from')}</span>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-[140px] bg-card text-[12px]" data-testid="input-audit-from" />
          <span>{t('audit.to')}</span>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-[140px] bg-card text-[12px]" data-testid="input-audit-to" />
        </div>
        {filtered && (
          <Button size="sm" variant="ghost" className="h-8 gap-1 text-[12px]" onClick={clear} data-testid="button-audit-clear">
            <FilterX className="h-3.5 w-3.5" />
            {t('filter.clearAll')}
          </Button>
        )}
        <span className="ml-auto text-[12px] text-muted-foreground tabular" data-testid="text-audit-count">
          {t('audit.count', { n: rows.length, total: ws.audit.length })}
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-xs">
        <div className="max-h-[calc(100dvh-250px)] overflow-auto">
          <table className="w-full text-[12.5px]">
            <thead className="text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr className="border-b border-border">
                {['time', 'person', 'action', 'record', 'change', 'detail'].map((c) => (
                  <th key={c} className="sticky top-0 z-[1] bg-muted/95 px-3 py-2 text-left font-medium backdrop-blur">{t(`audit.col.${c}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => {
                const p = personById(e.personId);
                return (
                  <tr key={e.id} className="border-b border-border/50 align-top last:border-0 hover:bg-muted/40" data-testid={`row-audit-${e.id}`}>
                    <td className="whitespace-nowrap px-3 py-2 text-[11.5px] text-muted-foreground tabular">{fmtDateTime(e.at, lang)}</td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className="font-medium">{p?.name}</span>
                      <span className="block text-[11px] text-muted-foreground">{t(`role.${e.role}`)}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{t(`action.${e.action}`)}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[11.5px]">{auditRecord(e.record, t)}</td>
                    <td className="px-3 py-2"><AuditChange entry={e} /></td>
                    <td className="max-w-[340px] px-3 py-2 text-[11.5px] text-muted-foreground">
                      <span className="line-clamp-2">{e.detail}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <EmptyState
              icon={ScrollText}
              title={t('audit.emptyTitle')}
              body={t('audit.emptyBody')}
              action={<Button size="sm" variant="outline" onClick={clear}>{t('filter.clearAll')}</Button>}
              className="py-16"
            />
          )}
        </div>
      </div>
      <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground" data-testid="text-append-only">
        <Lock className="h-3 w-3" />
        {t('audit.appendOnly')}
      </p>
    </div>
  );
}
