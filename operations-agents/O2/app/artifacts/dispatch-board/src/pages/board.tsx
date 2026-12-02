import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { toast } from "sonner";
import { CalendarX2, FilterX, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AREAS, DATES, PROGRESS, SKILLS } from "@/data/seed";
import { REASON_ORDER, evalJob, isExternal } from "@/lib/checks";
import { formatDate } from "@/lib/clock";
import { createProposal, editProposal, setDate, useAppState, useApprovedWorld } from "@/store";
import { useT, type TKey } from "@/i18n/translations";
import { EmptyState, PageHeader, Panel, usePermission } from "@/components/kit";
import { Timeline } from "@/components/timeline";
import { UNASSIGNED, boardLanes } from "@/components/lanes";
import { JobDrawer } from "@/components/job-drawer";

const ALL = "all";

export default function Board() {
  const t = useT();
  const search = useSearch();
  const [, setLoc] = useLocation();
  const { lang, date, proposals, crews } = useAppState();
  const world = useApprovedWorld();
  const { me, can, reason } = usePermission();
  const params = useMemo(() => new URLSearchParams(search), [search]);

  const [f, setF] = useState({ area: ALL, skill: ALL, crew: ALL, status: ALL, reason: ALL });
  const [jobId, setJobId] = useState<string | null>(null);
  const [tab, setTab] = useState("job");

  useEffect(() => {
    const d = params.get("date");
    if (d && DATES.includes(d)) setDate(d);
    const r = params.get("reason");
    const a = params.get("area");
    if (r || a) setF((x) => ({ ...x, reason: r ?? ALL, area: a ?? ALL }));
    const j = params.get("job");
    if (j) {
      setJobId(j);
      const job = world.jobs.find((x) => x.id === j);
      setTab(job && evalJob(job, world).conflict ? "checks" : "job");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const lanes = useMemo(() => {
    const all = boardLanes(world, date, proposals, t);
    return all
      .filter((l) => l.id === UNASSIGNED || f.area === ALL || world.crews.find((c) => c.id === l.id)?.area === f.area)
      .filter((l) => f.crew === ALL || l.id === f.crew || (l.id === UNASSIGNED && l.cards.length > 0))
      .map((l) => ({
        ...l,
        cards: l.cards.filter(
          (c) =>
            (f.area === ALL || c.job.area === f.area) &&
            (f.skill === ALL || c.job.skill === f.skill) &&
            (f.status === ALL || c.job.progress === f.status) &&
            (f.reason === ALL || c.ev.reason === f.reason),
        ),
      }));
  }, [world, date, proposals, t, f]);

  const dayJobs = world.jobs.filter((j) => j.date === date);
  const shown = lanes.reduce((n, l) => n + l.cards.filter((c) => !c.ghost).length, 0);
  const filtersOn = Object.values(f).some((v) => v !== ALL);
  const canDrag = can("draft_reassignment");

  const onDrop = (id: string, laneId: string) => {
    if (!canDrag) return;
    const job = world.jobs.find((j) => j.id === id);
    if (!job) return;
    if (job.crewId === laneId) {
      toast.info(t("board.sameCrew", { job: id, crew: laneId }));
      return;
    }
    // Re-dragging updates your own roster-crew draft for this job; any other draft (e.g. a subcontractor proposal) is kept as an alternative.
    const existing = proposals.find(
      (p) =>
        p.type === "reassignment" &&
        p.jobIds.length === 1 &&
        p.jobIds[0] === id &&
        (p.status === "draft" || p.status === "rejected") &&
        p.createdBy === me.id &&
        !isExternal(p.proposedCrewId),
    );
    const blocking = proposals.find((p) => p.type === "reassignment" && p.jobIds.includes(id) && p.status === "submitted");
    if (blocking && !existing) {
      toast.warning(t("board.cantEdit", { id: blocking.id, status: t(`status.${blocking.status}` as TKey) }));
      return;
    }
    const ev = evalJob(job, world);
    if (existing) {
      editProposal(existing.id, { proposedCrewId: laneId, dependencies: existing.dependencies.filter((d) => d.optionId !== existing.proposedCrewId) });
      toast.success(t("board.draftUpdated", { id: existing.id, job: id, crew: laneId }));
    } else {
      const p = createProposal({
        type: "reassignment",
        jobIds: [id],
        conflicts: REASON_ORDER.filter((k) => ev.checks[k].status !== "pass"),
        targetCrewId: null,
        proposedCrewId: laneId,
        proposedVehicleId: null,
        dependencies: laneId === "SUB-SE-PLUMB" ? [{ optionId: laneId, confirmed: false }] : [],
        note: "",
      });
      toast.success(t("board.drafted", { id: p.id, job: id, crew: laneId }));
    }
  };

  const filterSelect = (key: keyof typeof f, label: string, options: { v: string; l: string }[], allLabel?: string) => (
    <Select value={f[key]} onValueChange={(v) => setF({ ...f, [key]: v })}>
      <SelectTrigger className="h-8 w-auto min-w-[120px] gap-1.5 bg-card text-[12px]" data-testid={`filter-${key}`}>
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel ?? t("common.all")}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.v} value={o.v}>
            {o.l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const closeDrawer = () => {
    setJobId(null);
    if (params.get("job")) setLoc("/board", { replace: true });
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      <PageHeader title={t("board.title")} subtitle={t("board.subtitle")} eyebrow={formatDate(date, lang)}>
        <ToggleGroup type="single" value={date} onValueChange={(v) => v && setDate(v)} className="rounded-md border border-border bg-card p-0.5">
          {DATES.map((d) => (
            <ToggleGroupItem key={d} value={d} className="h-8 px-2.5 text-[12px] data-[state=on]:bg-primary data-[state=on]:text-primary-foreground" data-testid={`toggle-board-date-${d}`}>
              {formatDate(d, lang)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2">
        {filterSelect("area", t("common.area"), AREAS.map((a) => ({ v: a, l: a })))}
        {filterSelect("skill", t("common.skill"), SKILLS.map((s) => ({ v: s, l: t(`skill.${s}` as TKey) })))}
        {filterSelect("crew", t("common.crew"), crews.map((c) => ({ v: c.id, l: c.name })))}
        {filterSelect("status", t("common.status"), PROGRESS.map((p) => ({ v: p, l: t(`progress.${p}` as TKey) })))}
        {filterSelect("reason", t("board.reasonFilter"), REASON_ORDER.map((r) => ({ v: r, l: t(`reason.${r}` as TKey) })), t("board.anyReason"))}
        {filtersOn && (
          <Button variant="ghost" size="sm" onClick={() => setF({ area: ALL, skill: ALL, crew: ALL, status: ALL, reason: ALL })} data-testid="button-clear-filters">
            <FilterX />
            {t("common.clearFilters")}
          </Button>
        )}
        <div className="ml-auto flex items-center gap-3 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-4 rounded-sm border border-primary/20 bg-card shadow-[inset_2px_0_0_hsl(var(--primary))]" />
            {t("board.legendClear")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-4 rounded-sm border border-fail/60 bg-fail/10 shadow-[inset_2px_0_0_hsl(var(--fail))]" />
            {t("board.legendConflict")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="ghost-stripes h-3 w-4 rounded-sm border border-dashed border-accent" />
            {t("board.legendGhost")}
          </span>
          <span className="font-mono">{t("common.results", { n: shown })}</span>
        </div>
      </div>

      <Panel className="overflow-hidden">
        {dayJobs.length === 0 ? (
          <EmptyState icon={<CalendarX2 className="size-5" />} title={t("board.emptyTitle", { date: formatDate(date, lang) })} body={t("board.emptyBody")} />
        ) : shown === 0 && filtersOn ? (
          <EmptyState
            icon={<SearchX className="size-5" />}
            title={t("board.noMatch")}
            action={
              <Button size="sm" variant="outline" onClick={() => setF({ area: ALL, skill: ALL, crew: ALL, status: ALL, reason: ALL })}>
                {t("common.clearFilters")}
              </Button>
            }
          />
        ) : (
          <div className="max-h-[calc(100dvh-250px)] overflow-auto">
            <Timeline
              lanes={lanes}
              canDrag={canDrag}
              dragDeniedReason={canDrag ? undefined : reason("draft_reassignment")}
              onDropJob={onDrop}
              onCardClick={(id) => {
                const job = world.jobs.find((j) => j.id === id);
                setJobId(id);
                setTab(job && evalJob(job, world).conflict ? "checks" : "job");
              }}
            />
          </div>
        )}
      </Panel>

      <JobDrawer jobId={jobId} onClose={closeDrawer} tab={tab} onTab={setTab} />
    </div>
  );
}
