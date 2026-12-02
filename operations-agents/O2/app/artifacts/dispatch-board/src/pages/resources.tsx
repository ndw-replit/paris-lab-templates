import { useEffect, useMemo, useState, type ReactElement } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, ArrowUpDown, Boxes, CalendarX2, Pencil, SearchX, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AREAS, ASSETS, EXTERNAL_OPTIONS, SKILLS, VEHICLES, type Area, type Crew, type Skill } from "@/data/seed";
import { JOB_MINUTES, endOf, evalJob } from "@/lib/checks";
import { formatDate, parseLocal, toMin } from "@/lib/clock";
import { createProposal, personById, useAppState, useApprovedWorld } from "@/store";
import { useT, type TKey } from "@/i18n/translations";
import { ConflictBadge, EmptyState, Gate, Mono, PageHeader, Panel, ProgressPill, ProposalStatusPill, SkillLabel, usePermission } from "@/components/kit";
import { cn } from "@/lib/utils";

type SortKey = "name" | "area" | "skill" | "vehicle" | "availability" | "load";
const TIMES = ["07:00", "07:30", "08:00", "08:30", "09:00", "15:00", "16:00", "16:30", "17:00", "17:30", "18:00"];
const NONE = "__none";

export default function Resources() {
  const t = useT();
  const search = useSearch();
  const [, setLoc] = useLocation();
  const { lang, date, crews, proposals } = useAppState();
  const world = useApprovedWorld();
  const { can, reason } = usePermission();
  const [area, setArea] = useState<"all" | Area>("all");
  const [missing, setMissing] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "name", dir: 1 });
  const [drawer, setDrawer] = useState<string | null>(null);
  const [editing, setEditing] = useState<Crew | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(search);
    const c = p.get("crew");
    const a = p.get("asset");
    if (c) setDrawer(c);
    else if (a) {
      const asset = ASSETS.find((x) => x.id === a);
      const crew = crews.find((x) => x.area === asset?.area);
      if (crew) setDrawer(crew.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const load = (c: Crew) => world.jobs.filter((j) => j.date === date && j.crewId === c.id).length;

  const rows = useMemo(() => {
    const r = crews.filter((c) => (area === "all" || c.area === area) && (!missing || !c.vehicleId));
    const val = (c: Crew): string | number =>
      sort.key === "name" ? c.name : sort.key === "area" ? c.area : sort.key === "skill" ? c.skill : sort.key === "vehicle" ? c.vehicleId ?? "" : sort.key === "availability" ? c.availFrom + c.availTo : load(c);
    return [...r].sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crews, area, missing, sort, world, date]);

  const canEditAny = can("draft_resource") || can("draft_vehicle");
  const editReason = reason("draft_resource");

  const Th = ({ k, children, className }: { k: SortKey; children: string; className?: string }) => (
    <th className={cn("px-3 py-2 font-semibold", className)}>
      <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => setSort({ key: k, dir: sort.key === k ? (sort.dir === 1 ? -1 : 1) : 1 })} data-testid={`sort-${k}`}>
        {children}
        {sort.key === k ? sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ArrowUpDown className="size-3 opacity-40" />}
      </button>
    </th>
  );

  const closeDrawer = () => {
    setDrawer(null);
    if (search) setLoc("/resources", { replace: true });
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      <PageHeader title={t("res.title")} subtitle={t("res.subtitle")} eyebrow={t("res.jobsOn", { date: formatDate(date, lang) })}>
        <Select value={area} onValueChange={(v) => setArea(v as "all" | Area)}>
          <SelectTrigger className="h-9 w-[170px] bg-card" data-testid="filter-res-area">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("ov.allAreas")}</SelectItem>
            {AREAS.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-[12.5px]">
          <Switch checked={missing} onCheckedChange={setMissing} data-testid="switch-missing-vehicle" />
          {t("res.missingVehicle")}
        </label>
      </PageHeader>

      <Panel className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={<SearchX className="size-5" />} title={t("res.empty")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[12.5px]">
              <thead className="bg-muted/50 text-left text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <Th k="name">{t("common.crew")}</Th>
                  <Th k="area">{t("common.area")}</Th>
                  <Th k="skill">{t("common.skill")}</Th>
                  <Th k="vehicle">{t("common.vehicle")}</Th>
                  <Th k="availability">{t("common.availability")}</Th>
                  <Th k="load">{t("res.load")}</Th>
                  <th className="px-3 py-2 font-semibold">{t("fx.open")}</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((c, i) => {
                  const pend = proposals.filter((p) => (p.targetCrewId === c.id || p.proposedCrewId === c.id) && (p.status === "draft" || p.status === "submitted"));
                  const n = load(c);
                  const pct = Math.round(((n * JOB_MINUTES) / (toMin(c.availTo) - toMin(c.availFrom))) * 100);
                  return (
                    <motion.tr
                      key={c.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                      onClick={() => setDrawer(c.id)}
                      className={cn("cursor-pointer border-t border-border/60 hover:bg-muted/40", !c.vehicleId && "bg-fail/[0.03]")}
                      data-testid={`row-crew-${c.id}`}
                    >
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-primary">{c.name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {c.lead} · {t("common.people", { n: c.headcount })}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">{c.area}</td>
                      <td className="px-3 py-2.5">
                        <SkillLabel skill={c.skill} />
                      </td>
                      <td className="px-3 py-2.5">
                        {c.vehicleId ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-[12px]">
                            <Truck className="size-3.5 text-muted-foreground" />
                            {c.vehicleId}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded bg-fail/10 px-1.5 py-0.5 text-[11px] font-semibold text-fail">{t("common.noVehicle")}</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[12px]">
                        {c.availFrom}–{c.availTo}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                            <div className="h-full bg-primary" style={{ width: `${Math.min(100, pct)}%` }} />
                          </div>
                          <span className="font-mono text-[11px] text-muted-foreground">{n}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {pend.length === 0 ? <span className="text-muted-foreground">—</span> : pend.map((p) => <ProposalStatusPill key={p.id} p={p} />)}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <Gate blocked={!canEditAny} reason={editReason}>
                          <Button size="sm" variant="outline" disabled={!canEditAny} onClick={() => setEditing(c)} data-testid={`button-edit-crew-${c.id}`}>
                            <Pencil />
                            {t("res.editRow")}
                          </Button>
                        </Gate>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <CrewDrawer crewId={drawer} onClose={closeDrawer} />
      {editing && <EditCrewDialog crew={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function EditCrewDialog({ crew, onClose }: { crew: Crew; onClose: () => void }) {
  const t = useT();
  const { can, reason } = usePermission();
  const world = useApprovedWorld();
  const { date } = useAppState();
  const [v, setV] = useState({ area: crew.area, skill: crew.skill, availFrom: crew.availFrom, availTo: crew.availTo, vehicle: crew.vehicleId ?? NONE });
  const canRes = can("draft_resource");
  const canVeh = can("draft_vehicle");

  const save = () => {
    const resChanged = v.area !== crew.area || v.skill !== crew.skill || v.availFrom !== crew.availFrom || v.availTo !== crew.availTo;
    const vehChanged = (v.vehicle === NONE ? null : v.vehicle) !== crew.vehicleId;
    const crewJobs = world.jobs.filter((j) => j.crewId === crew.id && j.date === date).map((j) => j.id);
    if (!(canRes && resChanged) && !(canVeh && vehChanged)) {
      toast.info(t("res.noChange"));
      return;
    }
    if (canRes && resChanged) {
      const p = createProposal({
        type: "resource",
        jobIds: crewJobs,
        conflicts: [],
        targetCrewId: crew.id,
        proposedCrewId: null,
        proposedVehicleId: null,
        dependencies: [],
        note: "",
        resourceChanges: { area: v.area, skill: v.skill, availFrom: v.availFrom, availTo: v.availTo },
      });
      toast.success(t("res.resourceCreated", { id: p.id, crew: crew.name }));
    }
    if (canVeh && vehChanged) {
      const vehicle = v.vehicle === NONE ? null : v.vehicle;
      const failing = crewJobs.filter((id) => {
        const j = world.jobs.find((x) => x.id === id)!;
        return evalJob(j, world).checks.vehicle.status !== "pass";
      });
      const p = createProposal({
        type: "vehicle",
        jobIds: crewJobs,
        conflicts: failing.length ? ["vehicle"] : [],
        targetCrewId: crew.id,
        proposedCrewId: null,
        proposedVehicleId: vehicle,
        dependencies: vehicle === "RENTAL-VAN" ? [{ optionId: "RENTAL-VAN", confirmed: false }] : [],
        note: "",
      });
      toast.success(t("res.vehicleCreated", { id: p.id, crew: crew.name }));
    }
    onClose();
  };

  const field = (label: string, enabled: boolean, why: string, node: ReactElement) => (
    <div className="space-y-1.5">
      <Label className="text-[12px]">{label}</Label>
      <Gate blocked={!enabled} reason={why} className="w-full">
        {node}
      </Gate>
    </div>
  );

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-primary">{t("res.editTitle", { crew: crew.name })}</DialogTitle>
          <DialogDescription>{t("res.editBody")}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {field(
            t("common.area"),
            canRes,
            reason("draft_resource"),
            <Select value={v.area} onValueChange={(x) => setV({ ...v, area: x as Area })} disabled={!canRes}>
              <SelectTrigger className="h-9 w-full bg-card" data-testid="select-edit-area">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AREAS.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>,
          )}
          {field(
            t("common.skill"),
            canRes,
            reason("draft_resource"),
            <Select value={v.skill} onValueChange={(x) => setV({ ...v, skill: x as Skill })} disabled={!canRes}>
              <SelectTrigger className="h-9 w-full bg-card" data-testid="select-edit-skill">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SKILLS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`skill.${s}` as TKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>,
          )}
          {(["availFrom", "availTo"] as const).map((k) =>
            field(
              k === "availFrom" ? t("field.availFrom") : t("field.availTo"),
              canRes,
              reason("draft_resource"),
              <Select key={k} value={v[k]} onValueChange={(x) => setV({ ...v, [k]: x })} disabled={!canRes}>
                <SelectTrigger className="h-9 w-full bg-card font-mono">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMES.map((x) => (
                    <SelectItem key={x} value={x}>
                      {x}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>,
            ),
          )}
          <div className="col-span-2">
            {field(
              t("common.vehicle"),
              canVeh,
              reason("draft_vehicle"),
              <Select value={v.vehicle} onValueChange={(x) => setV({ ...v, vehicle: x })} disabled={!canVeh}>
                <SelectTrigger className="h-9 w-full bg-card" data-testid="select-edit-vehicle">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t("common.noVehicle")}</SelectItem>
                  {VEHICLES.map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      {x.id} · {x.model}
                    </SelectItem>
                  ))}
                  {EXTERNAL_OPTIONS.filter((o) => o.kind === "vehicle").map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.id} · {t("common.external")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>,
            )}
          </div>
        </div>
        {(!canRes || !canVeh) && <p className="text-[11.5px] text-muted-foreground">{t("res.fieldsDisabled")}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={save} data-testid="button-save-crew-proposal">
            {t("pe.saveDraft")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CrewDrawer({ crewId, onClose }: { crewId: string | null; onClose: () => void }) {
  const t = useT();
  const { lang, date, proposals, crews } = useAppState();
  const world = useApprovedWorld();
  const crew = crews.find((c) => c.id === crewId);
  const jobs = crew ? world.jobs.filter((j) => j.date === date && j.crewId === crew.id).sort((a, b) => a.start.localeCompare(b.start)) : [];
  const assets = crew ? ASSETS.filter((a) => a.area === crew.area) : [];
  const related = crew ? proposals.filter((p) => p.targetCrewId === crew.id || p.proposedCrewId === crew.id || world.jobs.some((j) => j.crewId === crew.id && p.jobIds.includes(j.id))) : [];
  const today = parseLocal("2026-11-27");

  return (
    <Sheet open={!!crew} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto bg-background p-0 sm:max-w-[520px]">
        {crew && (
          <>
            <SheetHeader className="space-y-1 border-b border-border bg-card px-5 pb-4 pt-5 text-left">
              <SheetTitle className="text-lg text-primary">{crew.name}</SheetTitle>
              <SheetDescription className="text-[12.5px]">
                {crew.area} · <SkillLabel skill={crew.skill} /> · {crew.vehicleId ?? t("common.noVehicle")} · {crew.availFrom}–{crew.availTo}
              </SheetDescription>
              <div className="text-[12px] text-muted-foreground">
                {t("common.lead")}: {crew.lead} · {t("common.people", { n: crew.headcount })}
              </div>
            </SheetHeader>
            <div className="space-y-5 px-5 py-4">
              <section>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("res.timetable")} · {formatDate(date, lang)}
                </h3>
                {jobs.length === 0 ? (
                  <div className="rounded-md border border-dashed border-border bg-card px-3 py-5 text-center text-[12px] text-muted-foreground">
                    <CalendarX2 className="mx-auto mb-1 size-4" />
                    {t("res.noJobsDay", { date: formatDate(date, lang) })}
                  </div>
                ) : (
                  <ol className="relative space-y-2 border-l-2 border-primary/15 pl-4">
                    {jobs.map((j) => {
                      const ev = evalJob(j, world);
                      return (
                        <li key={j.id} className="relative">
                          <span className={cn("absolute -left-[21px] top-3 size-2.5 rounded-full ring-2 ring-background", ev.conflict ? "bg-fail" : "bg-primary")} />
                          <Link href={`/board?date=${j.date}&job=${j.id}`} className={cn("block rounded-md border bg-card px-3 py-2 hover:shadow-sm", ev.conflict ? "border-fail/40" : "border-border")}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[12px] font-semibold text-primary">
                                {j.start}–{endOf(j.start)} · {j.id}
                              </span>
                              {ev.conflict ? <ConflictBadge reason={ev.reason} /> : <ProgressPill value={j.progress} />}
                            </div>
                            <div className="truncate text-[12px] text-muted-foreground">{j.site}</div>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              <section>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("res.assets", { area: crew.area })}</h3>
                {assets.length === 0 ? (
                  <EmptyState icon={<Boxes className="size-5" />} title={t("res.noAssets")} />
                ) : (
                  assets.map((a) => {
                    const due = parseLocal(a.nextDue);
                    const overdue = due < today;
                    const days = Math.round((today.getTime() - due.getTime()) / 86400000);
                    return (
                      <div key={a.id} className={cn("rounded-md border bg-card px-3 py-2.5", overdue ? "border-fail/40" : "border-border")} data-testid={`asset-${a.id}`}>
                        <div className="flex items-center justify-between">
                          <span>
                            <Mono className="font-semibold text-primary">{a.id}</Mono> <span className="text-[12.5px] font-medium">{t(`assetType.${a.type}` as TKey)}</span>
                          </span>
                          <span className={cn("rounded px-1.5 py-0.5 text-[10.5px] font-semibold", overdue ? "bg-fail/10 text-fail" : "bg-pass/10 text-pass")}>
                            {overdue ? t("res.serviceOverdue", { n: days }) : t("res.serviceOk")}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-muted-foreground">{a.site}</div>
                        <div className="mt-1 flex gap-4 text-[11.5px]">
                          <span>
                            {t("res.lastService")}: <span className="font-medium">{formatDate(a.lastService, lang)}</span>
                          </span>
                          <span>
                            {t("res.nextDue")}: <span className={cn("font-medium", overdue && "text-fail")}>{formatDate(a.nextDue, lang)}</span>
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </section>

              <section>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("res.pending")}</h3>
                {related.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border bg-card px-3 py-3 text-center text-[12px] text-muted-foreground">{t("res.noPending")}</p>
                ) : (
                  <ul className="space-y-1.5">
                    {related.map((p) => (
                      <li key={p.id}>
                        <Link href={`/fixes?fix=${p.id}`} className="flex items-center gap-3 rounded-md border border-border bg-card px-3 py-2 hover:bg-muted/40">
                          <Mono className="font-semibold text-primary">{p.id}</Mono>
                          <span className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">
                            {t(`type.${p.type}` as TKey)} · {personById(p.createdBy).name}
                          </span>
                          <ProposalStatusPill p={p} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
