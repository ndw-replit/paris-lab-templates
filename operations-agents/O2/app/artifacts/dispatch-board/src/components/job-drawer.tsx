import { toast } from "sonner";
import { Link } from "wouter";
import { CalendarClock, MapPin, Truck, Users } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PROGRESS, type Progress } from "@/data/seed";
import { CHECK_ORDER, endOf, evalJob } from "@/lib/checks";
import { formatDate } from "@/lib/clock";
import { openProposalForJob, updateProgress, useAppState, useApprovedWorld } from "@/store";
import { useT, type TKey } from "@/i18n/translations";
import { CheckIcon, CheckPill, ConflictBadge, Gate, Mono, ProgressPill, ProposalStatusPill, SkillLabel, useExplain, usePermission } from "@/components/kit";
import { ProposalEditor } from "@/components/proposal-editor";
import { SuggestFixPanel } from "@/components/suggest-fix";
import { ProposalActionBar } from "@/components/proposal-actions";

export function JobDrawer({ jobId, onClose, tab, onTab }: { jobId: string | null; onClose: () => void; tab: string; onTab: (t: string) => void }) {
  const t = useT();
  const explain = useExplain();
  const { lang, proposals, crews } = useAppState();
  const world = useApprovedWorld();
  const { can, reason } = usePermission();
  const job = world.jobs.find((j) => j.id === jobId);
  const ev = job ? evalJob(job, world) : null;
  const crew = crews.find((c) => c.id === job?.crewId);
  const open = job ? openProposalForJob(proposals, job.id) : undefined;
  const history = job ? proposals.filter((p) => p.jobIds.includes(job.id) && p !== open) : [];

  return (
    <Sheet open={!!job} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto border-l border-border bg-background p-0 sm:max-w-[560px]">
        {job && ev && (
          <>
            <SheetHeader className="space-y-2 border-b border-border bg-card px-5 pb-4 pt-5 text-left">
              <div className="flex items-center gap-2">
                <Mono className="text-[13px] font-semibold text-primary">{job.id}</Mono>
                {ev.conflict ? <ConflictBadge reason={ev.reason} /> : <span className="rounded bg-pass/10 px-1.5 py-0.5 text-[10px] font-semibold text-pass">{t("common.clear")}</span>}
                <ProgressPill value={job.progress} />
              </div>
              <SheetTitle className="text-lg leading-tight text-primary">{job.site}</SheetTitle>
              <SheetDescription className="text-[12.5px]">{job.description}</SheetDescription>
            </SheetHeader>
            <Tabs value={tab} onValueChange={onTab} className="px-5 py-4">
              <TabsList className="mb-4 grid w-full grid-cols-3">
                <TabsTrigger value="job" data-testid="tab-job">
                  {t("drawer.tabJob")}
                </TabsTrigger>
                <TabsTrigger value="checks" data-testid="tab-checks">
                  {t("drawer.tabChecks")}
                  {ev.conflict && <span className="ml-1.5 size-1.5 rounded-full bg-fail" />}
                </TabsTrigger>
                <TabsTrigger value="fix" data-testid="tab-fix">
                  {t("drawer.tabFix")}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="job" className="space-y-4">
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-[12.5px]">
                  {[
                    [t("common.date"), formatDate(job.date, lang)],
                    [t("common.area"), job.area],
                    [t("common.skill"), <SkillLabel key="s" skill={job.skill} />],
                    [t("common.start") + " – " + t("common.end"), <Mono key="t">{`${job.start} – ${endOf(job.start)}`}</Mono>],
                    [t("common.crew"), job.crewId ?? <span className="text-fail">{t("common.unassigned")}</span>],
                    [t("common.vehicle"), job.vehicleId ?? crew?.vehicleId ?? <span className="text-fail">{t("common.noVehicle")}</span>],
                  ].map(([k, v], i) => (
                    <div key={i} className="bg-card px-3 py-2">
                      <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{k}</dt>
                      <dd className="mt-0.5 font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="space-y-1.5 rounded-lg border border-border bg-card p-3 text-[12.5px]">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 size-4 text-muted-foreground" />
                    <div>
                      <div className="font-medium">{job.site}</div>
                      <div className="text-muted-foreground">{job.address}</div>
                    </div>
                  </div>
                  {crew && (
                    <div className="flex items-center gap-2">
                      <Users className="size-4 text-muted-foreground" />
                      {crew.lead} · {t("common.people", { n: crew.headcount })}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <CalendarClock className="size-4 text-muted-foreground" />
                    {crew ? `${crew.availFrom}–${crew.availTo}` : "—"}
                  </div>
                  {(job.vehicleId || crew?.vehicleId) && (
                    <div className="flex items-center gap-2">
                      <Truck className="size-4 text-muted-foreground" />
                      {job.vehicleId ?? crew?.vehicleId}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
                  <div>
                    <div className="text-[12.5px] font-semibold text-primary">{t("drawer.progress")}</div>
                    <div className="text-[11.5px] text-muted-foreground">{t("action.update_progress")}</div>
                  </div>
                  <Gate blocked={!can("update_progress")} reason={reason("update_progress")}>
                    <Select
                      value={job.progress}
                      disabled={!can("update_progress")}
                      onValueChange={(v) => {
                        updateProgress(job.id, v as Progress);
                        toast.success(t("drawer.progressUpdated", { job: job.id, status: t(`progress.${v}` as TKey) }));
                      }}
                    >
                      <SelectTrigger className="h-9 w-[160px] bg-card" data-testid="select-progress">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PROGRESS.map((p) => (
                          <SelectItem key={p} value={p}>
                            {t(`progress.${p}` as TKey)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Gate>
                </div>
              </TabsContent>

              <TabsContent value="checks" className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("drawer.checksApproved")}</div>
                {CHECK_ORDER.map((k, i) => (
                  <div
                    key={k}
                    className="flex items-start gap-3 rounded-lg border border-border bg-card px-3 py-2.5 rise"
                    style={{ animationDelay: `${i * 50}ms` }}
                    data-testid={`check-${k}`}
                  >
                    <CheckIcon status={ev.checks[k].status} className="mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold">{t(`check.${k}` as TKey)}</span>
                        <CheckPill status={ev.checks[k].status} />
                      </div>
                      <p className="text-[12px] text-muted-foreground">{explain(ev.checks[k])}</p>
                    </div>
                  </div>
                ))}
                {!ev.conflict && <p className="pt-1 text-[12px] text-pass">{t("drawer.allPass")}</p>}
              </TabsContent>

              <TabsContent value="fix" className="space-y-4">
                {open ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between rounded-md border border-border bg-card px-3 py-2">
                      <div className="flex items-center gap-2 text-[12.5px]">
                        <span className="text-muted-foreground">{t("drawer.openProposal")}</span>
                        <Link href={`/fixes?fix=${open.id}`} className="font-mono font-semibold text-primary underline-offset-2 hover:underline">
                          {open.id}
                        </Link>
                        <ProposalStatusPill p={open} />
                      </div>
                      <ProposalActionBar p={open} compact />
                    </div>
                    <ProposalEditor key={open.id + open.updatedAt} job={job} proposal={open} />
                  </div>
                ) : (
                  <>
                    <p className="text-[12px] text-muted-foreground">{ev.conflict ? t("drawer.noProposal") : t("drawer.jobClear")}</p>
                    <ProposalEditor key={`new-${job.id}-${proposals.length}`} job={job} />
                  </>
                )}
                <SuggestFixPanel job={job} />
                {history.length > 0 && (
                  <div className="space-y-1.5">
                    {history.map((p) => (
                      <Link key={p.id} href={`/fixes?fix=${p.id}`} className="flex items-center justify-between rounded-md border border-border bg-card px-3 py-2 text-[12px] hover:bg-muted/50">
                        <Mono className="font-semibold text-primary">{p.id}</Mono>
                        <ProposalStatusPill p={p} />
                      </Link>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
