import type { Intent, Lead } from "@/store/types";

export const INTENT_POINTS: Record<Intent, number> = {
  requested_call: 100,
  visited_pricing: 60,
  webinar: 40,
  downloaded_audit_guide: 20,
};

export const INTENTS: Intent[] = ["requested_call", "visited_pricing", "webinar", "downloaded_audit_guide"];

export function sizePoints(pupils: number): number {
  return pupils / 100;
}

export function scoreLead(lead: Pick<Lead, "intent" | "pupils">) {
  const intent = INTENT_POINTS[lead.intent];
  const size = sizePoints(lead.pupils);
  return { intent, size, total: Math.round((intent + size) * 10) / 10 };
}

export interface RankedLead {
  lead: Lead;
  rank: number;
  intent: number;
  size: number;
  total: number;
}

export function rankLeads(leads: Lead[]): RankedLead[] {
  return leads
    .map((lead) => ({ lead, ...scoreLead(lead) }))
    .sort((a, b) => b.total - a.total || a.lead.id.localeCompare(b.lead.id))
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

export function topFive(leads: Lead[]): RankedLead[] {
  return rankLeads(leads).slice(0, 5);
}
