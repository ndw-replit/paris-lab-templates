import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { addDays, format, isWeekend } from 'date-fns';
import { ArrowLeft, ArrowRight, Building2, CalendarX, Camera, Check, CheckCircle2, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AdvanceButton, BookingDrawer, BookingTimeline, TechnicianCard } from '@/components/booking-tracking';
import { BookingBadge, EmptyState, GButton, PageHeader, Panel, SortHead, useSort, type SortDir } from '@/components/kit';
import { useT } from '@/i18n/use-t';
import { businessToday } from '@/lib/clock';
import { assignTechnician, BOOKING_FLOW, useWorkspace } from '@/lib/store';
import type { BookingPhoto, BookingStatus, RepairCategory, SlotPeriod } from '@/lib/types';
import { cn } from '@/lib/utils';

const CATEGORIES: RepairCategory[] = ['plumbing', 'electrical', 'heating', 'lift', 'doorsAccess', 'lighting', 'other'];
const PERIODS: SlotPeriod[] = ['morning', 'afternoon'];

function nextWorkingDays(n: number): string[] {
  const out: string[] = [];
  let d = businessToday();
  while (out.length < n) {
    d = addDays(d, 1);
    if (!isWeekend(d)) out.push(format(d, 'yyyy-MM-dd'));
  }
  return out;
}
const isUnavailable = (i: number, p: SlotPeriod) => (i * 3 + (p === 'afternoon' ? 1 : 0)) % 5 === 2;

function resizeImage(file: File): Promise<BookingPhoto> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 1024;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('canvas'));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      URL.revokeObjectURL(url);
      resolve({ name: file.name, dataUrl, sizeKb: Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024)) });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    img.src = url;
  });
}

type SortKey = 'id' | 'building' | 'category' | 'slot' | 'technician' | 'status';

export default function BookingPage() {
  const { data, wizard: w, actions } = useWorkspace();
  const { t, f, date } = useT();
  const search = useSearch();
  const [, navigate] = useLocation();
  const [openId, setOpenId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'id', dir: 'desc' });
  const onSort = useSort(sort, setSort);
  const [processing, setProcessing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = new URLSearchParams(search).get('id');
    if (id) setOpenId(id);
  }, [search]);

  const days = useMemo(() => nextWorkingDays(10), []);
  const building = data.buildings.find((b) => b.id === w.buildingId);
  const step1Valid = !!w.buildingId && !!w.category && w.description.trim().length > 0;
  const step2Valid = !!w.slotDate && !!w.slotPeriod;
  const previewTech = w.buildingId && w.category ? assignTechnician(data, w.buildingId, w.category) : undefined;
  const confirmed = data.bookings.find((b) => b.id === w.confirmedId);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    try {
      const photo = await resizeImage(file);
      actions.setWizard({ photo });
      toast.success(f(t.toasts.photoAttached, { size: photo.sizeKb }));
    } catch {
      toast.error(t.toasts.photoFailed);
    } finally {
      setProcessing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const rows = useMemo(() => {
    const list = data.bookings.filter((b) => statusFilter === 'all' || b.status === statusFilter);
    const name = (id: string) => data.buildings.find((x) => x.id === id)?.name ?? '';
    const tech = (id: string) => data.technicians.find((x) => x.id === id)?.name ?? '';
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      let r = 0;
      if (sort.key === 'id') r = a.id.localeCompare(b.id);
      else if (sort.key === 'building') r = name(a.buildingId).localeCompare(name(b.buildingId));
      else if (sort.key === 'category') r = t.category[a.category].localeCompare(t.category[b.category]);
      else if (sort.key === 'slot') r = (a.slotDate + a.slotPeriod).localeCompare(b.slotDate + b.slotPeriod);
      else if (sort.key === 'technician') r = tech(a.technicianId).localeCompare(tech(b.technicianId));
      else r = BOOKING_FLOW.indexOf(a.status) - BOOKING_FLOW.indexOf(b.status);
      return r * dir;
    });
  }, [data, statusFilter, sort, t]);

  const steps = [t.booking.step1, t.booking.step2, t.booking.step3];

  return (
    <div>
      <PageHeader title={t.booking.title} subtitle={t.booking.subtitle} />

      <div className="panel overflow-hidden rise">
        {/* Stepper */}
        <div className="grid grid-cols-3 border-b border-border/70 bg-muted/30" data-testid="stepper">
          {steps.map((label, i) => {
            const n = (i + 1) as 1 | 2 | 3;
            const done = w.step > n || (n === 3 && !!confirmed);
            const active = w.step === n;
            return (
              <div key={label} className={cn('relative flex items-center gap-2.5 px-4 py-3', i > 0 && 'border-l border-border/70')}>
                <span
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full text-[11px] font-semibold transition-colors',
                    done ? 'bg-primary text-primary-foreground' : active ? 'bg-accent text-accent-foreground' : 'border border-border bg-card text-muted-foreground',
                  )}
                >
                  {done ? <Check className="size-3.5" /> : n}
                </span>
                <div className="min-w-0">
                  <div className="text-[10.5px] text-muted-foreground">{f(t.booking.stepOf, { n })}</div>
                  <div className={cn('truncate text-[13px] font-medium', !active && !done && 'text-muted-foreground')}>{label}</div>
                </div>
                {active && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-accent" />}
              </div>
            );
          })}
        </div>

        <div className="p-5">
          {w.step === 1 && (
            <div className="grid gap-5 rise lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="grid gap-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label className="text-xs">{t.booking.building}</Label>
                    <Select value={w.buildingId} onValueChange={(v) => actions.setWizard({ buildingId: v })}>
                      <SelectTrigger data-testid="select-building"><SelectValue placeholder={t.booking.selectBuilding} /></SelectTrigger>
                      <SelectContent>
                        {data.buildings.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name} <span className="text-muted-foreground">· {b.region}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1.5">
                    <Label className="text-xs">{t.booking.category}</Label>
                    <div className="flex flex-wrap gap-1.5" role="radiogroup">
                      {CATEGORIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => actions.setWizard({ category: c })}
                          data-testid={`button-category-${c}`}
                          className={cn(
                            'rounded-md border px-2.5 py-1.5 text-[12px] transition-colors',
                            w.category === c ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary/40',
                          )}
                        >
                          {t.category[c]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="grid gap-1.5">
                  <Label className="text-xs">{t.booking.description}</Label>
                  <Textarea rows={4} value={w.description} onChange={(e) => actions.setWizard({ description: e.target.value })} placeholder={t.booking.descriptionHint} data-testid="input-description" />
                </div>
              </div>
              <div className="grid content-start gap-1.5">
                <Label className="text-xs">{t.booking.photo}</Label>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} data-testid="input-photo" />
                {w.photo ? (
                  <div className="overflow-hidden rounded-md border border-border bg-card">
                    <img src={w.photo.dataUrl} alt={w.photo.name} className="h-[150px] w-full object-cover" data-testid="img-photo-preview" />
                    <div className="flex items-center gap-2 px-3 py-2 text-[11.5px]">
                      <span className="min-w-0 flex-1 truncate font-medium">{w.photo.name}</span>
                      <span className="text-muted-foreground tnum">{w.photo.sizeKb} KB</span>
                    </div>
                    <div className="flex gap-1 border-t border-border px-2 py-1.5">
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => fileRef.current?.click()}><Camera />{t.booking.replace}</Button>
                      <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => { actions.setWizard({ photo: null }); toast(t.toasts.photoRemoved); }} data-testid="button-remove-photo">
                        <Trash2 />
                        {t.common.remove}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    data-testid="button-attach-photo"
                    className="flex h-[150px] flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-border bg-muted/30 text-[12.5px] text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent/10"
                  >
                    {processing ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5 text-primary/60" />}
                    <span className="font-medium text-foreground">{processing ? t.booking.processing : t.booking.attach}</span>
                    <span className="text-[11px]">{t.booking.photoHint}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {w.step === 2 && (
            <div className="rise">
              <div className="mb-3 flex items-center justify-between">
                <div className="eyebrow">{t.booking.slotTitle}</div>
                <div className="text-[11.5px] text-muted-foreground">{building?.name} · {w.category && t.category[w.category]}</div>
              </div>
              <div className="grid grid-cols-5 gap-2" data-testid="slot-grid">
                {days.map((d, i) => (
                  <div key={d} className="rounded-md border border-border bg-card p-2">
                    <div className="mb-1.5 text-[12px] font-semibold capitalize">{date(d, 'day')}</div>
                    <div className="grid gap-1">
                      {PERIODS.map((p) => {
                        const off = isUnavailable(i, p);
                        const sel = w.slotDate === d && w.slotPeriod === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            disabled={off}
                            onClick={() => actions.setWizard({ slotDate: d, slotPeriod: p })}
                            data-testid={`slot-${d}-${p}`}
                            className={cn(
                              'rounded px-2 py-1.5 text-left text-[11.5px] transition-colors',
                              off && 'cursor-not-allowed bg-muted/60 text-muted-foreground line-through decoration-muted-foreground/50',
                              !off && !sel && 'bg-secondary/60 hover:bg-accent/30',
                              sel && 'bg-primary text-primary-foreground',
                            )}
                          >
                            <div className="font-medium">{t.slotPeriod[p]}</div>
                            <div className={cn('text-[10.5px]', sel ? 'text-primary-foreground/75' : 'text-muted-foreground')}>{off ? t.booking.unavailable : t.slotHours[p]}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {w.step === 3 && !confirmed && (
            <div className="grid gap-5 rise lg:grid-cols-[minmax(0,1fr)_320px]">
              <div>
                <div className="eyebrow mb-2">{t.booking.summary}</div>
                <dl className="grid grid-cols-[140px_1fr] gap-y-2 rounded-md border border-border bg-card p-4 text-[13px]">
                  <dt className="text-muted-foreground">{t.booking.building}</dt>
                  <dd className="font-medium">{building?.name} <span className="text-muted-foreground">· {building?.region}</span></dd>
                  <dt className="text-muted-foreground">{t.booking.category}</dt>
                  <dd>{w.category && t.category[w.category]}</dd>
                  <dt className="text-muted-foreground">{t.booking.description}</dt>
                  <dd className="leading-snug">{w.description}</dd>
                  <dt className="text-muted-foreground">{t.booking.colSlot}</dt>
                  <dd className="capitalize">{w.slotDate && date(w.slotDate, 'weekday')} · {w.slotPeriod && `${t.slotPeriod[w.slotPeriod]} (${t.slotHours[w.slotPeriod]})`}</dd>
                  <dt className="text-muted-foreground">{t.booking.requester}</dt>
                  <dd>{building?.managerName}</dd>
                </dl>
              </div>
              <div className="grid content-start gap-3">
                <div>
                  <div className="eyebrow mb-2">{t.booking.photo}</div>
                  {w.photo ? (
                    <div className="overflow-hidden rounded-md border border-border">
                      <img src={w.photo.dataUrl} alt={w.photo.name} className="h-[130px] w-full object-cover" />
                      <div className="flex justify-between px-3 py-1.5 text-[11.5px] text-muted-foreground"><span className="truncate">{w.photo.name}</span><span className="tnum">{w.photo.sizeKb} KB</span></div>
                    </div>
                  ) : (
                    <div className="rounded-md border border-dashed border-border px-3 py-4 text-[12px] text-muted-foreground">{t.booking.noPhoto}</div>
                  )}
                </div>
                <TechnicianCard tech={previewTech} />
              </div>
            </div>
          )}

          {w.step === 3 && confirmed && (
            <div className="grid gap-5 rise lg:grid-cols-[minmax(0,1fr)_340px]">
              <div>
                <div className="flex items-start gap-3 rounded-md border border-[hsl(158_35%_80%)] bg-[hsl(158_35%_95%)] p-4">
                  <CheckCircle2 className="mt-0.5 size-5 text-[hsl(158_45%_32%)]" />
                  <div>
                    <div className="text-[15px] font-semibold" data-testid="text-confirmed">{f(t.booking.confirmedTitle, { id: confirmed.id })}</div>
                    <p className="text-[12.5px] text-muted-foreground">{f(t.booking.confirmedBody, { id: confirmed.id, name: confirmed.requesterName })}</p>
                  </div>
                  <div className="ml-auto"><BookingBadge status={confirmed.status} /></div>
                </div>
                <div className="mt-4">
                  <TechnicianCard tech={data.technicians.find((x) => x.id === confirmed.technicianId)} />
                </div>
                {confirmed.photo && (
                  <img src={confirmed.photo.dataUrl} alt={confirmed.photo.name} className="mt-4 h-[140px] w-full rounded-md border border-border object-cover" />
                )}
              </div>
              <div className="rounded-md border border-border bg-card p-4">
                <div className="eyebrow mb-3">{t.booking.tracking}</div>
                <BookingTimeline booking={confirmed} />
                <div className="mt-4 border-t border-border pt-3"><AdvanceButton booking={confirmed} /></div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-border/70 bg-muted/20 px-5 py-3">
          {w.step > 1 && !confirmed && (
            <Button variant="outline" onClick={() => actions.setWizard({ step: (w.step - 1) as 1 | 2 })} data-testid="button-back">
              <ArrowLeft />
              {t.common.back}
            </Button>
          )}
          <span className="text-[11.5px] text-muted-foreground">
            {w.step === 1 && !step1Valid && t.booking.needStep1}
            {w.step === 2 && !step2Valid && t.booking.needStep2}
          </span>
          <div className="ml-auto">
            {w.step === 1 && (
              <Button disabled={!step1Valid} onClick={() => actions.setWizard({ step: 2 })} data-testid="button-next">
                {t.common.next}
                <ArrowRight />
              </Button>
            )}
            {w.step === 2 && (
              <Button disabled={!step2Valid} onClick={() => actions.setWizard({ step: 3 })} data-testid="button-next">
                {t.common.next}
                <ArrowRight />
              </Button>
            )}
            {w.step === 3 && !confirmed && (
              <GButton perm="booking.create" onClick={() => actions.createBooking()} data-testid="button-confirm-booking">
                <Check />
                {t.booking.confirm}
              </GButton>
            )}
            {w.step === 3 && confirmed && (
              <Button variant="outline" onClick={actions.resetWizard} data-testid="button-book-another">{t.booking.another}</Button>
            )}
          </div>
        </div>
      </div>

      <Panel
        title={t.booking.tableTitle}
        className="mt-4 rise"
        bodyClassName="p-0"
        actions={
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
            <SelectTrigger className="h-8 w-[170px] text-xs" data-testid="filter-booking-status"><span className="text-muted-foreground">{t.common.status}:</span><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.all}</SelectItem>
              {BOOKING_FLOW.map((s) => <SelectItem key={s} value={s}>{t.bookingStatus[s]}</SelectItem>)}
            </SelectContent>
          </Select>
        }
      >
        {rows.length === 0 ? (
          <EmptyState icon={CalendarX} title={t.booking.empty} hint={t.booking.emptyHint} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]" data-testid="table-bookings">
              <thead>
                <tr className="border-b border-border/70 bg-muted/30 text-left">
                  <th className="px-4 py-2"><SortHead label={t.common.id} k="id" sort={sort} onSort={onSort} /></th>
                  <th className="px-2 py-2"><SortHead label={t.booking.colBuilding} k="building" sort={sort} onSort={onSort} /></th>
                  <th className="px-2 py-2"><SortHead label={t.booking.colCategory} k="category" sort={sort} onSort={onSort} /></th>
                  <th className="px-2 py-2"><SortHead label={t.booking.colSlot} k="slot" sort={sort} onSort={onSort} /></th>
                  <th className="px-2 py-2"><SortHead label={t.booking.colTechnician} k="technician" sort={sort} onSort={onSort} /></th>
                  <th className="px-2 py-2"><SortHead label={t.booking.colStatus} k="status" sort={sort} onSort={onSort} /></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => {
                  const bld = data.buildings.find((x) => x.id === b.buildingId);
                  return (
                    <tr key={b.id} onClick={() => setOpenId(b.id)} className="row-hover cursor-pointer border-b border-border/50 last:border-0" data-testid={`row-booking-${b.id}`}>
                      <td className="px-4 py-2 font-mono text-[11.5px] text-primary">{b.id}</td>
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-1.5"><Building2 className="size-3.5 text-muted-foreground" />{bld?.name}</div>
                      </td>
                      <td className="px-2 py-2">{t.category[b.category]}</td>
                      <td className="px-2 py-2 tnum">{date(b.slotDate, 'short')} · {t.slotPeriod[b.slotPeriod]}</td>
                      <td className="px-2 py-2">{data.technicians.find((x) => x.id === b.technicianId)?.name}</td>
                      <td className="px-2 py-2"><BookingBadge status={b.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <BookingDrawer
        bookingId={openId}
        onClose={() => {
          setOpenId(null);
          if (search) navigate('/booking', { replace: true });
        }}
      />
    </div>
  );
}
