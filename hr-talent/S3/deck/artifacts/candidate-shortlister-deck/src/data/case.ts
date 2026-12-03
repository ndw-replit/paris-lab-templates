// All slide wording and figures. Brand settings live in src/brand.ts.
import {
  BadgeCheck, Briefcase, Download, FileSearch, ListChecks,
  RefreshCcw, Send, ShieldCheck, Sparkles, Timer, TriangleAlert, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

const investment: [number, number, number] = [140, 70, 70];

export const businessCase: BusinessCase = {
  stream: "Division talent deployment",
  tagline: "In this model: one division, 16 field people, 8 roles across 3 locations. Move proposals in 2 days; managers decide.",
  audience: "Prepared for six SLB division leaders · Approval session",
  problem: {
    title: "In this model, 8 roles default to external hiring.",
    heading: "Proposing one field move today, in this model",
    scale: "Working days from role request · in this model",
    columns: ["1", "2", "3", "4", "5"],
    phases: [
      { start: 1, span: 1, name: "Collect", text: "Open roles and people lists exported", icon: Download },
      { start: 2, span: 2, name: "Compare", text: "Availability and rotation checked by hand", icon: FileSearch },
      { start: 4, span: 1, name: "Check", text: "Certifications and mobility confirmed", icon: ShieldCheck },
      { start: 5, span: 1, name: "Propose", text: "Sent to managers on day 5", icon: Send },
    ],
    stats: [
      { icon: Users, value: "16 people", label: "available in this model", text: "6 roles in Saudi Arabia, 1 in Argentina, 1 in Brazil",
        visual: { kind: "units", count: 16, columns: 16 } },
      { icon: Timer, value: "5 days", label: "to propose a move in this model", text: "Availability and rotation checked across separate records",
        visual: { kind: "journey", points: ["Role request", "Day 3", "Proposal, day 5"] } },
      { icon: TriangleAlert, value: "$320k", label: "of hiring cost in this model", text: "8 external hires at an assumed $40k each before matching",
        visual: { kind: "chips", items: ["Saudi Arabia", "Argentina", "Brazil"] } },
    ],
    basis: "Illustrative projection for one division, not SLB performance data. The app covers 16 people and 8 roles: 6 Saudi Arabia, 1 Argentina, 1 Brazil. Assume hiring all 8 at $40k each before internal matching: $320k. Assume 5 days and 50 h/month to compare records. Target 2 days and 25 h/month. App matching yields 5 moves, 1 share, 1 train-and-move, 1 external hire. The share needs backfill from 1 June 2027, so only 6 permanent hires are avoided: 6 × $40k = $240k. Cost remaining is $80k including backfill. Two readiness gaps are the share backfill and a level sign-off; target zero unresolved means both tracked. Assume 10 add-on seats × $200 × 12 = $24k. All financial and delivery assumptions are projections; full arithmetic is in speaker notes.",
  },
  metrics: {
    title: "Six measures start from this model's baseline.",
    items: [
      { id: "M1", name: "Time to proposal", value: "5 days", caption: "Working days from role request to a move proposal", visual: { kind: "cells", count: 5 } },
      { id: "M2", name: "Coordination effort", value: "50 h", unit: "a month", caption: "Comparing people, dates and role requirements",
        visual: { kind: "split", legend: true, parts: [{ label: "Comparison · 40 h", share: 80 }, { label: "Review · 10 h", share: 20 }] } },
      { id: "M3", name: "Roles filled internally", value: "0 of 8", caption: "External hiring assumed before a cross-border search",
        visual: { kind: "cells", count: 8, mark: [], labels: ["H", "H", "H", "H", "H", "H", "H", "H"] } },
      { id: "M4", name: "Unresolved readiness gaps", value: "2 of 8", caption: "A share backfill and a level sign-off not yet tracked",
        visual: { kind: "split", legend: true, parts: [{ label: "2 gaps", share: 25 }, { label: "6 other roles", share: 75 }] } },
      { id: "M5", name: "External hiring cost", value: "$320k", unit: "per wave", caption: "8 external hires at an assumed $40k each",
        visual: { kind: "bars", items: [{ label: "Saudi Arabia", value: 240, display: "$240k" }, { label: "Argentina", value: 40, display: "$40k" }, { label: "Brazil", value: 40, display: "$40k" }] } },
      { id: "M6", name: "Licence spend", value: "$24k", unit: "a year", caption: "Planning add-on: 10 seats at $200 a month",
        visual: { kind: "units", count: 10, columns: 10 } },
    ],
    footnote: "Illustrative division baseline in this model, not measured SLB data. Track all six monthly from go-live.",
  },
  solution: {
    title: "In this model, 7 of 8 roles filled internally.",
    sourcesLabel: "Proposed connections for this division",
    sources: [
      { name: "HR system", icon: Users }, { name: "Competency records", icon: BadgeCheck },
      { name: "Resourcing plan", icon: Briefcase }, { name: "Replit AI", icon: Sparkles },
    ],
    modules: [
      { name: "Rules-led matching", text: "Move, share, train and move; hire only if needed", icon: ListChecks },
      { name: "Readiness checks", text: "Dates, certifications, rotation and mobility checked", icon: ShieldCheck },
      { name: "AI-drafted proposals", text: "Explains computed fit and any gap to close", icon: Sparkles },
      { name: "Approval and audit trail", text: "Maker cannot approve; each decision logged", icon: BadgeCheck },
    ],
    outputs: ["Move proposal in 2 days", "Managers approve every move"],
    impact: [
      { id: "M1", name: "Time to proposal", from: "5 days", to: "2 days", change: "−60%" },
      { id: "M2", name: "Coordination effort a month", from: "50 h", to: "25 h", change: "−50%" },
      { id: "M3", name: "Roles filled internally", from: "0 of 8", to: "7 of 8", change: "+7 roles" },
      { id: "M4", name: "Unresolved readiness gaps", from: "2 of 8", to: "0 of 8", change: "Both tracked" },
      { id: "M5", name: "External hiring cost per wave", from: "$320k", to: "$80k", change: "−75%" },
      { id: "M6", name: "Licence spend a year", from: "$24k", to: "$0", change: "Add-on retired" },
    ],
    capability: "an explained move proposal with a share backfill date or a training condition, ready for manager approval. Separate people lists cannot do this today.",
  },
  financial: {
    benefits: [
      { name: "Hiring cost avoided as work grows", driver: "6 / 6 / 7 hires × $40k; no redundancies", metric: "M5", values: [240, 240, 280],
        basis: "Project 8, 8 and 10 roles in annual waves, growing 25% by year 3. Avoid 6, 6 and 7 permanent hires × $40k = $240k/$240k/$280k. The share is excluded from hires avoided; its backfill remains funded." },
      { name: "Temporary cover avoided", driver: "$96k × 25% in year 1, then 50%", metric: "M1", values: [24, 48, 48],
        basis: "Assume $96k annual temporary cover for start-date delays, excluding hiring fees and share backfill. Avoid 25% in year 1 ($24k), then 50% ($48k)." },
      { name: "Manager time released", driver: "300 h × $80; half in year 1", metric: "M2", values: [12, 24, 24],
        basis: "50 to 25 h/month releases 25 × 12 = 300 hours × $80 = $24k annually, half in year 1 ($12k). Capacity value, not payroll reduction." },
      { name: "Licences retired", driver: "10 × $200 × 12; half in year 1", metric: "M6", values: [12, 24, 24],
        basis: "10 planning add-on seats × $200/month × 12 = $24k, retired mid-year 1 ($12k) then $24k annually." },
      { name: "Rework avoided", driver: "2 gaps × 40 h × $100; half in year 1", metric: "M4", values: [4, 8, 8],
        basis: "2 readiness gaps per annual wave × 40 downstream administrative hours × $100 = $8k, half in year 1 ($4k). Separate from routine comparison hours and temporary cover." },
    ],
    investment,
    kpis: [
      { icon: Zap, value: "50%", label: "less coordination effort in this model" },
      { icon: Timer, value: "2 days", label: "to a proposal, down from 5" },
      { icon: RefreshCcw, value: "7 of 8", label: "roles filled internally" },
      { icon: UserPlus, value: "6 hires", label: "avoided in year 1, no redundancies" },
      { icon: Wallet, value: "$24k", label: "a year of licences retired" },
    ],
    proof: "A B2B events company's AI grader scores 4,000+ applications a year and replaced a $200k-a-year agency.",
  },
  why: {
    title: "Governed by IT, built by HR, live in weeks.",
    buildLead: "For this talent app",
    build: "built by two talent partners with Replit Agent, signed in through company SSO, data scoped by role and location, and deployed privately after a security scan.",
  },
  timeline: {
    title: "Live in 6 weeks, with move proposals in 2 days.",
    tasks: [
      { name: "Build", text: "Two talent partners build with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Saudi Arabia maintenance crew uses the plan", bar: "Saudi Arabia crew", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 8 roles; 4 role owners briefed in 30 min", bar: "All 8 roles", start: 4, span: 2 },
      { name: "Measure", text: "Six measures against the model baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "Proposals for 8 roles · Fri 5 Feb 2027" },
    decision: `Approve $${investment[0]}k for year 1 and start on 4 January 2027.`,
    owner: "Division People Productivity Manager",
  },
};

export default businessCase;
