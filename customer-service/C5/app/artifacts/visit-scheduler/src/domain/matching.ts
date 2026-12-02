import type { DayKey, Proposal, Technician, VisitRequest, WindowKey } from './types';

/** Eligible = same area AND holds the skill. Nothing else. The area is never widened. */
export function eligibleTechs(req: VisitRequest, techs: Technician[]): Technician[] {
  return techs.filter((t) => t.area === req.area && t.skills.includes(req.skill));
}

export function isGap(req: VisitRequest, techs: Technician[]): boolean {
  return eligibleTechs(req, techs).length === 0;
}

/** Technicians who hold the skill but sit outside the request's area (never auto-suggested). */
export function outOfAreaHolders(req: VisitRequest, techs: Technician[]): Technician[] {
  return techs.filter((t) => t.area !== req.area && t.skills.includes(req.skill));
}

export type GapReason = { kind: 'missing_skill' | 'no_area'; skill: string; area: string };

export function gapReason(req: VisitRequest, techs: Technician[]): GapReason | null {
  if (!isGap(req, techs)) return null;
  const anyHolder = techs.some((t) => t.skills.includes(req.skill));
  return { kind: anyHolder ? 'no_area' : 'missing_skill', skill: req.skill, area: req.area };
}

export function windowOf(p: Proposal, req: VisitRequest): WindowKey {
  if (p.proposedTime) {
    const h = parseInt(p.proposedTime.slice(0, 2), 10);
    return h < 13 ? 'AM' : 'PM';
  }
  return req.window;
}

export interface CapacityInfo {
  tentative: boolean;
  count: number;
  date: string;
  window: WindowKey;
}

/** Same technician, same date, same window: 2+ jobs means every one is tentative. */
export function capacityMap(proposals: Proposal[], requests: VisitRequest[]): Map<string, CapacityInfo> {
  const reqById = new Map(requests.map((r) => [r.id, r]));
  const groups = new Map<string, Proposal[]>();
  for (const p of proposals) {
    const req = reqById.get(p.requestId);
    if (!req || !p.technicianId) continue;
    const key = `${p.technicianId}|${p.proposedDate}|${windowOf(p, req)}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const out = new Map<string, CapacityInfo>();
  for (const [key, list] of groups) {
    const [, date, window] = key.split('|');
    for (const p of list) out.set(p.id, { tentative: list.length > 1, count: list.length, date, window: window as WindowKey });
  }
  return out;
}

export function computeSequences(proposals: Proposal[], requests: VisitRequest[]): Map<string, number> {
  const reqById = new Map(requests.map((r) => [r.id, r]));
  const groups = new Map<string, Proposal[]>();
  for (const p of proposals) {
    const req = reqById.get(p.requestId)!;
    const key = `${p.technicianId ?? 'gap'}|${p.proposedDate}|${windowOf(p, req)}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const out = new Map<string, number>();
  for (const list of groups.values()) {
    list.sort((a, b) => a.requestId.localeCompare(b.requestId)).forEach((p, i) => out.set(p.id, i + 1));
  }
  return out;
}

export function matchingSummary(requests: VisitRequest[], techs: Technician[]) {
  const gaps = requests.filter((r) => isGap(r, techs));
  return { matched: requests.length - gaps.length, gaps: gaps.length, gapIds: gaps.map((g) => g.id) };
}

export function buildSeedProposals(
  requests: VisitRequest[],
  techs: Technician[],
  dayDates: Record<DayKey, string>,
  makerId: string,
  at: string,
): Proposal[] {
  const list: Proposal[] = requests.map((r) => ({
    id: `BP-${r.id}`,
    requestId: r.id,
    technicianId: eligibleTechs(r, techs)[0]?.id ?? null,
    manualChoice: false,
    proposedDate: dayDates[r.day],
    proposedTime: null,
    sequence: 1,
    status: 'Draft',
    createdBy: makerId,
    createdAt: at,
    lastEditedBy: makerId,
    lastEditedAt: at,
    submittedBy: null,
    submittedAt: null,
    decidedBy: null,
    decidedAt: null,
    rejectionReason: null,
    coverType: null,
    coverOption: null,
    crossAreaTechId: null,
    coverRequestText: '',
    coverNotes: '',
    customerUpdateText: '',
    reminderDraft: '',
    reminderPreparedAt: null,
    reminderPreparedBy: null,
    linkedOpsRequestIds: [],
    managerReview: null,
    aiModel: null,
  }));
  const seq = computeSequences(list, requests);
  return list.map((p) => ({ ...p, sequence: seq.get(p.id) ?? 1 }));
}

/** Recompute suggestions for Draft proposals without a manual choice. Never touches status. */
export function rerunMatching(proposals: Proposal[], requests: VisitRequest[], techs: Technician[]): Proposal[] {
  const reqById = new Map(requests.map((r) => [r.id, r]));
  return proposals.map((p) => {
    if (p.status !== 'Draft' || p.manualChoice) return p;
    const req = reqById.get(p.requestId)!;
    return { ...p, technicianId: eligibleTechs(req, techs)[0]?.id ?? null };
  });
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}
