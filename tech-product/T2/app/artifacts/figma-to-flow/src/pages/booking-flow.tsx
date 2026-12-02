import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearch } from "wouter";
import {
  AlertCircle, ArrowLeft, ArrowRight, Building2, CalendarPlus, Camera, CheckCircle2, ChevronRight, Inbox, MapPin, Pencil, RotateCcw, Search, Truck, Wrench, X, Save,
} from "lucide-react";
import { useI18n, type TKey } from "@/i18n";
import {
  useStore, allSlots, takenSlots, nearestAvailable, nextReference, technicianFor, saveBooking, cancelBooking, moveBooking,
  buildingById, slotKey, SLOT_DAYS, updateScreen, setFlowVersion,
} from "@/store/store";
import { buildings } from "@/data/seed";
import type { BookingStatus, Category, Half, Screen } from "@/data/types";
import { FixFrame, fixColors } from "@/components/fix-frame";
import { Badge2, EmptyState, Field, GateButton, Mono, PageHeader, Panel, SortTh, Th, useCan, useSort } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { brand } from "@/config/brand";
import { nowIso } from "@/lib/clock";

const CATEGORIES: Category[] = ["heating", "electrical", "plumbing", "lifts", "locks", "ventilation"];
const STATUSES: BookingStatus[] = ["received", "scheduled", "on_the_way", "on_site", "completed", "cancelled"];
const MAX_BYTES = 5 * 1024 * 1024;
const MIN_DESC = 15;
type Photo = { id: string; name: string; url: string };

function icsFor(ref: string, buildingName: string, address: string, tech: string, date: string, half: Half, summary: string) {
  const d = date.replace(/-/g, "");
  const [s, e] = half === "am" ? ["080000", "120000"] : ["133000", "173000"];
  const stamp = nowIso().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const esc = (v: string) => v.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${brand.companyName}//${brand.designFile.productName}//EN`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:${ref}@${brand.emailDomain}`, `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Europe/Paris:${d}T${s}`, `DTEND;TZID=Europe/Paris:${d}T${e}`,
    `SUMMARY:${esc(`${ref} · ${summary} · ${buildingName}`)}`, `LOCATION:${esc(address)}`, `DESCRIPTION:${esc(`${tech} · ${ref}`)}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function BookingFlow() {
  const { t } = useI18n();
  const search = useSearch();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const [openRef, setOpenRef] = useState<string | null>(null);
  const preselect = params.get("site");
  useEffect(() => { const o = params.get("open"); if (o) setOpenRef(o); }, [params]);

  return (
    <div>
      <PageHeader eyebrow={brand.designFile.productName} title={t("flow.title")} subtitle={t("flow.subtitle", { product: brand.designFile.productName })} />
      <div className="grid gap-4 xl:grid-cols-[400px_1fr]">
        <Prototype key={preselect ?? "none"} preselect={preselect} />
        <div className="min-w-0 space-y-4">
          <BookingsTable onOpen={setOpenRef} />
          <FlowScreens />
        </div>
      </div>
      <BookingDrawer refId={openRef} onClose={() => setOpenRef(null)} />
    </div>
  );
}

/* ------------------------------------------------------------------ prototype */

function Prototype({ preselect }: { preselect: string | null }) {
  const { t, slot: fmtSlot, dayShort } = useI18n();
  const { toast } = useToast();
  const screens = useStore((s) => s.screens);
  useStore((s) => s.bookings);
  const [step, setStep] = useState(1);
  const [q, setQ] = useState("");
  const [buildingId, setBuildingId] = useState<string | null>(preselect && buildingById(preselect) ? preselect : null);
  const [category, setCategory] = useState<Category | null>(null);
  const [desc, setDesc] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoErrors, setPhotoErrors] = useState<string[]>([]);
  const [slot, setSlot] = useState<string | null>(null);
  const [unavail, setUnavail] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState<{ ref: string; tech: string } | null>(null);
  const [savedRef, setSavedRef] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const copy = (n: number) => screens.find((s) => s.order === n)?.copy ?? t(`screen.s${n}` as TKey);
  const list = buildings.filter((b) => `${b.name} ${b.site}`.toLowerCase().includes(q.toLowerCase().trim()));
  const taken = takenSlots();
  const building = buildingId ? buildingById(buildingId) : undefined;

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const errs: string[] = [];
    const next = [...photos];
    Array.from(files).forEach((f) => {
      if (!f.type.startsWith("image/")) { errs.push(t("flow.s2.errType", { name: f.name })); return; }
      if (f.size > MAX_BYTES) { errs.push(t("flow.s2.errSize", { name: f.name, size: (f.size / 1024 / 1024).toFixed(1) })); return; }
      if (next.length >= 3) { errs.push(t("flow.s2.errMax", { name: f.name })); return; }
      next.push({ id: `${f.name}-${f.size}-${Math.random().toString(36).slice(2, 7)}`, name: f.name, url: URL.createObjectURL(f) });
    });
    setPhotos(next);
    setPhotoErrors(errs);
    if (fileRef.current) fileRef.current.value = "";
  };
  const removePhoto = (id: string) => {
    const p = photos.find((x) => x.id === id); if (p) URL.revokeObjectURL(p.url);
    setPhotos(photos.filter((x) => x.id !== id)); setPhotoErrors([]);
  };

  const next = () => {
    const e: Record<string, string> = {};
    if (step === 1 && !buildingId) e.site = t("flow.s1.err");
    if (step === 2) {
      if (!category) e.category = t("flow.s2.errCategory");
      if (desc.trim().length < MIN_DESC) e.desc = t("flow.s2.errDescription", { count: desc.trim().length });
    }
    if (step === 3 && (!slot || taken.has(slot))) e.slot = t("flow.s3.err");
    setErrors(e);
    if (Object.keys(e).length) return;
    if (step === 3 && category) setConfirmed({ ref: nextReference(), tech: technicianFor(category) });
    setStep(step + 1);
  };

  const pickSlot = (k: string) => {
    setErrors((e) => ({ ...e, slot: "" }));
    if (taken.has(k)) { setUnavail(k); setSlot(null); return; }
    setUnavail(null); setSlot(k);
  };
  const nearest = unavail ? nearestAvailable(unavail) : null;

  const restart = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setStep(1); setQ(""); setBuildingId(null); setCategory(null); setDesc(""); setPhotos([]); setPhotoErrors([]);
    setSlot(null); setUnavail(null); setErrors({}); setConfirmed(null); setSavedRef(null);
  };

  const save = () => {
    if (!building || !category || !slot) return;
    const [date, half] = slot.split(":") as [string, Half];
    const r = saveBooking({ buildingId: building.id, category, technician: technicianFor(category), date, half, description: desc.trim(), photos: photos.length });
    if (r.ok && r.id) {
      setSavedRef(r.id);
      setConfirmed({ ref: r.id, tech: technicianFor(category) });
      toast({ title: t("flow.saved", { ref: r.id }), description: t("flow.savedBody", { tech: technicianFor(category), slot: fmtSlot(slot) }) });
    } else if (!r.ok) toast({ title: t("err.generic"), description: t(r.error), variant: "destructive" });
  };

  const addCal = () => {
    if (!confirmed || !building || !slot || !category) return;
    const [date, half] = slot.split(":") as [string, Half];
    download(`${confirmed.ref}.ics`, icsFor(confirmed.ref, building.name, building.address, confirmed.tech, date, half, t(`cat.${category}` as TKey)), "text/calendar;charset=utf-8");
    toast({ title: t("flow.s4.calendarDone"), description: `${confirmed.ref}.ics` });
  };

  const P = fixColors.primary, A = fixColors.accent;
  const err = (m?: string) => m ? <p role="alert" className="mt-2 flex items-start gap-1.5 rounded-xl bg-[#fdecea] px-3 py-2 text-[12px] font-medium text-[#a12a1f] fade-up"><AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />{m}</p> : null;

  return (
    <div className="xl:sticky xl:top-[76px] xl:self-start">
      <div className="mb-3 flex items-center justify-center gap-1.5" data-testid="step-indicator">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="flex items-center gap-1.5">
            <span className={cn("grid h-6 w-6 place-items-center rounded-full text-[11px] font-semibold transition-all duration-300", n < step ? "bg-primary text-primary-foreground" : n === step ? "bg-accent text-accent-foreground ring-4 ring-accent/25" : "bg-muted text-muted-foreground")}>
              {n < step ? <CheckCircle2 className="h-3.5 w-3.5" /> : n}
            </span>
            <span className={cn("hidden text-[11px] font-medium 2xl:inline", n === step ? "text-foreground" : "text-muted-foreground")}>{t(`screen.s${n}` as TKey)}</span>
            {n < 4 && <span className={cn("h-px w-4 transition-colors", n < step ? "bg-primary" : "bg-border")} />}
          </div>
        ))}
      </div>
      <FixFrame step={step} title={copy(step)}>
        <div key={step} className="fade-up">
          {step === 1 && (
            <div>
              <div className="flex items-center gap-2 rounded-xl border border-[#dfe5e3] bg-white px-3 focus-within:border-[#0F5257]">
                <Search className="h-3.5 w-3.5 text-[#6b7b7a]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("flow.s1.search")} data-testid="input-building-search" className="h-9 w-full bg-transparent text-[13px] outline-none placeholder:text-[#8a9796]" />
              </div>
              <ul className="mt-3 max-h-[330px] space-y-1.5 overflow-y-auto pr-1">
                {list.map((b) => {
                  const sel = b.id === buildingId;
                  return (
                    <li key={b.id}>
                      <button type="button" onClick={() => { setBuildingId(b.id); setErrors({}); }} data-testid={`button-building-${b.id}`}
                        className="flex w-full items-center gap-3 rounded-2xl bg-white p-2.5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-all hover:-translate-y-px"
                        style={sel ? { boxShadow: `0 0 0 2px ${P}` } : undefined}>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl" style={{ background: sel ? P : `${P}14`, color: sel ? "#fff" : P }}><Building2 className="h-4 w-4" /></span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold">{b.name}</span><span className="block truncate text-[11px] text-[#6b7b7a]">{b.site} · {b.address}</span></span>
                        {sel && <CheckCircle2 className="h-4 w-4 pop-in" style={{ color: P }} />}
                      </button>
                    </li>
                  );
                })}
                {list.length === 0 && <li className="rounded-2xl border border-dashed border-[#c7d1cf] p-5 text-center text-[12px] text-[#6b7b7a]">{t("flow.s1.empty", { q })}</li>}
              </ul>
              {err(errors.site)}
            </div>
          )}
          {step === 2 && (
            <div className="space-y-3">
              <div>
                <div className="mb-1.5 text-[11.5px] font-semibold text-[#4a5a59]">{t("flow.s2.category")}</div>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((c) => (
                    <button key={c} type="button" onClick={() => { setCategory(c); setErrors((e) => ({ ...e, category: "" })); }} data-testid={`button-category-${c}`}
                      className="rounded-full border px-3 py-1 text-[12px] font-medium transition-all"
                      style={category === c ? { background: P, borderColor: P, color: "#fff" } : { background: "#fff", borderColor: "#dfe5e3" }}>{t(`cat.${c}` as TKey)}</button>
                  ))}
                </div>
                {err(errors.category)}
              </div>
              <div>
                <div className="mb-1.5 flex justify-between text-[11.5px] font-semibold text-[#4a5a59]"><span>{t("flow.s2.description")}</span><span className="font-normal tabular">{desc.trim().length}</span></div>
                <textarea value={desc} onChange={(e) => { setDesc(e.target.value); if (e.target.value.trim().length >= MIN_DESC) setErrors((x) => ({ ...x, desc: "" })); }} rows={3} placeholder={t("flow.s2.descriptionHint")} data-testid="input-description"
                  className="w-full resize-none rounded-xl border border-[#dfe5e3] bg-white p-2.5 text-[13px] outline-none focus:border-[#0F5257]" />
                {err(errors.desc)}
              </div>
              <div>
                <div className="mb-1.5 text-[11.5px] font-semibold text-[#4a5a59]">{t("flow.s2.photos", { count: photos.length })}</div>
                <div className="flex flex-wrap gap-2">
                  {photos.map((p) => (
                    <div key={p.id} className="group relative h-16 w-16 overflow-hidden rounded-xl pop-in" data-testid={`photo-${p.name}`}>
                      <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                      <button type="button" onClick={() => removePhoto(p.id)} aria-label={t("flow.s2.remove")} data-testid="button-remove-photo" className="absolute right-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-black/60 text-white"><X className="h-3 w-3" /></button>
                    </div>
                  ))}
                  <button type="button" onClick={() => fileRef.current?.click()} data-testid="button-add-photo"
                    className="grid h-16 w-16 place-items-center rounded-xl border-2 border-dashed text-[#6b7b7a] transition-colors hover:text-[#0F5257]" style={{ borderColor: "#c7d1cf" }}>
                    <span className="flex flex-col items-center gap-0.5 text-[9.5px] font-medium"><Camera className="h-4 w-4" />{t("flow.s2.addPhoto")}</span>
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} data-testid="input-photos" />
                </div>
                <p className="mt-1 text-[10.5px] text-[#6b7b7a]">{t("flow.s2.photoHint")}</p>
                {photoErrors.map((m, i) => <div key={i}>{err(m)}</div>)}
              </div>
            </div>
          )}
          {step === 3 && (
            <div>
              <div className="mb-2 text-[11.5px] font-semibold text-[#4a5a59]">{t("flow.s3.title")}</div>
              <div className="max-h-[330px] space-y-1 overflow-y-auto pr-1">
                {SLOT_DAYS().map((d) => (
                  <div key={d} className="grid grid-cols-[86px_1fr_1fr] items-center gap-1.5">
                    <span className="text-[11.5px] font-medium">{dayShort(d)}</span>
                    {(["am", "pm"] as Half[]).map((h) => {
                      const k = slotKey(d, h); const full = taken.has(k); const sel = slot === k;
                      return (
                        <button key={k} type="button" onClick={() => pickSlot(k)} data-testid={`button-slot-${k}`} aria-disabled={full}
                          className={cn("rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-all", full && "border-dashed text-[#9aa5a4] line-through decoration-[#c7d1cf]")}
                          style={sel ? { background: P, borderColor: P, color: "#fff" } : full ? { background: "#f0eeea", borderColor: "#d6d2ca" } : { background: "#fff", borderColor: "#dfe5e3" }}>
                          {t(`half.${h}` as TKey)}{full && <span className="ml-1 no-underline">· {t("flow.s3.full")}</span>}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
              {unavail && (
                <div className="mt-2 rounded-xl p-2.5 text-[12px] fade-up" style={{ background: `${A}26`, color: "#6a4310" }} role="alert">
                  <div className="font-medium">{t("flow.s3.unavailable", { slot: fmtSlot(unavail) })}</div>
                  {nearest && <button type="button" onClick={() => pickSlot(nearest)} data-testid="button-nearest-slot" className="mt-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold" style={{ background: P, color: "#fff" }}>{t("flow.s3.nearest", { slot: fmtSlot(nearest) })}</button>}
                </div>
              )}
              {err(errors.slot)}
            </div>
          )}
          {step === 4 && confirmed && building && slot && (
            <div className="space-y-3 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full pop-in" style={{ background: `${P}14` }}><CheckCircle2 className="h-8 w-8" style={{ color: P }} /></div>
              <div className="space-y-2 rounded-2xl bg-white p-4 text-left shadow-sm">
                <Row label={t("flow.s4.reference")}><span className="font-mono text-[15px] font-bold" data-testid="text-reference">{confirmed.ref}</span></Row>
                <Row label={t("flow.s4.technician")}><span className="font-semibold" data-testid="text-technician">{confirmed.tech}</span></Row>
                <Row label={t("flow.s4.when")}>{fmtSlot(slot)}</Row>
                <Row label={t("flow.s4.where")}>{building.name}</Row>
              </div>
              <button type="button" onClick={addCal} data-testid="button-add-calendar" className="flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-[13px] font-semibold transition-transform active:scale-[0.98]" style={{ background: A, color: P }}>
                <CalendarPlus className="h-4 w-4" />{t("flow.s4.calendar")}
              </button>
            </div>
          )}
        </div>
      </FixFrame>
      <div className="mt-3 flex items-center justify-between gap-2">
        {step > 1 && step < 4 ? (
          <Button variant="outline" size="sm" onClick={() => { setStep(step - 1); setErrors({}); }} data-testid="button-back"><ArrowLeft className="h-3.5 w-3.5" />{t("flow.back")}</Button>
        ) : step === 4 ? (
          <Button variant="outline" size="sm" onClick={restart} data-testid="button-restart"><RotateCcw className="h-3.5 w-3.5" />{t("flow.restart")}</Button>
        ) : <span />}
        {step < 4 ? (
          <Button size="sm" onClick={next} data-testid="button-continue">{step === 3 ? t("flow.confirm") : t("flow.continue")}<ArrowRight className="h-3.5 w-3.5" /></Button>
        ) : savedRef ? (
          <span className="flex items-center gap-1.5 text-[12px] font-medium text-emerald-800 pop-in" data-testid="text-saved"><CheckCircle2 className="h-4 w-4" />{t("flow.alreadySaved")}</span>
        ) : (
          <GateButton perm="booking.manage" size="sm" onClick={save} data-testid="button-save-booking"><Save className="h-3.5 w-3.5" />{t("flow.save")}</GateButton>
        )}
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex items-baseline justify-between gap-3 text-[12.5px]"><span className="text-[11px] uppercase tracking-wider text-[#6b7b7a]">{label}</span><span className="text-right">{children}</span></div>;
}

/* ------------------------------------------------------------------ bookings table */

function BookingsTable({ onOpen }: { onOpen: (id: string) => void }) {
  const { t, slot: fmtSlot } = useI18n();
  const bookings = useStore((s) => s.bookings);
  const [status, setStatus] = useState("all");
  const [site, setSite] = useState("all");
  const rows = useMemo(() => bookings.filter((b) => (status === "all" || b.status === status) && (site === "all" || buildingById(b.buildingId)?.site === site)), [bookings, status, site]);
  const sort = useSort(rows, "ref", {
    ref: (b) => b.id, site: (b) => buildingById(b.buildingId)?.name ?? "", category: (b) => t(`cat.${b.category}` as TKey),
    tech: (b) => b.technician, slot: (b) => slotKey(b.date, b.half), status: (b) => STATUSES.indexOf(b.status),
  });
  return (
    <Panel title={t("flow.bookings")} subtitle={t("flow.bookingsCount", { count: rows.length })} bodyClass="p-0"
      actions={
        <>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="h-8 w-[150px] text-[12px]" data-testid="filter-booking-status"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">{t("common.all")} · {t("common.status")}</SelectItem>{STATUSES.map((s) => <SelectItem key={s} value={s}>{t(`bstatus.${s}` as TKey)}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={site} onValueChange={setSite}>
            <SelectTrigger className="h-8 w-[150px] text-[12px]" data-testid="filter-booking-site"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">{t("common.all")} · {t("common.site")}</SelectItem>{brand.sites.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </>
      }>
      {rows.length === 0 ? (
        <EmptyState icon={<Inbox className="h-5 w-5" />} title={t("flow.bookingsEmpty")} action={<Button size="sm" variant="outline" onClick={() => { setStatus("all"); setSite("all"); }} data-testid="button-clear-booking-filters">{t("common.clear")}</Button>} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[12.5px]">
            <thead className="border-b bg-muted/40">
              <tr>
                <SortTh label={t("flow.col.ref")} k="ref" sort={sort} /><SortTh label={t("flow.col.site")} k="site" sort={sort} />
                <SortTh label={t("flow.col.category")} k="category" sort={sort} /><SortTh label={t("flow.col.technician")} k="tech" sort={sort} />
                <SortTh label={t("flow.col.slot")} k="slot" sort={sort} /><SortTh label={t("flow.col.status")} k="status" sort={sort} /><Th />
              </tr>
            </thead>
            <tbody>
              {sort.sorted.map((b, i) => {
                const bl = buildingById(b.buildingId);
                return (
                  <tr key={b.id} onClick={() => onOpen(b.id)} data-testid={`row-booking-${b.id}`} className="group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-accent/10 fade-up" style={{ animationDelay: `${i * 35}ms` }}>
                    <td className="px-3 py-2"><Mono className="font-semibold text-primary">{b.id}</Mono></td>
                    <td className="px-3 py-2"><div className="font-medium">{bl?.name}</div><div className="text-[11px] text-muted-foreground">{bl?.site}</div></td>
                    <td className="px-3 py-2">{t(`cat.${b.category}` as TKey)}</td>
                    <td className="px-3 py-2">{b.technician}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{fmtSlot(slotKey(b.date, b.half))}</td>
                    <td className="px-3 py-2"><Badge2 code={b.status} label={t(`bstatus.${b.status}` as TKey)} /></td>
                    <td className="px-2 py-2 text-right"><ChevronRight className="inline h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ booking drawer */

const TIMELINE: BookingStatus[] = ["received", "scheduled", "on_the_way", "on_site", "completed"];

function BookingDrawer({ refId, onClose }: { refId: string | null; onClose: () => void }) {
  const { t, slot: fmtSlot, dateTime } = useI18n();
  const { toast } = useToast();
  const bookings = useStore((s) => s.bookings);
  const b = bookings.find((x) => x.id === refId);
  const [mode, setMode] = useState<"none" | "cancel" | "move">("none");
  const [reason, setReason] = useState("");
  const [reasonErr, setReasonErr] = useState<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [moveErr, setMoveErr] = useState<string | null>(null);
  useEffect(() => { setMode("none"); setReason(""); setReasonErr(null); setTarget(null); setMoveErr(null); }, [refId]);
  const closed = b ? b.status === "cancelled" || b.status === "completed" : true;

  const doCancel = () => {
    if (!b) return;
    if (!reason.trim()) { setReasonErr(t("booking.cancelErr")); return; }
    const r = cancelBooking(b.id, reason);
    if (r.ok) { toast({ title: t("booking.cancelled", { ref: b.id }), description: reason.trim() }); setMode("none"); }
    else toast({ title: t("err.generic"), description: t(r.error), variant: "destructive" });
  };
  const doMove = () => {
    if (!b) return;
    if (!target) { setMoveErr(t("booking.moveErr")); return; }
    const r = moveBooking(b.id, target);
    if (r.ok) { toast({ title: t("booking.moved", { ref: b.id, slot: fmtSlot(target) }) }); setMode("none"); setTarget(null); }
    else setMoveErr(t(r.error));
  };

  const taken = b ? takenSlots(b.id) : new Set<string>();
  const idx = b ? TIMELINE.indexOf(b.status) : -1;
  const bl = b ? buildingById(b.buildingId) : undefined;

  return (
    <Sheet open={!!b} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-[500px]">
        {b && (
          <>
            <SheetHeader>
              <div className="flex items-center gap-2"><Mono className="text-[13px] font-semibold text-primary">{b.id}</Mono><Badge2 code={b.status} label={t(`bstatus.${b.status}` as TKey)} testId="status-booking" /></div>
              <SheetTitle>{bl?.name} · {t(`cat.${b.category}` as TKey)}</SheetTitle>
              <SheetDescription className="flex items-center gap-1"><MapPin className="h-3 w-3" />{bl?.address}</SheetDescription>
            </SheetHeader>
            <Tabs defaultValue="details" className="mt-4">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="details" data-testid="tab-details">{t("booking.details")}</TabsTrigger>
                <TabsTrigger value="tracking" data-testid="tab-tracking">{t("booking.tracking")}</TabsTrigger>
              </TabsList>
              <TabsContent value="details" className="fade-up">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border bg-muted/30 p-3 text-[12.5px]">
                  <Dt label={t("flow.col.technician")}>{b.technician}</Dt>
                  <Dt label={t("flow.col.slot")}>{fmtSlot(slotKey(b.date, b.half))}</Dt>
                  <Dt label={t("common.site")}>{bl?.site}</Dt>
                  <Dt label={t("booking.photos")}>{b.photos}</Dt>
                  <Dt label={t("booking.created")} wide>{dateTime(b.createdAt)}</Dt>
                  <Dt label={t("booking.description")} wide>{b.description}</Dt>
                  {b.cancelReason && <Dt label={t("field.cancelReason")} wide>{b.cancelReason}</Dt>}
                </dl>
                {closed ? (
                  <p className="mt-4 text-[12px] text-muted-foreground">{b.cancelReason ? t("booking.cancelledNote", { reason: b.cancelReason }) : t("booking.closedNote")}</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    <div className="flex gap-2">
                      <GateButton perm="booking.manage" size="sm" variant={mode === "move" ? "default" : "outline"} onClick={() => setMode(mode === "move" ? "none" : "move")} data-testid="button-move-booking"><Truck className="h-3.5 w-3.5" />{t("booking.move")}</GateButton>
                      <GateButton perm="booking.manage" size="sm" variant="outline" className="text-destructive" onClick={() => setMode(mode === "cancel" ? "none" : "cancel")} data-testid="button-cancel-booking"><X className="h-3.5 w-3.5" />{t("booking.cancel")}</GateButton>
                    </div>
                    {mode === "move" && (
                      <div className="rounded-lg border p-3 fade-up">
                        <div className="mb-2 text-[12px] font-semibold">{t("booking.moveTitle", { ref: b.id })}</div>
                        <div className="grid max-h-[240px] grid-cols-2 gap-1 overflow-y-auto">
                          {allSlots().map((k) => {
                            const full = taken.has(k); const cur = k === slotKey(b.date, b.half);
                            return (
                              <button key={k} type="button" disabled={full || cur} onClick={() => { setTarget(k); setMoveErr(null); }} data-testid={`button-move-slot-${k}`}
                                className={cn("rounded-md border px-2 py-1 text-left text-[11.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through", target === k ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/40")}>
                                {fmtSlot(k)}
                              </button>
                            );
                          })}
                        </div>
                        {moveErr && <p className="mt-2 text-[11.5px] font-medium text-destructive" role="alert">{moveErr}</p>}
                        <div className="mt-3 flex justify-end gap-2">
                          <Button size="sm" variant="ghost" onClick={() => setMode("none")}>{t("common.cancel")}</Button>
                          <GateButton perm="booking.manage" size="sm" onClick={doMove} data-testid="button-confirm-move">{t("booking.move")}</GateButton>
                        </div>
                      </div>
                    )}
                    {mode === "cancel" && (
                      <div className="rounded-lg border border-destructive/30 p-3 fade-up">
                        <Field label={t("booking.cancelReason")} error={reasonErr}>
                          <Textarea value={reason} onChange={(e) => { setReason(e.target.value); setReasonErr(null); }} placeholder={t("booking.cancelReasonHint")} rows={3} data-testid="input-cancel-reason" />
                        </Field>
                        <div className="mt-3 flex justify-end gap-2">
                          <Button size="sm" variant="ghost" onClick={() => setMode("none")}>{t("common.close")}</Button>
                          <GateButton perm="booking.manage" size="sm" variant="destructive" onClick={doCancel} data-testid="button-confirm-cancel">{t("booking.cancel")}</GateButton>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>
              <TabsContent value="tracking" className="fade-up">
                <div className="mb-3 grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3 text-[12.5px]">
                  <Dt label={t("flow.col.technician")}><span className="flex items-center gap-1.5"><Wrench className="h-3.5 w-3.5 text-muted-foreground" />{b.technician}</span></Dt>
                  <Dt label={t("booking.eta")}>{b.status === "cancelled" ? "—" : `${fmtSlot(slotKey(b.date, b.half))} · ${t(`half.${b.half}.window` as TKey)}`}</Dt>
                </div>
                <ol className="relative ml-2 space-y-4 border-l border-border pl-5">
                  {TIMELINE.map((s, i) => {
                    const done = b.status !== "cancelled" && i <= idx; const current = i === idx;
                    return (
                      <li key={s} className="relative fade-up" style={{ animationDelay: `${i * 60}ms` }} data-testid={`timeline-${s}`}>
                        <span className={cn("absolute -left-[27px] top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full ring-4 ring-card", done ? "bg-primary" : "bg-border", current && "bg-accent ring-accent/30")} />
                        <div className={cn("text-[12.5px] font-medium", done ? "text-foreground" : "text-muted-foreground")}>{t(`bstatus.${s}` as TKey)}</div>
                        {current && <div className="text-[11.5px] text-muted-foreground">{b.technician} · {t(`half.${b.half}.window` as TKey)}</div>}
                      </li>
                    );
                  })}
                  {b.status === "cancelled" && (
                    <li className="relative"><span className="absolute -left-[27px] top-0.5 h-3.5 w-3.5 rounded-full bg-destructive ring-4 ring-card" /><div className="text-[12.5px] font-medium text-destructive">{t("bstatus.cancelled")}</div><div className="text-[11.5px] text-muted-foreground">{b.cancelReason}</div></li>
                  )}
                </ol>
              </TabsContent>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Dt({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return <div className={wide ? "col-span-2" : ""}><dt className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</dt><dd className="mt-0.5">{children}</dd></div>;
}

/* ------------------------------------------------------------------ flow screens */

function FlowScreens() {
  const { t } = useI18n();
  const { toast } = useToast();
  const screens = useStore((s) => s.screens);
  const flowVersion = useStore((s) => s.flowVersion);
  const [editing, setEditing] = useState<Screen | null>(null);
  const [copy, setCopy] = useState("");
  const [notes, setNotes] = useState("");
  const [ver, setVer] = useState(flowVersion);
  const flowDeny = useCan("flow.edit");
  useEffect(() => setVer(flowVersion), [flowVersion]);
  const open = (s: Screen) => { setEditing(s); setCopy(s.copy); setNotes(s.notes); };
  const saveScreen = () => {
    if (!editing) return;
    const r = updateScreen(editing.id, { copy: copy.trim(), notes: notes.trim() });
    if (r.ok) { toast({ title: t("flow.screenSaved"), description: t(`screen.${editing.id}` as TKey) }); setEditing(null); }
    else toast({ title: t(r.error), variant: r.error === "common.noChanges" ? "default" : "destructive" });
  };
  const saveVer = () => {
    const r = setFlowVersion(ver);
    if (r.ok) toast({ title: t("flow.versionSaved", { v: ver.trim() }) });
    else toast({ title: t(r.error), variant: r.error === "common.noChanges" ? "default" : "destructive" });
  };
  return (
    <Panel title={t("flow.screens")} bodyClass="p-0"
      actions={
        <div className="flex items-center gap-1.5">
          <span className="text-[11.5px] text-muted-foreground">{t("flow.screensVersion")}</span>
          <Input disabled={!!flowDeny} value={ver} onChange={(e) => setVer(e.target.value)} className="h-8 w-[90px] font-mono text-[12px]" data-testid="input-flow-version" />
          <GateButton perm="flow.edit" size="sm" variant="outline" onClick={saveVer} data-testid="button-save-version">{t("common.save")}</GateButton>
        </div>
      }>
      <ul className="divide-y divide-border/70">
        {screens.map((s, i) => (
          <li key={s.id} className="flex items-center gap-3 px-4 py-2.5 fade-up" style={{ animationDelay: `${i * 40}ms` }}>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-[11px] font-bold text-white" style={{ background: fixColors.primary }}>{s.order}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium">{t(`screen.${s.id}` as TKey)} <span className="font-normal text-muted-foreground">· “{s.copy}”</span></div>
              <div className="truncate text-[11.5px] text-muted-foreground"><Mono>{s.figmaFrame}</Mono> · v{flowVersion} · {s.notes}</div>
            </div>
            <GateButton perm="flow.edit" size="sm" variant="ghost" onClick={() => open(s)} data-testid={`button-edit-screen-${s.id}`}><Pencil className="h-3.5 w-3.5" />{t("common.edit")}</GateButton>
          </li>
        ))}
      </ul>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("flow.screenEdit")} · {editing && t(`screen.${editing.id}` as TKey)}</DialogTitle>
            <DialogDescription><Mono>{editing?.figmaFrame}</Mono></DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Field label={t("field.copy")}><Input value={copy} onChange={(e) => setCopy(e.target.value)} data-testid="input-screen-copy" /></Field>
            <Field label={t("field.notes")}><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} data-testid="input-screen-notes" /></Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>{t("common.cancel")}</Button>
            <GateButton perm="flow.edit" onClick={saveScreen} data-testid="button-save-screen">{t("common.save")}</GateButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}


