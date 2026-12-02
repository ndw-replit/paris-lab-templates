import { useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { ExternalLink, MousePointerClick, PenLine, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { DAYS, DAY_DATES, TODAY, WINDOWS, WINDOW_HOURS } from '@/data/seed';
import { useStore } from '@/domain/store';
import { fmtDate, fmtShortDate } from '@/i18n';
import type { TKey } from '@/i18n/translations';
import { CapacityBadge, EmptyState, Mono, PageHeader, Panel, StatusBadge, Th } from '@/components/app/common';
import { useLabels, useVisits, type VisitRow } from '@/components/app/model';
import { GapCoverForm, OutOfAreaList, ReminderEditor, ScheduleEditor, reminderInfo } from '@/components/app/sections';

function VisitCard({ row, selected, onSelect, dim }: { row: VisitRow; selected: boolean; onSelect: () => void; dim: boolean }) {
  const p = row.proposal;
  return (
    <button
      type="button"
      onClick={onSelect}
      data-testid={`card-visit-${row.req.id}`}
      className={cn(
        'group relative w-full rounded-md border bg-card px-2 py-1.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-px hover:shadow-md',
        row.gap ? 'border-accent-strong/40 bg-accent-soft/70' : 'border-border',
        row.cap?.tentative && 'border-dashed border-warn/50',
        selected && 'ring-2 ring-primary ring-offset-1 ring-offset-background',
        dim && 'opacity-40',
      )}
    >
      <span className={cn('absolute inset-y-1 left-0 w-[3px] rounded-r', p.status === 'Approved' ? 'bg-success' : p.status === 'Submitted' ? 'bg-primary' : p.status === 'Rejected' ? 'bg-destructive' : 'bg-muted-foreground/30')} />
      <span className="flex items-center justify-between gap-1 pl-1">
        <Mono className="text-[11px] font-semibold">{row.req.id}</Mono>
        <span className="num rounded bg-muted px-1 text-[10px] text-muted-foreground">#{p.sequence}</span>
      </span>
      <span className="block truncate pl-1 text-[11px] text-muted-foreground">{row.req.site.replace('Site ', '')}</span>
      {p.proposedTime && <span className="num block pl-1 text-[10px] font-medium text-primary">{p.proposedTime}</span>}
    </button>
  );
}

export default function SchedulePage() {
  const { t, lang, skillCap, reasonText, proposedSlot, slotLong } = useLabels();
  const { ws } = useStore();
  const rows = useVisits();
  const search = useSearch();
  const [, navigate] = useLocation();
  const highlightTech = useMemo(() => new URLSearchParams(search).get('tech'), [search]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const gaps = rows.filter((r) => r.gap);
  const [gapId, setGapId] = useState<string>(gaps[0]?.req.id ?? '');
  const [reminderFor, setReminderFor] = useState<string | null>(null);

  const weekDates = Object.values(DAY_DATES);
  const lanes = useMemo(() => {
    const techIds = Array.from(new Set(rows.map((r) => r.proposal.technicianId).filter((x): x is string => !!x)));
    const techLanes = ws.technicians.filter((x) => techIds.includes(x.id)).map((tech) => ({ id: tech.id, label: tech.name, sub: `${tech.area} · ${tech.skills.map(skillCap).join(', ')}`, gap: false }));
    return [...techLanes, { id: 'gap', label: t('lane_gap'), sub: 'VR-07 · VR-14 · VR-18', gap: true }];
  }, [rows, ws.technicians, skillCap, t]);
  const idle = ws.technicians.filter((x) => !lanes.some((l) => l.id === x.id));
  const outside = rows.filter((r) => !weekDates.includes(r.proposal.proposedDate));

  const cell = (laneId: string, date: string, win: string) =>
    rows
      .filter((r) => (laneId === 'gap' ? !r.proposal.technicianId : r.proposal.technicianId === laneId) && r.proposal.proposedDate === date && r.window === win)
      .sort((a, b) => a.proposal.sequence - b.proposal.sequence);

  const selected = rows.find((r) => r.req.id === selectedId);
  const gapRow = rows.find((r) => r.req.id === gapId);
  const reminderRow = rows.find((r) => r.req.id === reminderFor);

  return (
    <div>
      <PageHeader
        title={t('sch_title')}
        sub={t('sch_sub')}
        actions={
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-4 rounded-sm border border-dashed border-warn/60 bg-card" /> {t('legend_tentative')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-4 rounded-sm border border-accent-strong/40 bg-accent-soft" /> {t('legend_gap_card')}
            </span>
          </div>
        }
      />

      <div className="overflow-x-auto rounded-lg border border-card-border bg-card shadow-xs rise">
        <div className="grid min-w-[990px]" style={{ gridTemplateColumns: '168px repeat(10, minmax(0, 1fr))' }} data-testid="board-schedule">
          <div className="border-b border-r border-border bg-muted/50" />
          {DAYS.map((d) => {
            const date = DAY_DATES[d];
            const past = date < TODAY;
            const today = date === TODAY;
            return (
              <div key={d} className={cn('col-span-2 border-b border-r border-border px-2 py-1.5 last:border-r-0', today ? 'bg-accent-soft' : 'bg-muted/50')}>
                <p className="flex items-center justify-between text-[12px] font-semibold">
                  {t(`dayl_${d}` as TKey)} <span className="num font-normal text-muted-foreground">{fmtShortDate(lang, date)}</span>
                </p>
                <p className={cn('text-[10px] uppercase tracking-[0.08em]', today ? 'font-semibold text-accent-foreground' : 'text-muted-foreground')}>{today ? t('today_tag') : past ? t('past_day') : ''}</p>
              </div>
            );
          })}
          <div className="border-b border-r border-border bg-muted/30" />
          {DAYS.flatMap((d) =>
            WINDOWS.map((w) => (
              <div key={`${d}${w}`} className="border-b border-r border-border/70 bg-muted/30 px-2 py-1 text-[10px] text-muted-foreground last:border-r-0">
                <span className="font-semibold text-foreground/80">{t(`win_${w}` as TKey)}</span> {WINDOW_HOURS[w].start}–{WINDOW_HOURS[w].end}
              </div>
            )),
          )}
          {lanes.map((lane) => {
            const laneCount = rows.filter((r) => (lane.gap ? !r.proposal.technicianId : r.proposal.technicianId === lane.id)).length;
            const hl = highlightTech === lane.id;
            return (
              <div key={lane.id} className="contents">
                <div className={cn('border-b border-r border-border px-3 py-2', lane.gap ? 'bg-accent-soft/50' : '', hl && 'bg-primary-soft')}>
                  <p className={cn('flex items-center gap-1.5 text-[12px] font-semibold', lane.gap && 'text-accent-foreground')}>
                    {lane.gap && <TriangleAlert className="size-3.5 text-accent-strong" />}
                    {lane.label}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{lane.sub}</p>
                  <p className="num mt-0.5 text-[10px] text-muted-foreground">{t('lane_visits', { n: laneCount })}</p>
                </div>
                {DAYS.flatMap((d) =>
                  WINDOWS.map((w) => {
                    const items = cell(lane.id, DAY_DATES[d], w);
                    return (
                      <div key={`${lane.id}${d}${w}`} className={cn('min-h-[78px] space-y-1 border-b border-r border-border/60 p-1 last:border-r-0', DAY_DATES[d] < TODAY && 'bg-muted/25', hl && 'bg-primary-soft/40')}>
                        {items.map((r) => (
                          <VisitCard key={r.req.id} row={r} selected={selectedId === r.req.id} dim={false} onSelect={() => setSelectedId(r.req.id === selectedId ? null : r.req.id)} />
                        ))}
                      </div>
                    );
                  }),
                )}
              </div>
            );
          })}
        </div>
        {(idle.length > 0 || outside.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
            {idle.length > 0 && <span>{t('idle_techs', { names: idle.map((x) => `${x.name} (${x.area})`).join(', ') })}</span>}
            {outside.length > 0 && (
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium text-foreground">{t('moved_out')}:</span>
                {outside.map((r) => (
                  <button key={r.req.id} type="button" onClick={() => setSelectedId(r.req.id)} className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] text-foreground hover:border-primary/40" data-testid={`chip-outside-${r.req.id}`}>
                    {r.req.id} · {fmtShortDate(lang, r.proposal.proposedDate)}
                  </button>
                ))}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-[1fr_1.15fr] gap-4">
        <Panel
          title={t('card_editor')}
          className="rise"
          actions={
            selected && (
              <Button size="sm" variant="ghost" className="h-7" onClick={() => navigate(`/requests?id=${selected.req.id}`)} data-testid="button-open-record">
                <ExternalLink /> {t('open_record')}
              </Button>
            )
          }
        >
          {selected ? (
            <div key={`${selected.proposal.id}-${ws.version}-${selected.proposal.lastEditedAt}`} className="space-y-3 fade">
              <div className="flex flex-wrap items-center gap-2">
                <Mono className="rounded bg-primary px-1.5 py-0.5 text-[11px] text-primary-foreground">{selected.req.id}</Mono>
                <span className="text-[13px] font-semibold">{selected.req.site}</span>
                <StatusBadge status={selected.proposal.status} />
                <CapacityBadge row={selected} />
              </div>
              <p className="text-xs text-muted-foreground">
                {selected.req.area} · {skillCap(selected.req.skill)} · {slotLong(selected.req)}
              </p>
              <p className="text-xs">
                <span className="text-muted-foreground">{t('col_proposed')}: </span>
                <span className="font-medium">{proposedSlot(selected)}</span>
                {selected.tech && <span className="text-muted-foreground"> · {selected.tech.name}</span>}
              </p>
              <ScheduleEditor row={selected} />
            </div>
          ) : (
            <EmptyState icon={MousePointerClick} title={t('select_card')} body={t('select_card_sub')} className="py-8" />
          )}
        </Panel>

        <Panel title={t('gap_panel')} sub={t('gap_panel_sub')} className="rise" bodyClassName="p-0">
          <div className="flex border-b border-border">
            {gaps.map((g) => (
              <button
                key={g.req.id}
                type="button"
                onClick={() => setGapId(g.req.id)}
                data-testid={`tab-gap-${g.req.id}`}
                className={cn('flex-1 border-b-2 px-3 py-2 text-left transition-colors', gapId === g.req.id ? 'border-accent-strong bg-accent-soft/40' : 'border-transparent hover:bg-muted/50')}
              >
                <p className="flex items-center justify-between">
                  <Mono className="text-[12px] font-semibold">{g.req.id}</Mono>
                  <StatusBadge status={g.proposal.status} />
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {g.req.area} · {skillCap(g.req.skill)} · {g.proposal.coverType ? t(`cover_${g.proposal.coverType}`) : t('cover_none')}
                </p>
              </button>
            ))}
          </div>
          {gapRow && (
            <div key={`${gapRow.req.id}-${ws.version}`} className="space-y-3 p-4 fade">
              <p className="flex items-center gap-2 text-[13px] font-medium text-destructive">
                <TriangleAlert className="size-4" /> {reasonText(gapRow)}
              </p>
              <OutOfAreaList row={gapRow} />
              <GapCoverForm row={gapRow} />
              <div className="flex justify-end">
                <Button size="sm" variant="outline" onClick={() => navigate(`/requests?id=${gapRow.req.id}&tab=match`)} data-testid="button-open-gap-record">
                  <ExternalLink /> {t('open_record')}
                </Button>
              </div>
            </div>
          )}
        </Panel>
      </div>

      <Panel title={t('reminder_queue')} sub={t('reminder_queue_sub')} className="mt-4 rise" bodyClassName="p-0">
        <div className="max-h-[440px] overflow-auto">
          <table className="w-full text-[13px]" data-testid="table-reminders">
            <thead className="sticky top-0 border-b border-border bg-muted/80 backdrop-blur">
              <tr>
                <Th>{t('col_booking')}</Th>
                <Th>{t('col_proposed')}</Th>
                <Th>{t('col_planned')}</Th>
                <Th>{t('col_message')}</Th>
                <Th>{t('col_state')}</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const info = reminderInfo(r.proposal);
                return (
                  <tr key={r.req.id} className="border-b border-border/60 last:border-0 hover:bg-muted/40" data-testid={`row-reminder-${r.req.id}`}>
                    <td className="px-3 py-2">
                      <Mono className="font-medium">{r.proposal.id}</Mono>
                      <span className="ml-2 text-xs text-muted-foreground">{r.req.site}</span>
                    </td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">{proposedSlot(r)}</td>
                    <td className="px-3 py-2 text-xs whitespace-nowrap">{fmtDate(lang, info.planned)}</td>
                    <td className="max-w-[320px] truncate px-3 py-2 text-xs text-muted-foreground">{r.proposal.reminderDraft || <span className="italic">{t('empty_text')}</span>}</td>
                    <td className="px-3 py-2">
                      {info.retro ? (
                        <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] text-muted-foreground whitespace-nowrap">{t('reminder_retro')}</span>
                      ) : info.prepared ? (
                        <span className="rounded-full border border-success/25 bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success whitespace-nowrap">{t('state_prepared')}</span>
                      ) : (
                        <span className="rounded-full border border-accent-strong/30 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-foreground whitespace-nowrap">{t('state_ready')}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button size="sm" variant="ghost" className="h-7" onClick={() => setReminderFor(r.req.id)} data-testid={`button-edit-reminder-${r.req.id}`}>
                        <PenLine /> {t('edit_draft')}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Dialog open={!!reminderRow} onOpenChange={(o) => !o && setReminderFor(null)}>
        <DialogContent className="max-w-xl">
          {reminderRow && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Mono>{reminderRow.proposal.id}</Mono> · {t('reminder_draft')}
                </DialogTitle>
                <DialogDescription>
                  {reminderRow.req.site} · {proposedSlot(reminderRow)}
                </DialogDescription>
              </DialogHeader>
              <ReminderEditor key={`${reminderRow.proposal.id}-${ws.version}`} row={reminderRow} onDone={() => setReminderFor(null)} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
