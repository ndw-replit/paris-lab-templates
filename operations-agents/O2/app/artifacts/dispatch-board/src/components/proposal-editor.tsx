import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AREAS, EXTERNAL_OPTIONS, SKILLS, VEHICLES, type Area, type Dependency, type Job, type Proposal, type Skill } from "@/data/seed";
import { REASON_ORDER, applyProposal, evalJob, isExternal } from "@/lib/checks";
import { createProposal, editProposal, getState, personById, submitProposal, useAppState, useApprovedWorld, type ProposalDraft } from "@/store";
import { useT, type TKey } from "@/i18n/translations";
import { AiTag, CheckIcon, Gate, ProposalStatusPill, SodNotice, useExplain, usePermission } from "@/components/kit";
import { draftActionFor, useProposalRules } from "@/components/proposal-rules";
import { CHECK_ORDER } from "@/lib/checks";

const KEEP = "__keep";
const TIMES = ["07:00", "07:30", "08:00", "08:30", "09:00", "15:00", "16:00", "16:30", "17:00", "17:30", "18:00"];

export function ProposalEditor({ job, proposal, onDone }: { job?: Job; proposal?: Proposal; onDone?: () => void }) {
  const t = useT();
  const explain = useExplain();
  const { can, reason } = usePermission();
  const world = useApprovedWorld();
  const { crews } = useAppState();

  const type: Proposal["type"] = proposal?.type ?? (can("draft_reassignment") ? "reassignment" : can("draft_vehicle") ? "vehicle" : "reassignment");
  const action = draftActionFor(type);
  const editableStatus = !proposal || proposal.status === "draft" || proposal.status === "rejected";
  const allowed = can(action) && editableStatus;
  const lockReason = !can(action) ? reason(action) : !editableStatus ? t("perm.notEditable") : "";

  const targetCrewId = proposal?.targetCrewId ?? (type !== "reassignment" ? job?.crewId ?? null : null);
  const targetCrew = crews.find((c) => c.id === targetCrewId);

  const [crewSel, setCrewSel] = useState<string>(proposal?.proposedCrewId ?? KEEP);
  const [vehSel, setVehSel] = useState<string>(proposal?.proposedVehicleId ?? KEEP);
  const [deps, setDeps] = useState<Dependency[]>(proposal?.dependencies ?? []);
  const [note, setNote] = useState(proposal?.note ?? "");
  const [rc, setRc] = useState<{ area: Area; skill: Skill; availFrom: string; availTo: string }>(() => ({
    area: proposal?.resourceChanges?.area ?? targetCrew?.area ?? "Lyon",
    skill: proposal?.resourceChanges?.skill ?? targetCrew?.skill ?? "HVAC",
    availFrom: proposal?.resourceChanges?.availFrom ?? targetCrew?.availFrom ?? "08:00",
    availTo: proposal?.resourceChanges?.availTo ?? targetCrew?.availTo ?? "17:00",
  }));

  const proposedCrewId = crewSel === KEEP ? null : crewSel;
  const proposedVehicleId = vehSel === KEEP ? null : vehSel;

  const effectiveDeps: Dependency[] = useMemo(() => {
    const ids = [proposedCrewId, proposedVehicleId].filter((x): x is string => isExternal(x));
    return ids.map((id) => ({ optionId: id, confirmed: deps.find((d) => d.optionId === id)?.confirmed ?? false }));
  }, [proposedCrewId, proposedVehicleId, deps]);

  const jobIds = useMemo(() => {
    if (proposal) return proposal.jobIds;
    if (!job) return [];
    if (type === "vehicle" && job.crewId) {
      const ids = world.jobs
        .filter((j) => j.date === job.date && j.crewId === job.crewId)
        .filter((j) => j.id === job.id || evalJob(j, world).checks.vehicle.status !== "pass")
        .map((j) => j.id);
      return ids;
    }
    return [job.id];
  }, [proposal, job, type, world]);

  const conflicts = useMemo(() => {
    const set = new Set<string>();
    for (const id of jobIds) {
      const j = world.jobs.find((x) => x.id === id);
      if (!j) continue;
      const ev = evalJob(j, world);
      for (const k of REASON_ORDER) if (ev.checks[k].status !== "pass") set.add(k);
    }
    return REASON_ORDER.filter((k) => set.has(k));
  }, [jobIds, world]);

  const draft: ProposalDraft = {
    type,
    jobIds,
    conflicts: proposal?.conflicts?.length ? proposal.conflicts : conflicts,
    targetCrewId,
    proposedCrewId: type === "reassignment" ? proposedCrewId : null,
    proposedVehicleId: type === "resource" ? null : proposedVehicleId,
    dependencies: effectiveDeps,
    note,
    ...(type === "resource" ? { resourceChanges: rc } : {}),
  };

  const preview = useMemo(() => {
    const p = { ...draft, id: "preview", aiDrafted: false, createdBy: "", lastEditedBy: "", createdAt: "", updatedAt: "", deadline: "", status: "draft" } as Proposal;
    const after = applyProposal(world, p);
    return jobIds.map((id) => {
      const j = after.jobs.find((x) => x.id === id);
      return j ? { job: j, ev: evalJob(j, after) } : null;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, JSON.stringify(draft)]);

  const hasChange = type === "resource" ? true : !!(draft.proposedCrewId || draft.proposedVehicleId);
  const rules = useProposalRules(proposal ?? ({ ...draft, id: "", status: "draft", createdBy: "", lastEditedBy: "" } as unknown as Proposal));

  const save = (andSubmit: boolean) => {
    if (!hasChange) {
      toast.error(t("pe.nothing"));
      return;
    }
    let id: string;
    if (proposal) {
      const p = editProposal(proposal.id, draft);
      id = p!.id;
      toast.success(t("pe.saved", { id }));
    } else {
      id = createProposal(draft).id;
      toast.success(t("pe.created", { id }));
    }
    if (andSubmit) {
      submitProposal(id);
      toast.success(t("pe.submitted", { id }));
    }
    onDone?.();
  };

  const rosterCrews = crews;
  const vehicleOptions = VEHICLES.map((v) => v.id);

  if (type === "vehicle" && !targetCrewId) {
    return <p className="rounded-md border border-dashed border-border p-3 text-[12.5px] text-muted-foreground">{t("pe.fleetNoCrew")}</p>;
  }

  return (
    <div className="space-y-4" data-testid="proposal-editor">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-primary">
          {proposal ? t("pe.editing", { id: proposal.id }) : t("pe.newTitle")}
          <span className="font-normal text-muted-foreground">· {t(`type.${type}` as TKey)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {proposal?.aiDrafted && <AiTag />}
          {proposal && <ProposalStatusPill p={proposal} />}
        </div>
      </div>
      {proposal && (
        <p className="-mt-2 text-[11.5px] text-muted-foreground">
          {t("pe.statusLine", { status: t(`status.${proposal.status}` as TKey), name: personById(proposal.lastEditedBy).name })}
        </p>
      )}
      {proposal?.status === "rejected" && proposal.rejectionReason && (
        <div className="rounded-md border border-fail/30 bg-fail/5 px-3 py-2 text-[12.5px]">
          <span className="font-semibold text-fail">{t("fx.rejection")}: </span>
          {proposal.rejectionReason}
        </div>
      )}

      {type !== "resource" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-[12px]">{type === "vehicle" ? t("common.crew") : t("pe.proposedCrew")}</Label>
            {type === "vehicle" ? (
              <Gate blocked reason={t("pe.fleetCrewLocked")} className="w-full">
                <Select value={targetCrewId ?? KEEP} disabled>
                  <SelectTrigger className="h-9 w-full bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={targetCrewId ?? KEEP}>{targetCrewId}</SelectItem>
                  </SelectContent>
                </Select>
              </Gate>
            ) : (
              <Select value={crewSel} onValueChange={setCrewSel} disabled={!allowed}>
                <SelectTrigger className="h-9 bg-card" data-testid="select-proposed-crew">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={KEEP}>{t("common.keepCurrent")}</SelectItem>
                  {rosterCrews.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} · {c.area} · {t(`skill.${c.skill}` as TKey)}
                    </SelectItem>
                  ))}
                  {EXTERNAL_OPTIONS.filter((o) => o.kind === "crew").map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.id} · {t("common.external")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">{type === "vehicle" && targetCrewId ? t("pe.vehicleFor", { crew: targetCrewId }) : t("pe.proposedVehicle")}</Label>
            <Select value={vehSel} onValueChange={setVehSel} disabled={!allowed}>
              <SelectTrigger className="h-9 bg-card" data-testid="select-proposed-vehicle">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={KEEP}>{t("common.keepCurrent")}</SelectItem>
                {vehicleOptions.map((v) => (
                  <SelectItem key={v} value={v}>
                    {v} · {crews.find((c) => c.vehicleId === v)?.name ?? "—"}
                  </SelectItem>
                ))}
                {EXTERNAL_OPTIONS.filter((o) => o.kind === "vehicle").map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.id} · {t("common.external")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {type === "resource" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-[12px]">{t("pe.area")}</Label>
            <Select value={rc.area} onValueChange={(v) => setRc({ ...rc, area: v as Area })} disabled={!allowed}>
              <SelectTrigger className="h-9 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AREAS.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">{t("pe.skill")}</Label>
            <Select value={rc.skill} onValueChange={(v) => setRc({ ...rc, skill: v as Skill })} disabled={!allowed}>
              <SelectTrigger className="h-9 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SKILLS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`skill.${s}` as TKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {(["availFrom", "availTo"] as const).map((k) => (
            <div key={k} className="space-y-1.5">
              <Label className="text-[12px]">{k === "availFrom" ? t("pe.from") : t("pe.to")}</Label>
              <Select value={rc[k]} onValueChange={(v) => setRc({ ...rc, [k]: v })} disabled={!allowed}>
                <SelectTrigger className="h-9 bg-card font-mono">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMES.map((x) => (
                    <SelectItem key={x} value={x}>
                      {x}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      )}

      {type !== "resource" && (
        <div className="space-y-1.5">
          <Label className="text-[12px]">{t("pe.dependencies")}</Label>
          {effectiveDeps.length === 0 ? (
            <p className="text-[12px] text-muted-foreground">{t("pe.noDeps")}</p>
          ) : (
            effectiveDeps.map((d) => {
              const opt = EXTERNAL_OPTIONS.find((o) => o.id === d.optionId)!;
              return (
                <label key={d.optionId} className="flex items-start gap-2.5 rounded-md border border-border bg-card px-3 py-2">
                  <Checkbox
                    checked={d.confirmed}
                    disabled={!allowed}
                    data-testid={`checkbox-dep-${d.optionId}`}
                    onCheckedChange={(v) => setDeps([...deps.filter((x) => x.optionId !== d.optionId), { optionId: d.optionId, confirmed: v === true }])}
                    className="mt-0.5"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-medium">
                      {opt.kind === "vehicle" ? t("pe.confirmVehicle") : t("pe.confirmCrew")} · <span className="font-mono">{opt.id}</span>
                    </span>
                    <span className="block text-[11.5px] text-muted-foreground">
                      {t(`ext.${opt.id}.label` as TKey)} — {t(`ext.${opt.id}.condition` as TKey)}
                    </span>
                  </span>
                  <span className={d.confirmed ? "text-[11px] font-semibold text-pass" : "text-[11px] font-semibold text-pending"}>
                    {d.confirmed ? t("pe.confirmed") : t("pe.unconfirmed")}
                  </span>
                </label>
              );
            })
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <Label className="text-[12px]">{t("pe.note")}</Label>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("pe.notePh")} disabled={!allowed} rows={3} className="bg-card text-[13px]" data-testid="input-note" />
      </div>

      <div className="rounded-md border border-border bg-background/60 p-3">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("pe.preview")}</div>
        <div className="space-y-2">
          {preview.map((r) =>
            r ? (
              <div key={r.job.id} className="rounded border border-border/70 bg-card px-2.5 py-2">
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-mono text-[12px] font-semibold text-primary">{r.job.id}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {r.job.crewId ?? t("common.unassigned")}
                    {r.job.vehicleId ? ` · ${r.job.vehicleId}` : ""}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                  {CHECK_ORDER.map((k) => (
                    <div key={k} className="flex items-start gap-1.5 text-[11.5px]">
                      <CheckIcon status={r.ev.checks[k].status} className="mt-px size-3.5 shrink-0" />
                      <span>
                        <span className="font-medium">{t(`check.${k}` as TKey)}</span>
                        <span className="text-muted-foreground"> · {explain(r.ev.checks[k])}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null,
          )}
        </div>
      </div>

      {rules.showSod && proposal && <SodNotice text={rules.sodText} />}

      <div className="flex flex-wrap justify-end gap-2">
        <Gate blocked={!allowed} reason={lockReason}>
          <Button variant="outline" size="sm" disabled={!allowed} onClick={() => save(false)} data-testid="button-save-draft">
            <Save />
            {t("pe.saveDraft")}
          </Button>
        </Gate>
        <Gate blocked={!allowed || !can("submit_change")} reason={lockReason || reason("submit_change")}>
          <Button size="sm" disabled={!allowed || !can("submit_change")} onClick={() => save(true)} data-testid="button-submit-proposal">
            <Send />
            {t("pe.submit")}
          </Button>
        </Gate>
      </div>
    </div>
  );
}

export function currentStateSnapshot() {
  return getState();
}
