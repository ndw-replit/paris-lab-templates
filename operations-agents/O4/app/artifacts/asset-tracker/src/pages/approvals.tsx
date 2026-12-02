import { useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { ClipboardCheck, QrCode, Scale, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { BookingSheet } from '@/components/booking-sheet';
import { CriticalityBadge, EmptyState, PageHeader, Pill, StatusBadge } from '@/components/common';
import { LabelPrintDialog } from '@/components/labels';
import { ASSETS } from '@/data/seed';
import { useI18n } from '@/i18n';
import { daysOverdue, isOverdue } from '@/lib/dates';
import { decisionBlock } from '@/lib/permissions';
import { ASSET_BY_ID, PERSON_BY_ID, TECHNICIAN_BY_ID, useAppState, useCurrentUser } from '@/lib/store';
import type { BookingStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

type Tab = BookingStatus | 'all';
const TABS: Tab[] = ['submitted', 'approved', 'rejected', 'draft', 'all'];
const OVERDUE_IDS = ASSETS.filter(isOverdue).map((a) => a.id);

export default function ApprovalsPage() {
  const i18n = useI18n();
  const { data } = useAppState();
  const { person, role } = useCurrentUser();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const openId = new URLSearchParams(search).get('booking');
  const [tab, setTab] = useState<Tab>('submitted');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [labelIds, setLabelIds] = useState<string[] | null>(null);

  const rows = useMemo(
    () => data.bookings.filter((b) => tab === 'all' || b.status === tab).sort((a, b) => (a.slotStart < b.slotStart ? -1 : 1)),
    [data.bookings, tab],
  );
  const counts = Object.fromEntries(TABS.map((t) => [t, t === 'all' ? data.bookings.length : data.bookings.filter((b) => b.status === t).length]));
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  return (
    <div className="rise-in">
      <PageHeader
        eyebrow={i18n.t('approvals.eyebrow')}
        title={i18n.t('approvals.title')}
        subtitle={i18n.t('approvals.subtitle')}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setLabelIds(OVERDUE_IDS)} data-testid="button-labels-overdue">
              <ShieldAlert className="mr-1.5 h-3.5 w-3.5 text-destructive" />{i18n.t('approvals.labelsOverdue', { n: OVERDUE_IDS.length })}
            </Button>
            <Button
              size="sm"
              disabled={selected.size === 0}
              onClick={() => setLabelIds(Array.from(new Set(data.bookings.filter((b) => selected.has(b.id)).map((b) => b.assetId))).sort())}
              data-testid="button-labels-selected"
            >
              <QrCode className="mr-1.5 h-3.5 w-3.5" />{i18n.t('approvals.labelsSelected', { n: selected.size })}
            </Button>
          </>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-1 rounded-lg border border-card-border bg-card p-1 shadow-xs">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { setTab(t); setSelected(new Set()); }}
            className={cn('flex h-8 items-center gap-1.5 rounded-md px-3 text-[12.5px] font-medium transition-colors', tab === t ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}
            data-testid={`tab-status-${t}`}
          >
            {t === 'all' ? i18n.t('common.all') : i18n.tk(`status.${t}`)}
            <span className={cn('num rounded-full px-1.5 text-[10.5px]', tab === t ? 'bg-accent text-accent-foreground' : 'bg-muted')}>{counts[t]}</span>
          </button>
        ))}
        {role === 'director' && (
          <span className="ml-auto flex items-center gap-1.5 pr-2 text-[11.5px] text-muted-foreground"><Scale className="h-3.5 w-3.5" />{i18n.t('approvals.sodLegend')}</span>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-[12.5px]">
            <thead className="bg-muted/95 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
              <tr>
                <th className="w-9 px-3 py-2"><Checkbox checked={allSelected} onCheckedChange={(c) => setSelected(c ? new Set(rows.map((r) => r.id)) : new Set())} aria-label={i18n.t('common.selectAll')} data-testid="checkbox-approvals-all" /></th>
                <th className="px-3 py-2 font-medium">{i18n.t('approvals.col.id')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('approvals.col.asset')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('assets.col.criticality')}</th>
                <th className="px-3 py-2 text-right font-medium">{i18n.t('assets.col.daysOverdue')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('booking.slot')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('booking.technician')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('approvals.col.author')}</th>
                <th className="px-3 py-2 font-medium">{i18n.t('approvals.col.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((b) => {
                const a = ASSET_BY_ID[b.assetId];
                const od = daysOverdue(a);
                const block = b.status === 'submitted' ? decisionBlock(b, person.id, role, 'bookings.approve') : null;
                const sod = block && (block.reason === 'sod_creator' || block.reason === 'sod_editor');
                return (
                  <tr key={b.id} onClick={() => setLocation(`/approvals?booking=${b.id}`)} className={cn('cursor-pointer transition-colors hover:bg-secondary/50', openId === b.id && 'bg-secondary/70')} data-testid={`row-booking-${b.id}`}>
                    <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={selected.has(b.id)} onCheckedChange={() => setSelected((s) => { const n = new Set(s); if (n.has(b.id)) n.delete(b.id); else n.add(b.id); return n; })} aria-label={b.id} data-testid={`checkbox-booking-${b.id}`} />
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold text-primary">{b.id}</td>
                    <td className="px-3 py-2"><span className="font-mono">{a.id}</span> <span className="text-muted-foreground">· {i18n.tk(`assetType.${a.type}`)} · {b.site}</span></td>
                    <td className="px-3 py-2"><CriticalityBadge criticality={a.criticality} /></td>
                    <td className="num px-3 py-2 text-right">{od > 0 ? <span className="inline-flex rounded bg-destructive/10 px-1.5 font-semibold text-destructive">{od}</span> : <span className="text-muted-foreground">—</span>}</td>
                    <td className="num px-3 py-2">{i18n.formatDateTime(b.slotStart)} <span className="text-muted-foreground">· {b.durationHours} h</span></td>
                    <td className="px-3 py-2">{TECHNICIAN_BY_ID[b.technicianId].name}</td>
                    <td className="px-3 py-2">{PERSON_BY_ID[b.createdBy].name}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={b.status} />
                        {sod && <Pill tone="accent" icon={Scale}>{i18n.t('approvals.sodShort')}</Pill>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <EmptyState icon={ClipboardCheck} title={i18n.t('approvals.emptyTitle', { status: tab === 'all' ? i18n.t('common.all') : i18n.tk(`status.${tab}`) })} body={i18n.t('approvals.emptyBody')} />
          )}
        </div>
      </div>

      <BookingSheet bookingId={openId} onClose={() => setLocation('/approvals')} />
      <LabelPrintDialog open={!!labelIds} onOpenChange={(o) => !o && setLabelIds(null)} assetIds={labelIds ?? []} />
    </div>
  );
}
