// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, CalendarClock, CalendarDays, Database, FileSpreadsheet, GraduationCap, HardHat,
  ListChecks, Mail, Route, Sparkles, TriangleAlert, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

const investment: [number, number, number] = [140, 70, 70];

export const businessCase: BusinessCase = {
  stream: "Skills & Learning",
  tagline: "In this model: about 1,000 field people, 10 crew mobilizations a year. Plan courses and supervised jobs before mobilization.",
  audience: "Prepared for six SLB division leaders · Decision for one division",

  problem: {
    title: "In this model, 2 of 12 people miss mobilization.",
    heading: "Readiness planning by hand today · in this model",
    scale: "In this model: ~1,000 field people · ~10 mobilizations/yr",
    columns: ["1", "2", "3", "4"],
    phases: [
      { start: 1, span: 1, name: "Export", text: "HR, learning and competency records pulled apart", icon: FileSpreadsheet },
      { start: 2, span: 1, name: "Match", text: "45 gaps checked against role requirements", icon: ListChecks },
      { start: 3, span: 1, name: "Chase", text: "Supervised jobs arranged by email", icon: Mail },
      { start: 4, span: 1, name: "Approve", text: "Readiness and spend signed off by role group", icon: BadgeCheck },
    ],
    stats: [
      {
        icon: Route, value: "45 gaps", label: "to close in this model", text: "28 need courses alone; 17 need supervised jobs",
        visual: { kind: "split", legend: true, parts: [{ label: "Courses alone · 28", share: 28 / 45 * 100 }, { label: "Jobs alone · 11", share: 11 / 45 * 100 }, { label: "Both · 6", share: 6 / 45 * 100 }] },
      },
      {
        icon: TriangleAlert, value: "2 people", label: "late in this model", text: "One ready on 8 Apr; a graduate DD on 3 Aug",
        visual: { kind: "journey", points: ["1 Apr: crew due", "8 Apr: MWD", "3 Aug: DD"] },
      },
      {
        icon: GraduationCap, value: "$48,600", label: "course spend in this model", text: "Both late people need earlier rig time, not more courses",
        visual: { kind: "chips", items: ["Courses", "Supervised jobs", "Ready date"] },
      },
    ],
    basis: "All quantities are app-model figures or illustrative projections for one division, not reported SLB performance. In this model the division has about 1,000 field people, rounded from the Workforce Forecast model's 1,005, and about 10 crew mobilizations a year. The 12-person Saudi Arabia crew is one worked example with 45 gaps: 28 course-only, 11 supervised-job-only and 6 needing both. Ten are ready by 1 Apr 2027; one is ready 8 Apr and the graduate DD on 3 Aug. Both late dates are driven by supervised jobs. Course spend for this crew is $48,600. Projecting 2 late people per 12-person crew across 10 mobilizations gives about 20 people needing cover a year. At an assumed average 30 cover days each, 20 × 30 = 600 days; 600 × $2,000 = $1.2M. Halving cover to 300 days saves $600k annually, with half realized in year 1. Other division projections remain 120 h/month admin (100 coordinator, 20 manager) and 20 add-on seats at $150/month. No public SLB figure is used.",
  },

  metrics: {
    title: "Six measures in this model show where we start.",
    items: [
      {
        id: "M1", name: "Ready for mobilization", value: "10 of 12", caption: "People ready by 1 Apr 2027 in this model",
        visual: { kind: "units", count: 12, columns: 12, mark: 10 },
      },
      {
        id: "M2", name: "Admin effort", value: "120 h", unit: "a month", caption: "Projected record matching and readiness planning",
        visual: { kind: "split", legend: true, parts: [{ label: "Coordinators · 100 h", share: 100 / 120 * 100 }, { label: "Managers · 20 h", share: 20 / 120 * 100 }] },
      },
      {
        id: "M3", name: "Gaps with a closing plan", value: "28 of 45", caption: "Projected course-only plans; 17 gaps need supervised jobs",
        visual: { kind: "split", legend: true, parts: [{ label: "Courses · 28", share: 28 / 45 * 100 }, { label: "Jobs · 11", share: 11 / 45 * 100 }, { label: "Both · 6", share: 6 / 45 * 100 }] },
      },
      {
        id: "M4", name: "Plans awaiting approval", value: "2 of 3", caption: "In this model: DD submitted; MWD draft; FS approved",
        visual: { kind: "chips", items: ["DD · Submitted", "MWD · Draft", "FS · Approved"] },
      },
      {
        id: "M5", name: "Specialist cover", value: "$1.2M", unit: "a year", caption: "Projected 600 cover days at $2,000 per day",
        visual: { kind: "bars", items: [
          { label: "Q1", value: 300, display: "$300k" }, { label: "Q2", value: 300, display: "$300k" },
          { label: "Q3", value: 300, display: "$300k" }, { label: "Q4", value: 300, display: "$300k" },
        ] },
      },
      {
        id: "M6", name: "Licence spend", value: "$36k", unit: "a year", caption: "Projected add-on: 20 seats at $150 a month",
        visual: { kind: "units", count: 20, columns: 20 },
      },
    ],
    footnote: "In this model: crew readiness, gap types and approvals. Admin, cover and licences are division projections; report monthly.",
  },

  solution: {
    title: "One tracker separates courses from supervised jobs.",
    sourcesLabel: "Proposed connections · in this model",
    sources: [
      { name: "HR system", icon: Users },
      { name: "Learning records", icon: GraduationCap },
      { name: "Competency records", icon: FileSpreadsheet },
      { name: "Role requirements", icon: ListChecks },
    ],
    modules: [
      { name: "One gap register", text: "Every person, requirement and closing action", icon: Database },
      { name: "Readiness dates", text: "Courses first, then supervised jobs at each role's rate", icon: CalendarDays },
      { name: "AI-drafted notes", text: "Explain computed dates; AI does no arithmetic", icon: Sparkles },
      { name: "Approval and audit trail", text: "Role-scoped plans; the maker cannot approve", icon: BadgeCheck },
    ],
    outputs: ["Courses and supervised jobs planned", "Readiness and spend approved"],
    impact: [
      { id: "M1", name: "Ready for mobilization", from: "10 of 12", to: "11 of 12", change: "+1 person" },
      { id: "M2", name: "Admin effort a month", from: "120 h", to: "40 h", change: "−67%" },
      { id: "M3", name: "Gaps with a closing plan", from: "28 of 45", to: "45 of 45", change: "+17 gaps" },
      { id: "M4", name: "Plans awaiting approval", from: "2 of 3", to: "0 of 3", change: "All signed off" },
      { id: "M5", name: "Specialist cover", from: "$1.2M", to: "$600k", change: "−50%" },
      { id: "M6", name: "Licence spend a year", from: "$36k", to: "$0", change: "Add-on retired" },
    ],
    capability: "see which supervised job sets each ready date, so leaders can bring rig time forward before committing a crew. Courses cannot close every gap.",
  },

  financial: {
    benefits: [
      {
        name: "Cover days avoided", driver: "150 / 300 / 300 days × $2,000", metric: "M5", values: [300, 600, 600],
        basis: "Division projection: 10 mobilizations × 2 late people × 30 cover days = 600 days/year at $2,000 = $1.2M. Halving cover saves 300 days or $600k/year; half realized in year 1 gives $300k / $600k / $600k.",
      },
      {
        name: "Hire capacity avoided as crews grow", driver: "0 / 0.4 / 0.4 coordinator hires × $60k", metric: "M2", values: [0, 24, 24],
        basis: "Projected 0 / 0.4 / 0.4 coordinator equivalents at $60k. The 0.4 is 660 h at 1,650 h/year, below 720 released coordinator hours; costs avoided as workload grows, never redundancies.",
      },
      {
        name: "Manager time released", driver: "120 / 240 / 240 hours × $100", metric: "M2", values: [12, 24, 24],
        basis: "Projected 20 manager hours/month released = 240/year at $100/hour; half realized in year 1. Capacity value, not payroll removed.",
      },
      {
        name: "Licences retired", driver: "20 seats × $150 × 6 / 12 / 12 months", metric: "M6", values: [18, 36, 36],
        basis: "Projected 20 readiness add-on seats at $150/month, retired after six months: $18k / $36k / $36k.",
      },
      {
        name: "Rework avoided", driver: "100 / 200 / 200 operations hours × $60", metric: "M4", values: [6, 12, 12],
        basis: "Projected operations follow-up outside coordinator and manager admin: 100 / 200 / 200 hours at $60/hour = $6k / $12k / $12k; no cover-cost overlap.",
      },
    ],
    investment,
    kpis: [
      { icon: Zap, value: "67%", label: "less readiness admin, in this model" },
      { icon: CalendarClock, value: "11 of 12", label: "ready, up from 10; projection" },
      { icon: HardHat, value: "$600k", label: "annual cover avoided; projection" },
      { icon: ListChecks, value: "45 of 45", label: "gaps with a closing plan, up from 28" },
      { icon: Wallet, value: "$36k", label: "a year of licences retired; projection" },
    ],
    proof: "A UK fire and rescue service's learning platform was nominated for a national award.",
  },

  why: {
    title: "Governed by IT, built by HR, live in weeks.",
    buildLead: "For this tracker",
    build: "built by two training coordinators with Replit Agent, signed in through company SSO, with employee data scoped by role, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, planning courses and supervised jobs.",
    tasks: [
      { name: "Build", text: "Two training coordinators build with Replit Agent", bar: "Build", start: 1, span: 1 },
      { name: "Pilot", text: "Saudi Arabia land drilling crew's 12 people", bar: "Saudi Arabia crew", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "Division plans; coordinators trained in 30 minutes", bar: "Division plans", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "April crew plans approved · Fri 5 Feb 2027" },
    decision: `Approve $${investment[0]}k for year 1 and start on 4 January 2027.`,
    owner: "Division Learning Manager",
  },
};

export default businessCase;
