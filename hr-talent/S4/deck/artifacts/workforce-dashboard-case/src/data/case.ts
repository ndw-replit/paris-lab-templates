// All slide wording and figures. Brand settings live in src/brand.ts.
import {
  BadgeCheck, Briefcase, Calculator, ClipboardList, Clock3,
  FileSpreadsheet, RefreshCcw, Scale, ShieldCheck, Sparkles, Timer,
  UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

const investment: [number, number, number] = [140, 70, 70];

export const businessCase: BusinessCase = {
  stream: "Compensation & cost",
  tagline: "One division, in this model: 40 field seats across Saudi Arabia, Brazil offshore and Argentina. Find a feasible, lower-cost staffing mix.",
  audience: "For six division leaders · Approval session · December 2026",
  problem: {
    title: "Staffing mixes take 10 days to compare, across 3 needs.",
    heading: "In this model: the staffing cost review today",
    scale: "Working days after a request",
    columns: ["2", "4", "6", "8", "10"],
    phases: [
      { start: 1, span: 1, name: "Collect", text: "Rates for 3 staffing needs", icon: FileSpreadsheet },
      { start: 2, span: 2, name: "Reconcile", text: "Pay, allowances and lead times by hand", icon: Wallet },
      { start: 4, span: 1, name: "Compare", text: "Four options costed in separate files", icon: Calculator },
      { start: 5, span: 1, name: "Review", text: "Senior cover and local limits checked late", icon: Scale },
    ],
    stats: [
      { icon: Clock3, value: "1,440 h", label: "of staffing analysis a year", text: "In this model: HR analysts and operations managers",
        visual: { kind: "split", legend: true, parts: [{ label: "Analysts · 960 h", share: 66.7 }, { label: "Managers · 480 h", share: 33.3 }] } },
      { icon: ShieldCheck, value: "12 seats", label: "in Saudi Arabia need senior cover", text: "In this model: half need Level 3+; local seats capped at 6",
        visual: { kind: "split", legend: true, parts: [{ label: "Local · up to 6", share: 50 }, { label: "Senior cover · 6", share: 50 }] } },
      { icon: Wallet, value: "$12.65M", label: "for all contractors in this model", text: "A feasible mix costs $10.72M, or $1.93M less",
        visual: { kind: "chips", items: ["Hire", "Train", "Redeploy", "Contractor"] } },
    ],
    basis: "All division figures are illustrative projections in this model, not SLB operating data. The app covers 3 needs and 40 seats: Saudi Arabia 12 for 18 months, Brazil offshore 8 for 12 months, Argentina 20 for 12 months. All-contractor cost is $6,242,400 + $3,168,000 + $3,240,000 = $12,650,400; recommended $5,249,700 + $2,767,000 + $2,701,500 = $10,718,200, a $1,932,200 (15.3%) difference. Saudi senior cover is 50%, capping local seats at 6; mix 3 hire + 3 train + 6 redeploy. Projected baseline 10 working days; 80 analyst + 40 manager hours monthly = 120, or 1,440 yearly. Targets 2 days and 25 + 15 = 40 hours monthly. Limits checked upfront 50% to 100% is projected process coverage. Corrections 1 in 5 to 1 in 50 across about 833 recurring entries avoid about 150 corrections yearly. Licence baseline 12 seats × $250 × 12 = $36k. No public SLB figures used.",
  },
  metrics: {
    title: "Six measures, with a baseline in this model.",
    items: [
      { id: "M1", name: "Decision lead time", value: "10 days", caption: "From staffing request to cost recommendation",
        visual: { kind: "cells", count: 2, labels: ["Week 1", "Week 2"] } },
      { id: "M2", name: "Analysis effort", value: "120 h", unit: "a month", caption: "Collecting rates and comparing staffing options",
        visual: { kind: "split", legend: true, parts: [{ label: "Analysts · 80 h", share: 66.7 }, { label: "Managers · 40 h", share: 33.3 }] } },
      { id: "M3", name: "Assignment cost", value: "$12.65M", caption: "All contractors across the 40 field seats",
        visual: { kind: "bars", items: [{ label: "Saudi Arabia", value: 6.24, display: "$6.24M" }, { label: "Brazil", value: 3.17, display: "$3.17M" }, { label: "Argentina", value: 3.24, display: "$3.24M" }] } },
      { id: "M4", name: "Figures corrected", value: "1 in 5", caption: "Cost entries corrected after the first review",
        visual: { kind: "ratio", of: 5, icon: RefreshCcw } },
      { id: "M5", name: "Limits checked upfront", value: "50%", caption: "Needs with all staffing limits checked before review",
        visual: { kind: "progress", share: 50, label: "Checked", rest: "50% later" } },
      { id: "M6", name: "Licence spend", value: "$36k", unit: "a year", caption: "12 planning seats at $250 a month",
        visual: { kind: "units", count: 12, columns: 12 } },
    ],
    footnote: "In this model: illustrative division baselines, tracked monthly after launch; assignment costs cover the full term.",
  },
  solution: {
    title: "One planner finds a feasible, lower-cost staffing mix.",
    sourcesLabel: "Planned connections, governed by IT",
    sources: [
      { name: "Payroll", icon: Wallet }, { name: "Mobility", icon: Briefcase },
      { name: "Workforce plan", icon: ClipboardList }, { name: "Contractor rates", icon: FileSpreadsheet },
    ],
    modules: [
      { name: "Cost planner", text: "Whole-seat mixes with lead-time bridging and limits", icon: Calculator },
      { name: "Pay and cost rates", text: "Pay, allowances and one-off costs by option", icon: Wallet },
      { name: "AI-drafted recommendations", text: "Computed costs and limits drafted for HR to edit", icon: Sparkles },
      { name: "Approval and audit trail", text: "Saved assumptions; makers cannot approve their own decisions", icon: BadgeCheck },
    ],
    outputs: ["Feasible whole-seat staffing mix", "Costed decision, ready for approval"],
    impact: [
      { id: "M1", name: "Decision lead time", from: "10 days", to: "2 days", change: "−80%" },
      { id: "M2", name: "Analysis effort a month", from: "120 h", to: "40 h", change: "−67%" },
      { id: "M3", name: "Assignment cost", from: "$12.65M", to: "$10.72M", change: "−15.3%" },
      { id: "M4", name: "Figures corrected", from: "1 in 5", to: "1 in 50", change: "−90%" },
      { id: "M5", name: "Limits checked upfront", from: "50%", to: "100%", change: "+50 points" },
      { id: "M6", name: "Licence spend a year", from: "$36k", to: "$0", change: "Seats retired" },
    ],
    capability: "vary duration, start date and local share, then see a feasible whole-seat mix or conflicting limits. Separate cost files cannot do this today.",
  },
  financial: {
    benefits: [
      { name: "Staffing costs avoided", driver: "$600k of $1.93M; 50% in year 1", metric: "M3", values: [300, 600, 600],
        basis: "Projection: $600k, about 31% of the model's $1,932,200 opportunity, on future comparable annual needs; 50% in year 1. Not the full assignment saving repeated annually." },
      { name: "Hires avoided as needs grow", driver: "0 / 1 / 1 hires × $60k", metric: "M2", values: [0, 60, 60],
        basis: "Projection: recurring needs grow 25%; four analyst-equivalent roles would need one more at $60k. Released 55 analyst hours monthly × 12 = 660 hours absorb 600 added hours (four roles × 600 relevant hours × 25%). No redundancies." },
      { name: "Manager time released", driver: "300 h × $80; 50% in year 1", metric: "M2", values: [12, 24, 24],
        basis: "Projection: 25 monthly manager hours released × 12 × $80 = $24k, half in year 1. Capacity, not payroll removed." },
      { name: "Licences retired", driver: "12 × $250 × 12; half in year 1", metric: "M6", values: [18, 36, 36],
        basis: "Projection: 12 planning seats × $250 monthly × 12 = $36k, half in year 1; replacement platform included in investment." },
      { name: "Rework avoided", driver: "150 × $80; 50% in year 1", metric: "M4", values: [6, 12, 12],
        basis: "Projection: about 833 entries × (20% − 2%) = about 150 avoided corrections × one hour × $80 = $12k, half in year 1. Separate finance-control hours, not analysis or manager hours." },
    ],
    investment,
    kpis: [
      { icon: Zap, value: "67%", label: "of analysis hours released" },
      { icon: Timer, value: "2 days", label: "decision lead time, down from 10" },
      { icon: RefreshCcw, value: "−90%", label: "corrected figures, 1 in 5 to 1 in 50" },
      { icon: UserPlus, value: "1 hire", label: "avoided as needs grow 25%, no redundancies" },
      { icon: Wallet, value: "$36k", label: "a year of licences retired" },
    ],
    proof: "A US media company ($60M revenue) is on track to save $100k a month with its budget app.",
  },
  why: {
    title: "Governed by IT, built by HR, live in weeks.",
    buildLead: "For this planner",
    build: "built by two workforce analysts with Replit Agent, signed in through company SSO, with pay and staffing data scoped by role, and deployed privately after a security scan.",
  },
  timeline: {
    title: "Live in 6 weeks, with costs checked before approval.",
    tasks: [
      { name: "Build", text: "Two analysts build with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Saudi Arabia drilling crew reviews weekly", bar: "Saudi Arabia crew", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit, connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 3 needs; 6 HR and operations users trained", bar: "All 3 needs", start: 4, span: 2 },
      { name: "Measure", text: "Six measures against the model baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "First review in 2 days · Fri 5 Feb 2027" },
    decision: `Approve $${investment[0]}k for year 1 and start on 4 January 2027.`,
    owner: "Division Compensation Manager",
  },
};

export default businessCase;
