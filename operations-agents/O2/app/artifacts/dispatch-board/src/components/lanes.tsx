import { Truck } from "lucide-react";
import type { Proposal } from "@/data/seed";
import { applyProposal, evalJob, isExternal, type World } from "@/lib/checks";
import type { Lane, LaneCard } from "@/components/timeline";
import type { TFn, TKey } from "@/i18n/translations";

export const UNASSIGNED = "__unassigned";

function crewMeta(world: World, id: string, t: TFn) {
  const c = world.crews.find((x) => x.id === id);
  if (!c) return "";
  const v = c.vehicleId === "OWN" ? t("common.ownVehicle") : c.vehicleId ?? t("common.noVehicle");
  return `${c.area} · ${t(`skill.${c.skill}` as TKey)} · ${v}`;
}

export function crewLane(world: World, id: string, date: string, t: TFn, extra?: Partial<Lane>): Lane {
  const c = world.crews.find((x) => x.id === id);
  const cards: LaneCard[] = world.jobs.filter((j) => j.date === date && j.crewId === id).map((job) => ({ job, ev: evalJob(job, world) }));
  return {
    id,
    title: (
      <>
        <span>{c?.external ? id : c?.name ?? id}</span>
        {c?.external && <span className="rounded border border-accent bg-accent/20 px-1 text-[9.5px] font-semibold uppercase text-accent-foreground">{t("board.external")}</span>}
        {c && !c.vehicleId && <span className="size-1.5 rounded-full bg-fail" />}
      </>
    ),
    meta: crewMeta(world, id, t),
    warn: !!c && !c.vehicleId,
    droppable: true,
    cards,
    ...extra,
  };
}

export function unassignedLane(world: World, date: string, t: TFn): Lane {
  return {
    id: UNASSIGNED,
    title: <span className="text-fail">{t("board.unassignedLane")}</span>,
    meta: "",
    droppable: false,
    warn: true,
    cards: world.jobs.filter((j) => j.date === date && !j.crewId).map((job) => ({ job, ev: evalJob(job, world) })),
  };
}

export function boardLanes(world: World, date: string, proposals: Proposal[], t: TFn): Lane[] {
  const roster = world.crews.filter((c) => !c.external).map((c) => c.id);
  const externalsUsed = world.crews.filter((c) => c.external && world.jobs.some((j) => j.date === date && j.crewId === c.id)).map((c) => c.id);
  const open = proposals.filter((p) => p.status === "draft" || p.status === "submitted");
  const ghostTargets = new Set<string>();
  for (const p of open) if (p.type === "reassignment" && p.proposedCrewId && isExternal(p.proposedCrewId)) {
    if (world.jobs.some((j) => p.jobIds.includes(j.id) && j.date === date)) ghostTargets.add(p.proposedCrewId);
  }
  const ids = [...roster, ...externalsUsed, ...[...ghostTargets].filter((x) => !externalsUsed.includes(x))];
  const lanes = ids.map((id) => crewLane(world, id, date, t));
  lanes.push(unassignedLane(world, date, t));

  for (const p of open) {
    if (p.type === "reassignment" && p.proposedCrewId) {
      const after = applyProposal(world, p);
      for (const jid of p.jobIds) {
        const job = after.jobs.find((j) => j.id === jid);
        if (!job || job.date !== date) continue;
        const lane = lanes.find((l) => l.id === p.proposedCrewId);
        lane?.cards.push({ job, ev: evalJob(job, after), ghost: p });
      }
    }
    if (p.type === "vehicle" && p.targetCrewId) {
      const lane = lanes.find((l) => l.id === p.targetCrewId);
      if (lane)
        lane.tag = (
          <span className="mt-0.5 inline-flex w-fit items-center gap-1 rounded border border-dashed border-accent bg-accent/15 px-1 text-[10px] font-medium text-accent-foreground">
            <Truck className="size-3" />
            {t("board.pendingVehicle", { vehicle: p.proposedVehicleId ?? "", id: p.id })}
          </span>
        );
    }
  }
  return lanes;
}

export function compareLanes(base: World, p: Proposal, t: TFn): { before: Lane[]; after: Lane[]; date: string } {
  const after = applyProposal(base, p);
  const jobs = base.jobs.filter((j) => p.jobIds.includes(j.id));
  const date = jobs[0]?.date ?? "2026-11-28";
  const crewIds = new Set<string>();
  let unassigned = false;
  for (const id of p.jobIds) {
    const b = base.jobs.find((j) => j.id === id);
    const a = after.jobs.find((j) => j.id === id);
    if (b?.crewId) crewIds.add(b.crewId);
    else unassigned = true;
    if (a?.crewId) crewIds.add(a.crewId);
  }
  if (p.targetCrewId) crewIds.add(p.targetCrewId);
  const mk = (w: World) => {
    const ls = [...crewIds].map((id) => crewLane(w, id, date, t, { droppable: false }));
    if (unassigned) {
      const u = unassignedLane(w, date, t);
      u.cards = u.cards.filter((c) => p.jobIds.includes(c.job.id));
      ls.push(u);
    }
    for (const l of ls) for (const c of l.cards) c.dimmed = !p.jobIds.includes(c.job.id);
    return ls;
  };
  return { before: mk(base), after: mk(after), date };
}
