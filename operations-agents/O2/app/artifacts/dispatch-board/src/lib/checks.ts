import { EXTERNAL_OPTIONS, type CheckName, type Crew, type Job, type Proposal } from "@/data/seed";
import { fromMin, toMin } from "@/lib/clock";

export const JOB_MINUTES = 90;
export const CHECK_ORDER: CheckName[] = ["area", "skill", "vehicle", "overlap"];
export const REASON_ORDER: CheckName[] = ["skill", "area", "vehicle", "overlap"];

export type CheckStatus = "pass" | "fail" | "pending";
export interface CheckResult {
  status: CheckStatus;
  code: string;
  params?: Record<string, string>;
}
export type JobChecks = Record<CheckName, CheckResult>;
export interface JobEval {
  checks: JobChecks;
  conflict: boolean;
  reason: CheckName | null;
}

export interface WorldCrew extends Crew {
  external?: boolean;
  pending?: boolean;
  vehiclePending?: boolean;
}
export interface World {
  jobs: Job[];
  crews: WorldCrew[];
  jobVehiclePending: Record<string, boolean>;
}

export const externalCrew = (pending: boolean): WorldCrew => {
  const opt = EXTERNAL_OPTIONS.find((o) => o.id === "SUB-SE-PLUMB")!;
  return {
    id: opt.id,
    name: opt.id,
    lead: "",
    headcount: 2,
    ...opt.crew!,
    external: true,
    pending,
  };
};

export function isExternal(id: string | null | undefined) {
  return !!id && EXTERNAL_OPTIONS.some((o) => o.id === id);
}

export function endOf(start: string) {
  return fromMin(toMin(start) + JOB_MINUTES);
}

export function buildWorld(jobs: Job[], crews: Crew[]): World {
  return {
    jobs,
    crews: [...crews.map((c) => ({ ...c })), externalCrew(false)],
    jobVehiclePending: {},
  };
}

const depConfirmed = (p: Proposal, optionId: string) => p.dependencies.find((d) => d.optionId === optionId)?.confirmed ?? false;

/** Returns a new world with the proposal applied (as a what-if), dependencies marked pending if unconfirmed. */
export function applyProposal(world: World, p: Proposal, onlyJobs?: string[]): World {
  const jobs = world.jobs.map((j) => ({ ...j }));
  const crews = world.crews.map((c) => ({ ...c }));
  const jobVehiclePending = { ...world.jobVehiclePending };
  const ids = onlyJobs ?? p.jobIds;
  if (p.type === "reassignment") {
    for (const j of jobs) {
      if (!ids.includes(j.id)) continue;
      if (p.proposedCrewId) j.crewId = p.proposedCrewId;
      if (p.proposedVehicleId) {
        j.vehicleId = p.proposedVehicleId;
        jobVehiclePending[j.id] = isExternal(p.proposedVehicleId) && !depConfirmed(p, p.proposedVehicleId);
      }
    }
    if (p.proposedCrewId && isExternal(p.proposedCrewId)) {
      const c = crews.find((x) => x.id === p.proposedCrewId);
      if (c) c.pending = !depConfirmed(p, p.proposedCrewId);
    }
  } else if (p.type === "vehicle" && p.targetCrewId) {
    const c = crews.find((x) => x.id === p.targetCrewId);
    if (c) {
      c.vehicleId = p.proposedVehicleId;
      c.vehiclePending = isExternal(p.proposedVehicleId) && !depConfirmed(p, p.proposedVehicleId!);
    }
  } else if (p.type === "resource" && p.targetCrewId) {
    const c = crews.find((x) => x.id === p.targetCrewId);
    if (c && p.resourceChanges) Object.assign(c, p.resourceChanges);
  }
  return { jobs, crews, jobVehiclePending };
}

export function checkJob(job: Job, world: World): JobChecks {
  const crew = job.crewId ? world.crews.find((c) => c.id === job.crewId) : undefined;
  if (!crew) {
    const covered = world.crews.some((c) => !c.external && c.area === job.area && c.skill === job.skill);
    const cov: CheckResult = covered
      ? { status: "fail", code: "noCrew" }
      : { status: "fail", code: "noCrewCovers", params: { area: job.area, skill: job.skill } };
    return {
      area: cov,
      skill: cov,
      vehicle: { status: "fail", code: "noCrew" },
      overlap: { status: "fail", code: "noCrew" },
    };
  }
  const pend = (r: CheckResult): CheckResult =>
    r.status === "pass" && crew.pending ? { status: "pending", code: "depPending", params: { option: crew.id } } : r;

  const area: CheckResult =
    crew.area === job.area
      ? pend({ status: "pass", code: "areaOk", params: { crew: crew.id, area: crew.area } })
      : { status: "fail", code: "areaMismatch", params: { crew: crew.id, crewArea: crew.area, area: job.area } };
  const skill: CheckResult =
    crew.skill === job.skill
      ? pend({ status: "pass", code: "skillOk", params: { crew: crew.id, skill: crew.skill } })
      : { status: "fail", code: "skillMismatch", params: { crew: crew.id, crewSkill: crew.skill, skill: job.skill } };

  let vehicle: CheckResult;
  const vId = job.vehicleId ?? crew.vehicleId;
  const vPending = job.vehicleId ? !!world.jobVehiclePending[job.id] : !!crew.vehiclePending;
  if (!vId) vehicle = { status: "fail", code: "vehicleMissing", params: { crew: crew.id } };
  else if (vPending) vehicle = { status: "pending", code: "vehiclePending", params: { vehicle: vId } };
  else vehicle = pend({ status: "pass", code: vId === "OWN" ? "vehicleOwn" : "vehicleOk", params: { vehicle: vId } });

  const s = toMin(job.start);
  const e = s + JOB_MINUTES;
  let overlap: CheckResult;
  const clash = world.jobs.find(
    (o) => o.id !== job.id && o.crewId === crew.id && o.date === job.date && toMin(o.start) < e && toMin(o.start) + JOB_MINUTES > s,
  );
  if (clash) overlap = { status: "fail", code: "overlapWith", params: { crew: crew.id, job: clash.id, start: clash.start } };
  else if (s < toMin(crew.availFrom) || e > toMin(crew.availTo))
    overlap = { status: "fail", code: "outsideAvail", params: { crew: crew.id, from: crew.availFrom, to: crew.availTo } };
  else overlap = pend({ status: "pass", code: "overlapOk", params: { crew: crew.id, from: crew.availFrom, to: crew.availTo } });

  return { area, skill, vehicle, overlap };
}

export function evalJob(job: Job, world: World): JobEval {
  const checks = checkJob(job, world);
  const conflict = CHECK_ORDER.some((c) => checks[c].status !== "pass");
  let reason: CheckName | null = null;
  if (conflict) reason = job.crewId && world.crews.some((c) => c.id === job.crewId) ? REASON_ORDER.find((c) => checks[c].status !== "pass") ?? null : "skill";
  return { checks, conflict, reason };
}

export function evaluateDate(world: World, date: string): Record<string, JobEval> {
  const out: Record<string, JobEval> = {};
  for (const j of world.jobs) if (j.date === date) out[j.id] = evalJob(j, world);
  return out;
}

export interface ApprovalPlan {
  applicable: string[];
  blocked: { jobId: string; failing: CheckName[] }[];
  crewLevel: boolean;
}

export function approvalPlan(base: World, p: Proposal): ApprovalPlan {
  const after = applyProposal(base, p);
  const results = p.jobIds.map((id) => {
    const job = after.jobs.find((j) => j.id === id);
    if (!job) return { jobId: id, failing: CHECK_ORDER };
    const c = checkJob(job, after);
    return { jobId: id, failing: CHECK_ORDER.filter((k) => c[k].status !== "pass") };
  });
  const crewLevel = p.type !== "reassignment";
  if (crewLevel) {
    const ok = results.every((r) => r.failing.length === 0);
    return { applicable: ok ? p.jobIds : [], blocked: ok ? [] : results.map((r) => ({ ...r, failing: r.failing.length ? r.failing : [] })), crewLevel };
  }
  return { applicable: results.filter((r) => !r.failing.length).map((r) => r.jobId), blocked: results.filter((r) => r.failing.length), crewLevel };
}

export function busySlots(world: World, crewId: string, date: string): string[] {
  return world.jobs
    .filter((j) => j.crewId === crewId && j.date === date)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((j) => `${j.start}-${endOf(j.start)} ${j.id}`);
}
