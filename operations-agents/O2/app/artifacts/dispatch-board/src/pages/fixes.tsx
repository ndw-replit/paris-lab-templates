import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, ArrowUpDown, ClipboardList, Link2 } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EXTERNAL_OPTIONS, type Proposal } from "@/data/seed";
import { CHECK_ORDER, applyProposal, evalJob, type World } from "@/lib/checks";
import { formatDate, formatDateTime } from "@/lib/clock";
import { personById, useAppState, useApprovedWorld } from "@/store";
import { useT, type TKey } from "@/i18n/translations";
import { AiTag, DeadlineCell, EmptyState, Mono, PageHeader, Panel, ProposalStatusPill, SodNotice } from "@/components/kit";
import { ProposalActionBar } from "@/components/proposal-actions";
import { useProposalRules } from "@/components/proposal-rules";
import { Timeline } from "@/components/timeline";
import { compareLanes } from "@/components/lanes";
import { SuggestFixPanel } from "@/components/suggest-fix";
import { cn } from "@/lib/utils";

type Res = "resolves" | "unresolved" | "resolved" | "closed";
export function resolutionOf(p: Proposal, world: World): Res {
  if (p.status === "rejected") return "closed";
  if (p.status === "approved") return p.applied?.unresolved.length ? "unresolved" : "resolved";
  const after = applyProposal(world, p);
  const ok = p.jobIds.every((id) => {
    const j = after.jobs.find((x) => x.id === id);
    return j && !evalJob(j, after).conflict;
  });
  return ok ? "resolves" : "unresolved";
}

function ResolutionBadge({ r }: { r: Res }) {
  const t = useT();
  const map: Record<Res, [string, TKey]> = {
    resolves: ["text-pass bg-pass/10 border-pass/30", "fx.resolves"],
    resolved: ["text-white bg-pass border-pass", "fx.resolved"],
    unresolved: ["text-white bg-fail border-fail", "fx.unresolved"],
    closed: ["text-muted-foreground bg-muted border-border", "fx.closed"],
  };
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded border px-1.5 py-0.5 text-[10.5px] font-semibold", map[r][0])} data-testid={`resolution-${r}`}>
      <span className={cn("size-1.5 rounded-full", r === "unresolved" || r === "resolved" ? "bg-white" : r === "resolves" ? "bg-pass" : "bg-muted-foreground")} />
      {t(map[r][1])}
    </span>
  );
}

type Filter = "open" | "all" | "draft" | "submitted" | "approved" | "rejected";
type SortKey = "id" | "type" | "author" | "status" | "updated";

export default function Fixes() {
  const t = useT();
  const search = useSearch();
  const [, setLoc] = useLocation();
  const { lang, proposals } = useAppState();
  const world = useApprovedWorld();
  const [filter, setFilter] = useState<Filter>("open");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "id", dir: 1 });
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState("details");

  useEffect(() => {
    const p = new URLSearchParams(search);
    const s = p.get("status") as Filter | null;
    if (s) setFilter(s);
    const f = p.get("fix");
    if (f) {
      setOpenId(f);
      setTab("details");
      if (!s) setFilter("all");
    }
  }, [search]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { open: 0, all: proposals.length, draft: 0, submitted: 0, approved: 0, rejected: 0 };
    for (const p of proposals) {
      c[p.status]++;
      if (p.status === "draft" || p.status === "submitted") c.open++;
    }
    return c;
  }, [proposals]);

  const rows = useMemo(() => {
    const r = proposals.filter((p) => filter === "all" || (filter === "open" ? p.status === "draft" || p.status === "submitted" : p.status === filter));
    const val = (p: Proposal) =>
      sort.key === "id" ? Number(p.id.slice(4)) : sort.key === "type" ? p.type : sort.key === "author" ? personById(p.createdBy).name : sort.key === "status" ? p.status : p.updatedAt;
    return [...r].sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
  }, [proposals, filter, sort]);

  const Th = ({ k, children }: { k: SortKey; children: string }) => (
    <th className="px-3 py-2 font-semibold">
      <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => setSort({ key: k, dir: sort.key === k ? (sort.dir === 1 ? -1 : 1) : 1 })} data-testid={`sort-fix-${k}`}>
        {children}
        {sort.key === k ? sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ArrowUpDown className="size-3 opacity-40" />}
      </button>
    </th>
  );

  const proposedLabel = (p: Proposal) => {
    if (p.type === "resource" && p.resourceChanges) {
      const r = p.resourceChanges;
      return `${p.targetCrewId}: ${r.area} · ${t(`skill.${r.skill}` as TKey)} · ${r.availFrom}–${r.availTo}`;
    }
    const parts = [p.type === "vehicle" ? p.targetCrewId : p.proposedCrewId, p.proposedVehicleId].filter(Boolean);
    return parts.join(" · ") || "—";
  };

  const FILTERS: { v: Filter; l: string }[] = [
    { v: "open", l: t("fx.open") },
    { v: "submitted", l: t("status.submitted") },
    { v: "draft", l: t("status.draft") },
    { v: "approved", l: t("status.approved") },
    { v: "rejected", l: t("status.rejected") },
    { v: "all", l: t("common.all") },
  ];

  const selected = proposals.find((p) => p.id === openId);

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      <PageHeader title={t("fx.title")} subtitle={t("fx.subtitle")} />
      <ToggleGroup type="single" value={filter} onValueChange={(v) => v && setFilter(v as Filter)} className="w-fit flex-wrap justify-start rounded-md border border-border bg-card p-0.5">
        {FILTERS.map((f) => (
          <ToggleGroupItem key={f.v} value={f.v} className="h-8 gap-1.5 px-3 text-[12px] data-[state=on]:bg-primary data-[state=on]:text-primary-foreground" data-testid={`filter-fix-${f.v}`}>
            {f.l}
            <span className="font-mono text-[10.5px] opacity-70">{counts[f.v]}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <Panel className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={<ClipboardList className="size-5" />} title={t("fx.empty")} body={t("fx.emptyBody")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-[12.5px]">
              <thead className="bg-muted/50 text-left text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <Th k="id">{t("fx.id")}</Th>
                  <Th k="type">{t("fx.type")}</Th>
                  <th className="px-3 py-2 font-semibold">{t("fx.jobs")}</th>
                  <th className="px-3 py-2 font-semibold">{t("fx.conflict")}</th>
                  <th className="px-3 py-2 font-semibold">{t("fx.proposed")}</th>
                  <Th k="author">{t("fx.author")}</Th>
                  <th className="px-3 py-2 font-semibold">{t("fx.deadline")}</th>
                  <Th k="status">{t("common.status")}</Th>
                  <th className="px-3 py-2 font-semibold">{t("fx.resolution")}</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((p, i) => {
                  const res = resolutionOf(p, world);
                  return (
                    <motion.tr
                      key={p.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.035 }}
                      onClick={() => {
                        setOpenId(p.id);
                        setTab("details");
                      }}
                      className={cn("cursor-pointer border-t border-border/60 align-middle hover:bg-muted/40", res === "unresolved" && p.status === "approved" && "bg-fail/[0.05] shadow-[inset_3px_0_0_hsl(var(--fail))]")}
                      data-testid={`row-fix-${p.id}`}
                    >
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <Mono className="font-semibold text-primary">{p.id}</Mono>
                          {p.aiDrafted && <AiTag />}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[12px]">{t(`type.${p.type}` as TKey)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <Mono className="text-[11.5px]">{p.jobIds.join(", ") || "—"}</Mono>
                      </td>
                      <td className="px-3 py-2.5 text-[12px]">{p.conflicts.length ? p.conflicts.map((c) => t(`reason.${c}` as TKey)).join(", ") : "—"}</td>
                      <td className="max-w-[200px] truncate px-3 py-2.5 font-mono text-[11.5px]">{proposedLabel(p)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[12px]">{personById(p.createdBy).name}</td>
                      <td className="px-3 py-2.5">
                        <DeadlineCell deadline={p.deadline} lang={lang} closed={p.status === "approved" || p.status === "rejected"} />
                      </td>
                      <td className="px-3 py-2.5">
                        <ProposalStatusPill p={p} />
                      </td>
                      <td className="px-3 py-2.5">
                        <ResolutionBadge r={res} />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex justify-end">
                          <ProposalActionBar p={p} compact />
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Sheet
        open={!!selected}
        onOpenChange={(o) => {
          if (!o) {
            setOpenId(null);
            if (search.includes("fix=")) setLoc("/fixes", { replace: true });
          }
        }}
      >
        <SheetContent className="w-full overflow-y-auto bg-background p-0 sm:max-w-[680px]">
          {selected && <FixDetail p={selected} tab={tab} onTab={setTab} proposedLabel={proposedLabel(selected)} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function FixDetail({ p, tab, onTab, proposedLabel }: { p: Proposal; tab: string; onTab: (t: string) => void; proposedLabel: string }) {
  const t = useT();
  const { lang } = useAppState();
  const world = useApprovedWorld();
  const rules = useProposalRules(p);
  const res = resolutionOf(p, world);
  const cmp = useMemo(() => compareLanes(world, p, t), [world, p, t]);
  const after = useMemo(() => applyProposal(world, p), [world, p]);
  const conflictJob = world.jobs.find((j) => p.jobIds.includes(j.id) && evalJob(j, world).conflict);

  return (
    <>
      <SheetHeader className="space-y-2 border-b border-border bg-card px-5 pb-4 pt-5 text-left">
        <div className="flex flex-wrap items-center gap-2">
          <Mono className="text-[14px] font-semibold text-primary">{p.id}</Mono>
          <ProposalStatusPill p={p} />
          <ResolutionBadge r={res} />
          {p.aiDrafted && <AiTag />}
        </div>
        <SheetTitle className="text-lg text-primary">{t(`type.${p.type}` as TKey)}</SheetTitle>
        <SheetDescription className="font-mono text-[12px]">
          {p.jobIds.join(", ")} → {proposedLabel}
        </SheetDescription>
        <div className="pt-1">
          <ProposalActionBar p={p} />
        </div>
      </SheetHeader>
      <div className="space-y-3 px-5 pt-4">
        {rules.showSod && <SodNotice text={rules.sodText} />}
        {p.status === "approved" && p.applied && p.applied.unresolved.length > 0 && (
          <div className="rounded-md border border-fail bg-fail/10 px-3 py-2 text-[12.5px] font-medium text-fail">
            {t("status.approvedUnresolved")}: {p.applied.unresolved.join(", ")}
          </div>
        )}
      </div>
      <Tabs value={tab} onValueChange={onTab} className="px-5 py-4">
        <TabsList className="mb-4 grid w-full grid-cols-3">
          <TabsTrigger value="details" data-testid="tab-fix-details">
            {t("fx.details")}
          </TabsTrigger>
          <TabsTrigger value="compare" data-testid="tab-fix-compare">
            {t("fx.compare")}
          </TabsTrigger>
          <TabsTrigger value="ai" data-testid="tab-fix-ai">
            {t("ai.title")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-4">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-[12.5px]">
            {[
              [t("fx.createdBy"), `${personById(p.createdBy).name} · ${formatDateTime(p.createdAt, lang)}`],
              [t("fx.lastEditedBy"), `${personById(p.lastEditedBy).name} · ${formatDateTime(p.updatedAt, lang)}`],
              [t("fx.conflict"), p.conflicts.map((c) => t(`reason.${c}` as TKey)).join(", ") || "—"],
              [t("fx.deadline"), `${formatDate("2026-11-27", lang)} 18:00`],
            ].map(([k, v]) => (
              <div key={k} className="bg-card px-3 py-2">
                <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{k}</dt>
                <dd className="mt-0.5 font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          {p.rejectionReason && (
            <div className="rounded-md border border-fail/30 bg-fail/5 px-3 py-2 text-[12.5px]">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-fail">{t("fx.rejection")}</div>
              {p.rejectionReason}
            </div>
          )}
          {p.note && (
            <div className="whitespace-pre-line rounded-md border border-border bg-card px-3 py-2 text-[12.5px]">
              <div className="mb-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t("pe.note")}</div>
              {p.note}
            </div>
          )}
          <div>
            <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t("pe.dependencies")}</div>
            {p.dependencies.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">{t("pe.noDeps")}</p>
            ) : (
              p.dependencies.map((d) => {
                const o = EXTERNAL_OPTIONS.find((x) => x.id === d.optionId);
                return (
                  <div key={d.optionId} className="mb-1.5 flex items-center gap-2.5 rounded-md border border-border bg-card px-3 py-2 text-[12.5px]">
                    <Link2 className="size-4 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <Mono className="font-semibold">{d.optionId}</Mono>
                      <div className="text-[11.5px] text-muted-foreground">
                        {o ? `${t(`ext.${o.id}.label` as TKey)} — ${t(`ext.${o.id}.condition` as TKey)}` : null}
                      </div>
                    </div>
                    <span className={cn("rounded px-1.5 py-0.5 text-[10.5px] font-semibold", d.confirmed ? "bg-pass/10 text-pass" : "bg-pending/10 text-pending")}>
                      {d.confirmed ? t("pe.confirmed") : t("pe.unconfirmed")}
                    </span>
                  </div>
                );
              })
            )}
          </div>
          <div>
            <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t("pe.preview")}</div>
            <div className="overflow-hidden rounded-md border border-border">
              <table className="w-full text-[12px]">
                <thead className="bg-muted/50 text-left text-[10.5px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-1.5">{t("fx.jobs")}</th>
                    {CHECK_ORDER.map((k) => (
                      <th key={k} className="px-2 py-1.5">
                        {t(`check.${k}` as TKey)}
                      </th>
                    ))}
                    {p.applied && <th className="px-2 py-1.5">{t("fx.applied")}</th>}
                  </tr>
                </thead>
                <tbody>
                  {p.jobIds.map((id) => {
                    const j = after.jobs.find((x) => x.id === id);
                    const ev = j ? evalJob(j, after) : null;
                    return (
                      <tr key={id} className="border-t border-border/60 bg-card">
                        <td className="px-3 py-1.5 font-mono font-semibold text-primary">{id}</td>
                        {CHECK_ORDER.map((k) => (
                          <td key={k} className="px-2 py-1.5">
                            {ev && (
                              <span className={cn("text-[10.5px] font-semibold uppercase", ev.checks[k].status === "pass" ? "text-pass" : ev.checks[k].status === "pending" ? "text-pending" : "text-fail")}>
                                {t(`checkStatus.${ev.checks[k].status}` as TKey)}
                              </span>
                            )}
                          </td>
                        ))}
                        {p.applied && (
                          <td className="px-2 py-1.5">
                            {p.applied.applied.includes(id) ? <span className="text-pass">{t("fx.applied")}</span> : <span className="font-semibold text-fail">{t("fx.notApplied")}</span>}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="compare" className="space-y-4">
          <div className="text-[12px] text-muted-foreground">
            {t("fx.affectedCrews")} · {formatDate(cmp.date, lang)}
          </div>
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("fx.before")}</div>
            <div className="overflow-x-auto rounded-md border border-border bg-card">
              <Timeline lanes={cmp.before} compact labelWidth={150} />
            </div>
          </div>
          <div>
            <div className={cn("mb-1.5 text-[11px] font-semibold uppercase tracking-wider", res === "unresolved" ? "text-fail" : "text-pass")}>
              {t("fx.after", { id: p.id })}
            </div>
            <div className={cn("overflow-x-auto rounded-md border bg-card", res === "unresolved" ? "border-fail/50" : "border-pass/40")}>
              <Timeline lanes={cmp.after} compact labelWidth={150} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="ai" className="space-y-3">
          {conflictJob ? (
            <>
              <div className="text-[12px] text-muted-foreground">{t("fx.aiFor", { job: conflictJob.id })}</div>
              <SuggestFixPanel job={conflictJob} />
            </>
          ) : (
            <EmptyState title={t("ai.noConflict")} />
          )}
        </TabsContent>
      </Tabs>
    </>
  );
}
