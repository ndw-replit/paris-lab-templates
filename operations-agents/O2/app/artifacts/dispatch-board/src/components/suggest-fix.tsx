import { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, RotateCcw, Save, Sparkles } from "lucide-react";
import { useSuggestFix, type SuggestFixInput, type SuggestFixResult } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EXTERNAL_OPTIONS, VEHICLES, type Job } from "@/data/seed";
import { CHECK_ORDER, REASON_ORDER, busySlots, endOf, evalJob, isExternal } from "@/lib/checks";
import { createProposal, editProposal, openProposalForJob, useAppState, useApprovedWorld } from "@/store";
import { translate, useT, type TKey } from "@/i18n/translations";
import { Gate, usePermission } from "@/components/kit";

const NONE = "__none";

export function SuggestFixPanel({ job }: { job: Job }) {
  const t = useT();
  const { lang, crews, proposals } = useAppState();
  const world = useApprovedWorld();
  const { can, reason } = usePermission();
  const m = useSuggestFix();
  const [result, setResult] = useState<SuggestFixResult | null>(null);
  const [form, setForm] = useState({ resolution: "", crew: NONE, vehicle: NONE, explanation: "" });

  const ev = evalJob(job, world);
  const allowed = can("suggest_fix");

  const buildInput = (): SuggestFixInput => {
    const crew = crews.find((c) => c.id === job.crewId);
    return {
      language: lang,
      job: {
        id: job.id,
        date: job.date,
        area: job.area,
        skill: job.skill,
        start: job.start,
        end: endOf(job.start),
        crewId: job.crewId,
        vehicleId: job.vehicleId ?? crew?.vehicleId ?? null,
      },
      failedChecks: CHECK_ORDER.filter((k) => ev.checks[k].status !== "pass").map((k) => ({
        check: k,
        detail: translate(lang, `ck.${ev.checks[k].code}` as TKey, ev.checks[k].params),
      })),
      crews: crews.map((c) => ({
        id: c.id,
        name: c.name,
        area: c.area,
        skill: c.skill,
        vehicleId: c.vehicleId,
        availability: `${c.availFrom}-${c.availTo}`,
        // The job being fixed is not an obstacle to itself.
        busySlots: busySlots(world, c.id, job.date).filter((s) => !s.endsWith(` ${job.id}`)),
      })),
      externalOptions: EXTERNAL_OPTIONS.map((o) => ({
        id: o.id,
        kind: o.kind,
        label: translate(lang, `ext.${o.id}.label` as TKey),
        condition: translate(lang, `ext.${o.id}.condition` as TKey),
      })),
    };
  };

  const run = () => {
    setResult(null);
    m.mutate(
      { data: buildInput() },
      {
        onSuccess: (r) => {
          setResult(r);
          setForm({ resolution: r.resolution, crew: r.proposedCrewId ?? NONE, vehicle: r.proposedVehicleId ?? NONE, explanation: r.explanation });
        },
      },
    );
  };

  const errMsg = (() => {
    const e = m.error as unknown as { data?: { error?: string } | null; message?: string } | null;
    return e?.data?.error ?? e?.message ?? "";
  })();

  const save = () => {
    if (!result) return;
    const asReassign = can("draft_reassignment");
    const crewId = asReassign && form.crew !== NONE ? form.crew : null;
    const vehicleId = form.vehicle !== NONE ? form.vehicle : null;
    const deps = [crewId, vehicleId].filter((x): x is string => isExternal(x)).map((id) => ({ optionId: id, confirmed: false }));
    const note = `${form.resolution}\n\n${form.explanation}`.trim();
    const conflicts = REASON_ORDER.filter((k) => ev.checks[k].status !== "pass");
    const type = asReassign ? "reassignment" : "vehicle";
    if (type === "vehicle" && !job.crewId) {
      toast.error(t("pe.fleetNoCrew"));
      return;
    }
    const existing = openProposalForJob(proposals, job.id);
    let id: string;
    if (existing && existing.type === type && existing.status !== "submitted" && can(type === "vehicle" ? "draft_vehicle" : "draft_reassignment")) {
      id = editProposal(existing.id, { proposedCrewId: crewId, proposedVehicleId: vehicleId, dependencies: deps, note }, true)!.id;
    } else {
      id = createProposal(
        {
          type,
          jobIds: type === "vehicle" ? world.jobs.filter((j) => j.date === job.date && j.crewId === job.crewId && evalJob(j, world).checks.vehicle.status !== "pass").map((j) => j.id).concat([]) : [job.id],
          conflicts,
          targetCrewId: type === "vehicle" ? job.crewId : null,
          proposedCrewId: crewId,
          proposedVehicleId: vehicleId,
          dependencies: deps,
          note,
        },
        true,
      ).id;
    }
    toast.success(t("ai.saved", { id }));
    setResult(null);
    m.reset();
  };

  return (
    <div className="relative overflow-hidden rounded-lg border border-primary/20 bg-primary text-primary-foreground" data-testid="panel-suggest-fix">
      <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full border border-accent/30" />
      <div className="pointer-events-none absolute -right-4 -top-4 size-20 rounded-full border border-accent/40" />
      <div className="relative space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-accent">
              <Sparkles className="size-4" />
              {t("ai.title")}
            </div>
            <p className="mt-0.5 max-w-sm text-[11.5px] text-primary-foreground/70">{t("ai.subtitle")}</p>
          </div>
          <Gate blocked={!allowed} reason={reason("suggest_fix")}>
            <Button
              size="sm"
              disabled={!allowed || m.isPending || !ev.conflict}
              onClick={run}
              className="border-accent bg-accent text-accent-foreground"
              data-testid="button-suggest-fix"
            >
              <Sparkles />
              {t("ai.run")}
            </Button>
          </Gate>
        </div>
        {!ev.conflict && <p className="text-[12px] text-primary-foreground/70">{t("ai.noConflict")}</p>}

        {m.isPending && (
          <div className="space-y-2 rounded-md bg-primary-foreground/5 p-3">
            <div className="flex items-center gap-2 text-[12px] text-accent">
              <span className="pulse-dot size-2 rounded-full bg-accent" />
              {t("ai.running")}
            </div>
            <Skeleton className="h-3 w-3/4 bg-primary-foreground/15" />
            <Skeleton className="h-3 w-full bg-primary-foreground/15" />
            <Skeleton className="h-3 w-2/3 bg-primary-foreground/15" />
          </div>
        )}

        {m.isError && (
          <div className="flex items-start justify-between gap-3 rounded-md border border-fail/60 bg-fail/20 p-3 text-[12.5px]" data-testid="error-suggest-fix">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div>
                <div className="font-semibold">{t("ai.error")}</div>
                <div className="text-primary-foreground/80">{errMsg}</div>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={run} className="border-primary-foreground/30 bg-transparent text-primary-foreground" data-testid="button-retry-suggest">
              <RotateCcw />
              {t("common.retry")}
            </Button>
          </div>
        )}

        {result && (
          <div className="space-y-3 rounded-md bg-card p-3 text-foreground rise" data-testid="result-suggest-fix">
            {!can("draft_reassignment") && <p className="text-[11.5px] text-muted-foreground">{t("ai.fleetNote")}</p>}
            <div className="space-y-1">
              <Label className="text-[12px]">{t("ai.resolution")}</Label>
              <Input value={form.resolution} onChange={(e) => setForm({ ...form, resolution: e.target.value })} className="h-9 bg-card text-[13px]" data-testid="input-ai-resolution" />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-[12px]">{t("pe.proposedCrew")}</Label>
                <Select value={form.crew} onValueChange={(v) => setForm({ ...form, crew: v })} disabled={!can("draft_reassignment")}>
                  <SelectTrigger className="h-9 bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>{t("common.keepCurrent")}</SelectItem>
                    {crews.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                    <SelectItem value="SUB-SE-PLUMB">SUB-SE-PLUMB</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[12px]">{t("pe.proposedVehicle")}</Label>
                <Select value={form.vehicle} onValueChange={(v) => setForm({ ...form, vehicle: v })}>
                  <SelectTrigger className="h-9 bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>{t("common.keepCurrent")}</SelectItem>
                    {VEHICLES.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.id}
                      </SelectItem>
                    ))}
                    <SelectItem value="RENTAL-VAN">RENTAL-VAN</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-[12px]">{t("ai.explanation")}</Label>
              <Textarea value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} rows={3} className="bg-card text-[13px]" data-testid="input-ai-explanation" />
            </div>
            <div className="space-y-1">
              <Label className="text-[12px]">{t("ai.dependencies")}</Label>
              {result.dependencies.length === 0 ? (
                <p className="text-[12px] text-muted-foreground">{t("ai.noDeps")}</p>
              ) : (
                <ul className="space-y-1">
                  {result.dependencies.map((d, i) => (
                    <li key={i} className="flex items-start gap-2 rounded border border-pending/30 bg-pending/5 px-2 py-1.5 text-[12px]">
                      <span className="mt-0.5 shrink-0 rounded bg-pending/15 px-1 text-[10px] font-semibold uppercase text-pending">{t("pe.unconfirmed")}</span>
                      {d}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="font-mono text-[10.5px] text-muted-foreground">{t("ai.model", { model: result.model })}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setResult(null)} data-testid="button-ai-discard">
                  {t("ai.discard")}
                </Button>
                <Button size="sm" onClick={save} data-testid="button-ai-save">
                  <Save />
                  {t("ai.saveDraft")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
