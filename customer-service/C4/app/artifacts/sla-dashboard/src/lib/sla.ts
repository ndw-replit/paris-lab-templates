import type {
  EvidenceTicket,
  PlannerState,
  QueueMetric,
  QueueName,
  Risk,
  Ticket,
} from '@/types';

/** Fixed snapshot — SLA clocks do not tick. */
export const SNAPSHOT = new Date(2026, 10, 27, 9, 0, 0);
export const SNAPSHOT_LABEL = '27 Nov 2026 09:00';
export const AT_RISK_SHARE = 0.2;
export const STORM_MULTIPLIER = 3;

const r2 = (n: number) => Math.round(n * 1e6) / 1e6;

export const responseHeadroom = (q: QueueMetric) => r2(q.responseSla - q.avgResponse);
export const responseHeadroomPct = (q: QueueMetric) =>
  r2(((q.responseSla - q.avgResponse) / q.responseSla) * 100);
export const responseBreached = (q: QueueMetric) => q.avgResponse > q.responseSla;
export const resolutionOverrun = (q: QueueMetric) => r2(q.avgResolution - q.resolutionSla);
export const resolutionOverrunPct = (q: QueueMetric) =>
  r2(((q.avgResolution - q.resolutionSla) / q.resolutionSla) * 100);
export const resolutionBreached = (q: QueueMetric) => q.avgResolution > q.resolutionSla;

export function octoberKpis(queues: QueueMetric[]) {
  const byHours = [...queues].sort((a, b) => resolutionOverrun(b) - resolutionOverrun(a))[0];
  const byPct = [...queues].sort((a, b) => resolutionOverrunPct(b) - resolutionOverrunPct(a))[0];
  return {
    queues: queues.length,
    responseBreaches: queues.filter(responseBreached).length,
    resolutionBreaches: queues.filter(resolutionBreached).length,
    largestOverrun: byHours ? Math.max(resolutionOverrun(byHours), 0) : 0,
    largestOverrunQueue: byHours?.queue,
    largestPctQueue: byPct?.queue,
    largestPct: byPct ? resolutionOverrunPct(byPct) : 0,
  };
}

export function queueOf(queues: QueueMetric[], name: QueueName) {
  return queues.find((q) => q.queue === name)!;
}

export const hoursRemaining = (t: Ticket, q: QueueMetric) => r2(q.resolutionSla - t.ageHours);

export function riskFor(remaining: number, target: number): Risk {
  if (remaining < 0) return 'breached';
  if (remaining <= target * AT_RISK_SHARE) return 'at_risk';
  return 'on_track';
}

export interface TicketClock extends Ticket {
  target: number;
  remaining: number;
  risk: Risk;
}

export function ticketClocks(tickets: Ticket[], queues: QueueMetric[]): TicketClock[] {
  return tickets.map((t) => {
    const q = queueOf(queues, t.queue);
    const remaining = hoursRemaining(t, q);
    return { ...t, target: q.resolutionSla, remaining, risk: riskFor(remaining, q.resolutionSla) };
  });
}

export const urgencySort = (a: TicketClock, b: TicketClock) =>
  a.remaining / a.target - b.remaining / b.target;

export function currentKpis(clocks: TicketClock[]) {
  return {
    open: clocks.length,
    breached: clocks.filter((c) => c.risk === 'breached').length,
    atRisk: clocks.filter((c) => c.risk === 'at_risk').length,
    onTrack: clocks.filter((c) => c.risk === 'on_track').length,
  };
}

export type BucketKey = 'b0_4' | 'b4_24' | 'b24';
export const BUCKETS: BucketKey[] = ['b0_4', 'b4_24', 'b24'];
export function bucketOf(age: number): BucketKey {
  if (age <= 4) return 'b0_4';
  if (age <= 24) return 'b4_24';
  return 'b24';
}

export function workload(tickets: Ticket[]) {
  const map = new Map<string, Ticket[]>();
  tickets.forEach((t) => map.set(t.agent, [...(map.get(t.agent) ?? []), t]));
  return [...map.entries()].map(([agent, list]) => ({ agent, count: list.length, tickets: list }));
}

export function scenario(tickets: Ticket[], planner: PlannerState) {
  const baseline = tickets.filter((t) => t.queue === 'Emergency').length;
  const stormDemand = baseline * STORM_MULTIPLIER;
  const demand = planner.storm ? stormDemand : baseline;
  const additional = demand - baseline;
  const uncovered = Math.max(demand - planner.capacity, 0);
  return { baseline, stormDemand, demand, additional, uncovered, capacity: planner.capacity };
}

export function evidenceTickets(clocks: TicketClock[], queue: QueueName): EvidenceTicket[] {
  return clocks
    .filter((c) => c.queue === queue)
    .map((c) => ({ id: c.id, agent: c.agent, ageHours: c.ageHours, hoursRemaining: c.remaining, risk: c.risk }));
}
