import { TODAY } from "@/data/seed";
import type { Brief, BriefContent, BriefStatus, BriefVersion, Meeting, PointSection, WorkspaceData } from "@/data/types";

export const POINT_SECTIONS: PointSection[] = ["priorities", "competitorPosition", "risks", "talkingPoints", "questions"];

export function latestVersion(b?: Brief | null): BriefVersion | undefined {
  if (!b || b.versions.length === 0) return undefined;
  return b.versions[b.versions.length - 1];
}

export function briefForMeeting(ws: WorkspaceData, meetingId: string): Brief | undefined {
  return ws.briefs.find((b) => b.meetingId === meetingId);
}

export type BriefStatusOrNone = BriefStatus | "not_started";

export function meetingBriefStatus(ws: WorkspaceData, meetingId: string): BriefStatusOrNone {
  return latestVersion(briefForMeeting(ws, meetingId))?.status ?? "not_started";
}

export function unresolvedCount(c: BriefContent): number {
  return POINT_SECTIONS.reduce((n, s) => n + c[s].filter((p) => p.unresolved).length, 0);
}

export function pointCount(c: BriefContent): number {
  return POINT_SECTIONS.reduce((n, s) => n + c[s].length, 0) + c.stakeholders.length;
}

export function citedIds(c: BriefContent): string[] {
  const s = new Set<string>();
  c.stakeholders.forEach((x) => x.evidenceIds.forEach((i) => s.add(i)));
  POINT_SECTIONS.forEach((sec) => c[sec].forEach((p) => p.evidenceIds.forEach((i) => s.add(i))));
  return [...s];
}

export interface ReadinessCheck {
  key: "preparer" | "drafted" | "resolved" | "submitted" | "approved" | "tasks";
  ok: boolean;
}

export type ReadinessLevel = "not_started" | "in_progress" | "at_risk" | "ready";

export function readiness(ws: WorkspaceData, m: Meeting): { checks: ReadinessCheck[]; done: number; pct: number; level: ReadinessLevel } {
  const v = latestVersion(briefForMeeting(ws, m.id));
  const tasks = ws.prepTasks.filter((t) => t.meetingId === m.id);
  const checks: ReadinessCheck[] = [
    { key: "preparer", ok: !!m.preparerId },
    { key: "drafted", ok: !!v },
    { key: "resolved", ok: !!v && unresolvedCount(v.content) === 0 },
    { key: "submitted", ok: !!v && (v.status === "submitted" || v.status === "approved") },
    { key: "approved", ok: !!v && v.status === "approved" },
    { key: "tasks", ok: tasks.every((t) => t.done) },
  ];
  const done = checks.filter((c) => c.ok).length;
  const overdueTask = tasks.some((t) => !t.done && t.dueDate < TODAY);
  const briefLate = m.briefDueDate < TODAY && !(v && v.status === "approved") && m.date >= TODAY;
  let level: ReadinessLevel = "in_progress";
  if (done === checks.length) level = "ready";
  else if (overdueTask || briefLate || v?.status === "rejected") level = "at_risk";
  else if (!v) level = "not_started";
  return { checks, done, pct: Math.round((done / checks.length) * 100), level };
}

export function isOverdueTask(t: { dueDate: string; done: boolean }) {
  return !t.done && t.dueDate < TODAY;
}

export function personName(ws: WorkspaceData, id?: string | null): string {
  if (!id) return "";
  const p = ws.people.find((x) => x.id === id);
  return p ? `${p.firstName} ${p.lastName}` : id;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function emptyContent(): BriefContent {
  return { stakeholders: [], priorities: [], competitorPosition: [], risks: [], talkingPoints: [], questions: [] };
}

export const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`;
