import { differenceInCalendarDays, parseISO } from "date-fns";
import { HIRES, SITES, TODAY } from "@/data/seed";
import type { HireRecord, Plan, Site } from "@/state/types";

export const hireById = (id: string) => HIRES.find((h) => h.id === id);
export const gapsOf = (h: HireRecord) => ({ buddy: !h.buddy, safety: h.safety !== "done" });
export const hasGap = (h: HireRecord) => !h.buddy || h.safety !== "done";
export const daysUntil = (iso: string) => differenceInCalendarDays(parseISO(iso), parseISO(TODAY));
export const progressOf = (p: Plan) => p.tasks.filter((t) => t.status !== "notStarted").length;
export const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export function cohortStats(hires: HireRecord[] = HIRES) {
  const missingBuddy = hires.filter((h) => !h.buddy).length;
  const safety = hires.filter((h) => h.safety !== "done").length;
  const gaps = hires.filter(hasGap).length;
  return { total: hires.length, missingBuddy, safety, ready: hires.length - gaps, gaps };
}

export function bySite(hires: HireRecord[] = HIRES, sites: Site[] = SITES) {
  return sites.map((site) => {
    const list = hires.filter((h) => h.site === site);
    const gaps = list.filter(hasGap).length;
    return { site, ready: list.length - gaps, gaps };
  });
}
