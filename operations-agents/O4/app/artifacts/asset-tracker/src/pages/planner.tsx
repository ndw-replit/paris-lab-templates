import { useMemo, useRef, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { addDays, format, parseISO } from 'date-fns';
import { AlertTriangle, CalendarPlus, ChevronLeft, ChevronRight, GripVertical, RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { useDraftServicePlan, type ServicePlanDraft, type ServicePlanRequest } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { BookingFormDialog, DURATION_OPTIONS, TIME_OPTIONS, defaultTechnicianFor, type BookingFormInitial } from '@/components/booking-form';
import { BookingSheet } from '@/components/booking-sheet';
import { BookedChip, CriticalityBadge, Gated, PageHeader, Panel, Pill, activeBookingFor, dueComparison, useNotify } from '@/components/common';
import { brand } from '@/config/brand';
import { ASSETS, TECHNICIANS, TODAY } from '@/data/seed';
import { useI18n } from '@/i18n';
import { daysOverdue, isOverdue } from '@/lib/dates';
import { ASSET_BY_ID, TECHNICIAN_BY_ID, createBooking, recordAiDraft, updateBooking, useAppState, useCurrentUser } from '@/lib/store';
import type { Booking, TechnicianId } from '@/lib/types';
import { cn } from '@/lib/utils';

const DEFAULT_WEEK = '2026-11-30';
const START_H = 7;
const END_H = 19;
const ROW = 46;

const OVERDUE = ASSETS.filter(isOverdue).sort((a, b) => daysOverdue(b) - daysOverdue(a) || a.id.localeCompare(b.id));

function mondayOf(iso: string): string {
  const d = parseISO(iso);
  const dow = (d.getDay() + 6) % 7;
  return format(addDays(d, -dow), 'yyyy-MM-dd');
}

const hm = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;

interface DraftRow {
  key: string;
  site: string;
  assetId: string;
  priority: string;
  include: boolean;
  date: string;
  time: string;
  duration: string;
  technicianId: TechnicianId;
  scope: string;
  notes: string;
  rationale: string;
}

export default function PlannerPage() {
  const i18n = useI18n();
  const state = useAppState();
  const { data } = state;
  const { can, role } = useCurrentUser();
  const notify = useNotify();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const openBookingId = new URLSearchParams(search).get('booking');

  const [weekStart, setWeekStart] = useState(() => {
    const b = openBookingId ? data.bookings.find((x) => x.id === openBookingId) : undefined;
    return b ? mondayOf(b.slotStart.slice(0, 10)) : DEFAULT_WEEK;
  });
  const [formOpen, setFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<BookingFormInitial | undefined>();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);
  const dragRef = useRef<{ id: string; offsetY: number } | null>(null);

  // AI draft state
  const draftMutation = useDraftServicePlan();
  const [aiOpen, setAiOpen] = useState(false);
  const [aiDraft, setAiDraft] = useState<ServicePlanDraft | null>(null);
  const [aiRows, setAiRows] = useState<DraftRow[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const lastRequest = useRef<ServicePlanRequest | null>(null);

  const days = useMemo(() => Array.from({ length: 5 }, (_, i) => format(addDays(parseISO(weekStart), i), 'yyyy-MM-dd')), [weekStart]);
  const weekBookings = data.bookings.filter((b) => b.status !== 'rejected' && days.includes(b.slotStart.slice(0, 10)));
  const rejected = data.bookings.filter((b) => b.status === 'rejected');
  const canEdit = can('bookings.edit');
  const createReason = !can('bookings.create') ? i18n.denyPermission('bookings.create', role) : null;
  const aiReason = !can('ai.draft') ? i18n.denyPermission('ai.draft', role) : selected.size === 0 ? i18n.t('ai.selectFirst') : null;

  const openNew = (initial?: BookingFormInitial) => {
    setFormInitial(initial);
    setFormOpen(true);
  };
  const openBooking = (id: string) => setLocation(`/planner?booking=${id}`);

  const onDrop = (day: string, e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOverDay(null);
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    const booking = data.bookings.find((b) => b.id === drag.id);
    if (!booking) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top - drag.offsetY;
    let h = START_H + Math.round((y / ROW) * 2) / 2;
    h = Math.max(START_H, Math.min(END_H - booking.durationHours, h));
    const slotStart = `${day}T${hm(h)}`;
    if (slotStart === booking.slotStart) return;
    const res = updateBooking(booking.id, { slotStart });
    if (!res.ok) { notify.err(res.error); return; }
    notify.ok(
      i18n.t('planner.toastMoved', { id: booking.id, slot: i18n.formatDateTime(slotStart) }),
      dueComparison(i18n, slotStart, ASSET_BY_ID[booking.assetId].nextServiceDue),
    );
  };

  // ---- AI
  const buildRequest = (): ServicePlanRequest => {
    const assets = OVERDUE.filter((a) => selected.has(a.id));
    return {
      language: state.language,
      today: TODAY,
      companyName: brand.companyName,
      assets: assets.map((a) => ({
        assetId: a.id,
        type: a.type,
        site: a.site,
        criticality: a.criticality,
        lastService: a.lastService,
        nextDue: a.nextServiceDue,
        daysOverdue: daysOverdue(a),
      })),
      technicians: TECHNICIANS.map((t) => ({ name: t.name, role: i18n.tk(`tech.role.${t.roleKey}`) })),
    };
  };

  const mapTech = (name: string, assetId: string): TechnicianId => {
    const n = name.toLowerCase();
    const hit = TECHNICIANS.find((t) => n.includes(t.name.toLowerCase()) || n.includes(t.name.split(' ')[0].toLowerCase()) || n.includes(t.name.split(' ')[1].toLowerCase()));
    return hit?.id ?? defaultTechnicianFor(ASSET_BY_ID[assetId]?.type ?? 'Boiler');
  };

  const runDraft = (req: ServicePlanRequest) => {
    lastRequest.current = req;
    setAiError(null);
    setAiDraft(null);
    setAiOpen(true);
    draftMutation.mutate(
      { data: req },
      {
        onSuccess: (draft) => {
          const rec = recordAiDraft(req.assets.map((a) => a.assetId), draft.model);
          if (!rec.ok) {
            notify.err(rec.error);
            return;
          }
          setAiDraft(draft);
          const rows: DraftRow[] = [];
          draft.groups.forEach((g, gi) =>
            g.bookings.forEach((b, bi) => {
              const known = !!ASSET_BY_ID[b.assetId];
              const date = /^\d{4}-\d{2}-\d{2}$/.test(b.suggestedDate) && b.suggestedDate >= TODAY ? b.suggestedDate : DEFAULT_WEEK;
              rows.push({
                key: `${gi}-${bi}-${b.assetId}`,
                site: g.site,
                assetId: b.assetId,
                priority: b.priority,
                include: known,
                date,
                time: '08:00',
                duration: '3',
                technicianId: mapTech(b.suggestedTechnician, b.assetId),
                scope: b.scope,
                notes: '',
                rationale: b.rationale,
              });
            }),
          );
          setAiRows(rows);
          notify.ok(i18n.t('ai.toastReady', { n: rows.length }), i18n.t('ai.toastReadyBody'));
        },
        onError: (err) => {
          const e = err as { data?: { error?: string } | null; message?: string };
          setAiError(e.data?.error ?? e.message ?? i18n.t('ai.unknownError'));
        },
      },
    );
  };

  const patchRow = (key: string, patch: Partial<DraftRow>) => setAiRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const createFromDraft = () => {
    const rows = aiRows.filter((r) => r.include);
    const created: Booking[] = [];
    for (const r of rows) {
      const res = createBooking({ assetId: r.assetId, technicianId: r.technicianId, slotStart: `${r.date}T${r.time}`, durationHours: Number(r.duration), scope: r.scope, notes: r.notes, origin: 'ai_draft' });
      if (!res.ok) {
        notify.err(res.error);
        break;
      }
      created.push(res.value);
    }
    if (created.length > 0) {
      notify.ok(i18n.t('ai.toastCreated', { n: created.length }), i18n.t('ai.toastCreatedBody'));
      setAiRows((rs) => rs.filter((r) => !created.some((c) => c.assetId === r.assetId && r.include)));
      if (created.length === rows.length) {
        setAiOpen(false);
        setSelected(new Set());
      }
      setWeekStart(mondayOf(created[0].slotStart.slice(0, 10)));
    }
  };

  const includedCount = aiRows.filter((r) => r.include).length;
  const groups = aiDraft ? Array.from(new Set(aiRows.map((r) => r.site))) : [];

  return (
    <div className="rise-in">
      <PageHeader
        eyebrow={i18n.t('planner.eyebrow')}
        title={i18n.t('planner.title')}
        subtitle={i18n.t('planner.subtitle')}
        actions={
          <Gated reason={createReason}>
            <Button size="sm" disabled={!!createReason} onClick={() => openNew()} data-testid="button-new-booking"><CalendarPlus className="mr-1.5 h-3.5 w-3.5" />{i18n.t('planner.newBooking')}</Button>
          </Gated>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_370px]">
        <Panel
          title={
            <span className="flex items-center gap-2">
              {i18n.t('planner.weekOf', { date: i18n.formatDate(weekStart) })}
              {weekStart !== DEFAULT_WEEK && (
                <button type="button" onClick={() => setWeekStart(DEFAULT_WEEK)} className="text-[11.5px] font-medium text-primary hover:underline">{i18n.t('planner.backToDefault')}</button>
              )}
            </span>
          }
          subtitle={i18n.t('planner.calendarHint')}
          actions={
            <>
              <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setWeekStart(format(addDays(parseISO(weekStart), -7), 'yyyy-MM-dd'))} aria-label={i18n.t('planner.prevWeek')} data-testid="button-prev-week"><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setWeekStart(format(addDays(parseISO(weekStart), 7), 'yyyy-MM-dd'))} aria-label={i18n.t('planner.nextWeek')} data-testid="button-next-week"><ChevronRight className="h-4 w-4" /></Button>
            </>
          }
          bodyClassName="p-0"
        >
          <div className="flex items-center gap-3 border-b border-border/70 px-4 py-2 text-[11.5px] text-muted-foreground">
            <Legend className="border-dashed border-primary/50 bg-card" label={i18n.tk('status.draft')} />
            <Legend className="border-accent bg-accent/35" label={i18n.tk('status.submitted')} />
            <Legend className="border-primary bg-primary" label={i18n.tk('status.approved')} />
            <span className="ml-auto">{i18n.t('planner.dragHint')}</span>
          </div>
          <div className="overflow-x-auto">
            <div className="grid min-w-[640px] grid-cols-[52px_repeat(5,1fr)]">
              <div className="border-b border-border/70" />
              {days.map((d) => (
                <div key={d} className={cn('border-b border-l border-border/70 px-2 py-2 text-center', d === TODAY && 'bg-accent/20')}>
                  <div className={cn('text-[12px] font-semibold capitalize', d === TODAY ? 'text-accent-ink' : 'text-foreground')}>{i18n.formatWeekday(d)}</div>
                  {d === TODAY && <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-accent-ink">{i18n.t('common.today')}</div>}
                </div>
              ))}
              <div className="relative">
                {Array.from({ length: END_H - START_H }, (_, i) => (
                  <div key={i} className="num pr-2 text-right text-[10.5px] text-muted-foreground" style={{ height: ROW }}>
                    <span className="relative -top-1.5">{hm(START_H + i)}</span>
                  </div>
                ))}
              </div>
              {days.map((d) => {
                const past = d < TODAY;
                const items = weekBookings.filter((b) => b.slotStart.startsWith(d)).sort((a, b) => (a.slotStart < b.slotStart ? -1 : 1));
                const lanes: number[] = [];
                const placed = items.map((b) => {
                  const start = Number(b.slotStart.slice(11, 13)) + Number(b.slotStart.slice(14, 16)) / 60;
                  let lane = lanes.findIndex((end) => end <= start);
                  if (lane === -1) { lane = lanes.length; lanes.push(0); }
                  lanes[lane] = start + b.durationHours;
                  return { b, start, lane };
                });
                const laneCount = Math.max(1, lanes.length);
                return (
                  <div
                    key={d}
                    className={cn('relative border-l border-border/70 transition-colors', past && 'hatch', d === TODAY && 'bg-accent/10', dragOverDay === d && 'bg-secondary/70')}
                    style={{ height: (END_H - START_H) * ROW }}
                    onDragOver={(e) => { if (dragRef.current) { e.preventDefault(); setDragOverDay(d); } }}
                    onDragLeave={() => setDragOverDay((x) => (x === d ? null : x))}
                    onDrop={(e) => onDrop(d, e)}
                    onDoubleClick={(e) => {
                      if (createReason || past) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const h = START_H + Math.floor(((e.clientY - rect.top) / ROW) * 2) / 2;
                      openNew({ date: d, time: hm(Math.min(h, 17.5)) });
                    }}
                    data-testid={`calendar-day-${d}`}
                  >
                    {Array.from({ length: END_H - START_H }, (_, i) => (
                      <div key={i} className="border-b border-border/50" style={{ height: ROW }} />
                    ))}
                    {placed.map(({ b, start, lane }) => {
                      const asset = ASSET_BY_ID[b.assetId];
                      const draggable = b.status === 'draft' && canEdit;
                      const overdue = isOverdue(asset);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          draggable={draggable}
                          onDragStart={(e) => {
                            dragRef.current = { id: b.id, offsetY: e.clientY - e.currentTarget.getBoundingClientRect().top };
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', b.id);
                          }}
                          onDragEnd={() => { dragRef.current = null; setDragOverDay(null); }}
                          onClick={() => openBooking(b.id)}
                          title={`${b.id} · ${asset.id} · ${i18n.tk(`status.${b.status}`)}`}
                          className={cn(
                            'absolute overflow-hidden rounded-md border px-1.5 py-1 text-left text-[11px] leading-tight shadow-xs transition-all hover:z-10 hover:shadow-md',
                            b.status === 'draft' && 'border-dashed border-primary/50 bg-card text-foreground',
                            b.status === 'submitted' && 'border-accent bg-accent/35 text-primary',
                            b.status === 'approved' && 'border-primary bg-primary text-primary-foreground',
                            draggable && 'cursor-grab active:cursor-grabbing',
                            openBookingId === b.id && 'ring-2 ring-accent ring-offset-1',
                          )}
                          style={{
                            top: (start - START_H) * ROW + 1,
                            height: b.durationHours * ROW - 3,
                            left: `calc(${(lane / laneCount) * 100}% + 3px)`,
                            width: `calc(${100 / laneCount}% - 6px)`,
                          }}
                          data-testid={`calendar-booking-${b.id}`}
                        >
                          <div className="flex items-center gap-1 font-semibold">
                            {draggable && <GripVertical className="h-3 w-3 shrink-0 opacity-50" />}
                            <span className="font-mono">{asset.id}</span>
                            {overdue && <AlertTriangle className={cn('h-3 w-3 shrink-0', b.status === 'approved' ? 'text-accent' : 'text-destructive')} />}
                          </div>
                          <div className="truncate opacity-80">{i18n.formatTime(b.slotStart)} · {asset.site}</div>
                          <div className="truncate opacity-80">{TECHNICIAN_BY_ID[b.technicianId].name}</div>
                          <div className="mt-0.5 truncate text-[10px] font-medium uppercase tracking-[0.06em] opacity-70">{i18n.tk(`status.${b.status}`)} · {b.id}</div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
          {rejected.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 px-4 py-2.5 text-[12px]">
              <span className="text-muted-foreground">{i18n.t('planner.rejectedToRework')}</span>
              {rejected.map((b) => (
                <button key={b.id} type="button" onClick={() => openBooking(b.id)} className="rounded-full border border-destructive/30 bg-destructive/5 px-2 py-0.5 font-mono text-[11.5px] text-destructive hover:bg-destructive/10" data-testid={`chip-rejected-${b.id}`}>
                  {b.id} · {b.assetId}
                </button>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title={i18n.t('planner.queueTitle', { n: OVERDUE.length })}
          subtitle={i18n.t('planner.queueSubtitle')}
          bodyClassName="p-0"
        >
          <div className="flex items-center gap-2 border-b border-border/70 px-4 py-2">
            <Checkbox
              checked={selected.size === OVERDUE.length}
              onCheckedChange={(c) => setSelected(c ? new Set(OVERDUE.map((a) => a.id)) : new Set())}
              data-testid="checkbox-queue-all"
              aria-label={i18n.t('common.selectAll')}
            />
            <span className="text-[12px] text-muted-foreground">{i18n.t('planner.selectedCount', { n: selected.size })}</span>
            <Gated reason={aiReason} className="ml-auto">
              <Button size="sm" className="h-7 bg-accent text-accent-foreground hover:bg-accent/85" disabled={!!aiReason || draftMutation.isPending} onClick={() => runDraft(buildRequest())} data-testid="button-draft-plan">
                <Sparkles className="mr-1.5 h-3.5 w-3.5" />{i18n.t('ai.draftButton')}
              </Button>
            </Gated>
          </div>
          <ul className="divide-y divide-border/60">
            {OVERDUE.map((a) => {
              const b = activeBookingFor(a.id, data.bookings);
              return (
                <li key={a.id} className={cn('flex items-start gap-3 px-4 py-2.5 transition-colors', selected.has(a.id) && 'bg-accent/10')} data-testid={`queue-${a.id}`}>
                  <Checkbox className="mt-1" checked={selected.has(a.id)} onCheckedChange={() => setSelected((s) => { const n = new Set(s); if (n.has(a.id)) n.delete(a.id); else n.add(a.id); return n; })} aria-label={a.id} data-testid={`checkbox-queue-${a.id}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button type="button" onClick={() => setLocation(`/assets/${a.id}`)} className="font-mono text-[12.5px] font-semibold text-primary hover:underline">{a.id}</button>
                      <span className="text-[12px]">{i18n.tk(`assetType.${a.type}`)}</span>
                      <span className="text-[11.5px] text-muted-foreground">· {a.site}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Pill tone="danger" icon={AlertTriangle}>{i18n.t('due.overdueDays', { n: daysOverdue(a) })}</Pill>
                      <CriticalityBadge criticality={a.criticality} />
                      {b && (
                        <button type="button" onClick={() => openBooking(b.id)}><BookedChip booking={b} /></button>
                      )}
                    </div>
                  </div>
                  <Gated reason={createReason}>
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-[12px]" disabled={!!createReason} onClick={() => openNew({ assetId: a.id })} data-testid={`button-book-${a.id}`}>{i18n.t('planner.book')}</Button>
                  </Gated>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <BookingFormDialog open={formOpen} onOpenChange={setFormOpen} initial={formInitial} onSaved={(b) => setWeekStart(mondayOf(b.slotStart.slice(0, 10)))} />
      <BookingSheet bookingId={openBookingId} onClose={() => setLocation('/planner')} />

      <Sheet open={aiOpen} onOpenChange={setAiOpen}>
        <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-[860px]">
          <div className="border-b border-border bg-primary px-6 py-5 text-primary-foreground">
            <SheetHeader className="space-y-1 text-left">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-accent"><Wand2 className="h-3.5 w-3.5" />{i18n.t('ai.eyebrow')}</div>
              <SheetTitle className="text-xl text-primary-foreground">{i18n.t('ai.title')}</SheetTitle>
              <SheetDescription className="text-primary-foreground/75">{i18n.t('ai.reviewNote')}</SheetDescription>
            </SheetHeader>
          </div>
          <div className="space-y-4 px-6 py-5">
            {draftMutation.isPending && (
              <div className="space-y-3" data-testid="ai-loading">
                <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground"><Sparkles className="h-4 w-4 animate-pulse text-accent-ink" />{i18n.t('ai.loading', { n: lastRequest.current?.assets.length ?? 0 })}</div>
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
              </div>
            )}
            {aiError && !draftMutation.isPending && (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4" data-testid="ai-error">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-destructive"><AlertTriangle className="h-4 w-4" />{i18n.t('ai.errorTitle')}</div>
                <p className="mt-1 text-[12.5px] text-foreground">{aiError}</p>
                <Button size="sm" variant="outline" className="mt-3" onClick={() => lastRequest.current && runDraft(lastRequest.current)} data-testid="button-ai-retry"><RefreshCw className="mr-1.5 h-3.5 w-3.5" />{i18n.t('common.retry')}</Button>
              </div>
            )}
            {aiDraft && !draftMutation.isPending && (
              <>
                <div className="rounded-md border border-accent bg-accent/15 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone="accent" icon={Sparkles}>{i18n.t('ai.badge')}</Pill>
                    <span className="text-[11.5px] text-muted-foreground">{i18n.t('ai.meta', { model: aiDraft.model, date: i18n.formatDateTime(aiDraft.generatedAt.slice(0, 19)) })}</span>
                  </div>
                  <p className="mt-2 text-[13px] leading-relaxed" data-testid="text-ai-summary">{aiDraft.summary}</p>
                </div>
                {aiRows.length === 0 && <p className="text-[12.5px] text-muted-foreground">{i18n.t('ai.allCreated')}</p>}
                {groups.map((site) => {
                  const g = aiDraft.groups.find((x) => x.site === site);
                  return (
                    <section key={site} className="rounded-lg border border-border">
                      <header className="border-b border-border bg-muted/50 px-4 py-2.5">
                        <div className="text-[13px] font-semibold text-primary">{site}</div>
                        {g?.priorityNote && <p className="text-[12px] text-muted-foreground">{g.priorityNote}</p>}
                      </header>
                      <div className="divide-y divide-border">
                        {aiRows.filter((r) => r.site === site).map((r) => {
                          const asset = ASSET_BY_ID[r.assetId];
                          return (
                            <div key={r.key} className={cn('space-y-2 px-4 py-3', !r.include && 'opacity-55')} data-testid={`ai-row-${r.assetId}`}>
                              <div className="flex flex-wrap items-center gap-2">
                                <Checkbox checked={r.include} disabled={!asset} onCheckedChange={(c) => patchRow(r.key, { include: !!c })} data-testid={`checkbox-ai-${r.assetId}`} />
                                <Pill tone={r.priority === 'P1' ? 'danger' : r.priority === 'P2' ? 'accent' : 'neutral'}>{r.priority}</Pill>
                                <span className="font-mono text-[12.5px] font-semibold text-primary">{r.assetId}</span>
                                {asset ? (
                                  <>
                                    <span className="text-[12px]">{i18n.tk(`assetType.${asset.type}`)}</span>
                                    <span className="text-[11.5px] text-destructive">{i18n.t('due.overdueDays', { n: daysOverdue(asset) })}</span>
                                    <span className="ml-auto text-[11.5px] text-accent-ink">{dueComparison(i18n, `${r.date}T${r.time}`, asset.nextServiceDue)}</span>
                                  </>
                                ) : (
                                  <span className="text-[11.5px] text-destructive">{i18n.t('ai.unknownAsset')}</span>
                                )}
                              </div>
                              <div className="grid grid-cols-[150px_100px_110px_1fr] gap-2">
                                <Input type="date" min={TODAY} value={r.date} onChange={(e) => patchRow(r.key, { date: e.target.value })} className="h-8 text-[12px]" />
                                <Select value={r.time} onValueChange={(v) => patchRow(r.key, { time: v })}>
                                  <SelectTrigger className="h-8 text-[12px]"><SelectValue /></SelectTrigger>
                                  <SelectContent className="max-h-60">{TIME_OPTIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                                </Select>
                                <Select value={r.duration} onValueChange={(v) => patchRow(r.key, { duration: v })}>
                                  <SelectTrigger className="h-8 text-[12px]"><SelectValue /></SelectTrigger>
                                  <SelectContent>{DURATION_OPTIONS.map((d) => <SelectItem key={d} value={String(d)}>{i18n.t('booking.hours', { n: d })}</SelectItem>)}</SelectContent>
                                </Select>
                                <Select value={r.technicianId} onValueChange={(v) => patchRow(r.key, { technicianId: v as TechnicianId })}>
                                  <SelectTrigger className="h-8 text-[12px]"><SelectValue /></SelectTrigger>
                                  <SelectContent>{TECHNICIANS.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                                </Select>
                              </div>
                              <Textarea rows={2} value={r.scope} onChange={(e) => patchRow(r.key, { scope: e.target.value })} className="text-[12.5px]" aria-label={i18n.t('booking.scope')} />
                              <Input value={r.notes} onChange={(e) => patchRow(r.key, { notes: e.target.value })} placeholder={i18n.t('booking.notes')} className="h-8 text-[12px]" />
                              <p className="text-[11.5px] italic text-muted-foreground">{i18n.t('ai.rationale')}: {r.rationale}</p>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
                <div className="sticky bottom-0 -mx-6 flex items-center gap-3 border-t border-border bg-card px-6 py-3">
                  <span className="text-[12px] text-muted-foreground">{i18n.t('booking.confirmNote')}</span>
                  <Button className="ml-auto" disabled={includedCount === 0} onClick={createFromDraft} data-testid="button-create-from-draft">{i18n.t('ai.createDrafts', { n: includedCount })}</Button>
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn('h-3 w-4 rounded-sm border', className)} />
      {label}
    </span>
  );
}
