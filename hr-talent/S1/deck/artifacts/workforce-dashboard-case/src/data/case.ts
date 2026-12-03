// All slide wording and figures for this deck. Brand settings live in src/brand.ts.
import {
  BadgeCheck, ChartColumn, ClipboardList, FileSpreadsheet, MapPin, Presentation,
  RefreshCcw, SlidersHorizontal, Sparkles, Timer, TriangleAlert, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

const investment: [number, number, number] = [140, 70, 70];

export const businessCase: BusinessCase = {
  stream: "Division workforce planning",
  tagline: "In this model: one division, 1,005 field people, 6 locations. Turn rig activity into crew and senior capability plans before gaps open.",
  audience: "For six division leaders · December 2026 · Illustrative projection",

  problem: {
    title: "Crew gaps hide behind a balanced division total.",
    heading: "Separate rig and crew planning, in this model",
    scale: "Working days from rig-plan change",
    columns: ["3", "6", "9", "12", "15"],
    phases: [
      { start: 1, span: 1, name: "Collect", text: "Rig plans from 6 locations", icon: FileSpreadsheet },
      { start: 2, span: 2, name: "Reconcile", text: "Crew and senior skills matched by hand", icon: Users },
      { start: 4, span: 1, name: "Chart", text: "Quarterly gaps put into slides", icon: Presentation },
      { start: 5, span: 1, name: "Review", text: "Decisions reach leaders 15 working days later", icon: ChartColumn },
    ],
    stats: [
      {
        icon: Users, value: "319", label: "field people short in Q4 2027", text: "In this model: 147 Level 3+; Saudi Arabia 176 short",
        visual: { kind: "split", legend: true, parts: [{ label: "Senior · 147", share: 46.1 }, { label: "Other · 172", share: 53.9 }] },
      },
      {
        icon: MapPin, value: "90", label: "surplus people elsewhere", text: "In this model: local gaps remain despite surplus",
        visual: { kind: "split", legend: true, parts: [{ label: "Norway · 75", share: 83.3 }, { label: "US Permian · 15", share: 16.7 }] },
      },
      {
        icon: TriangleAlert, value: "386", label: "people short with a Saudi ramp", text: "In this model: +20% Saudi rig activity in Q4",
        visual: { kind: "chips", items: ["Rig activity", "Crew demand", "Senior skills"] },
      },
    ],
    basis:
      "All figures are illustrative for one division, not SLB operating data. App scope: 1,005 field people across 6 locations, snapshot 30 Nov 2026. Required = ceil(rigs × scenario multiplier × seats × rotation × 1.12). Q4 required 1,234, net gap −229, local shortfall 319 and surplus 90; Level 3+ shortfall 147. Saudi Arabia gap 338 − 162 = 176. Norway surplus 75 + US Permian 15 = 90. Saudi +20% yields 386 short overall. Q1 totals balance at 1,005 but hide 25 short and 25 surplus. Assumed planning delay 15 working days; planning effort 320 analyst + 80 manager hours monthly = 4,800 annually. Other model assumptions and arithmetic are in the speaker notes.",
  },

  metrics: {
    title: "Six measures for this division, in this model.",
    items: [
      {
        id: "M1", name: "Planning lag", value: "15 days", caption: "Working days from rig-plan change to leadership review",
        visual: { kind: "cells", count: 3, labels: ["Week 1", "Week 2", "Week 3"] },
      },
      {
        id: "M2", name: "Planning effort", value: "400 h", unit: "a month", caption: "Joining activity, headcount and senior skills",
        visual: { kind: "split", legend: true, parts: [{ label: "Planners · 320 h", share: 80 }, { label: "Managers · 80 h", share: 20 }] },
      },
      {
        id: "M3", name: "Field shortfall", value: "319", unit: "people", caption: "Q4 location-role gaps, without netting off surplus",
        visual: { kind: "bars", items: [{ label: "Q1", value: 25, display: "25" }, { label: "Q4", value: 319, display: "319" }] },
      },
      {
        id: "M4", name: "Senior shortfall", value: "147", unit: "people", caption: "Q4 Level 3+ gaps, without netting off surplus",
        visual: { kind: "split", legend: true, parts: [{ label: "Senior · 147", share: 46.1 }, { label: "Other · 172", share: 53.9 }] },
      },
      {
        id: "M5", name: "Emergency cover cost", value: "$1.2M", unit: "a year", caption: "Premium cover when local crew gaps are found late",
        visual: { kind: "bars", items: [
          { label: "Q1", value: 0.3, display: "$0.3M" }, { label: "Q2", value: 0.3, display: "$0.3M" },
          { label: "Q3", value: 0.3, display: "$0.3M" }, { label: "Q4", value: 0.3, display: "$0.3M" },
        ] },
      },
      { id: "M6", name: "Licence spend", value: "$60k", unit: "a year", caption: "Planning add-on: 20 seats at $250 a month", visual: { kind: "units", count: 20, columns: 10 } },
    ],
    footnote: "Illustrative division baselines in this model; Q4 2027 gaps from the app. Track all six monthly after launch.",
  },

  solution: {
    title: "Turn rig activity into crew and capability plans.",
    sourcesLabel: "Planned feeds and AI drafting",
    sources: [
      { name: "Rig activity", icon: ClipboardList },
      { name: "HR system", icon: Users },
      { name: "Competencies", icon: BadgeCheck },
      { name: "Replit AI", icon: Sparkles },
    ],
    modules: [
      { name: "Activity to crew forecast", text: "Headcount and Level 3+ by location, role and quarter", icon: ChartColumn },
      { name: "Location scenarios", text: "Change rig activity; see local gaps immediately", icon: SlidersHorizontal },
      { name: "AI-drafted summaries", text: "Computed plan figures drafted for HR to edit", icon: Sparkles },
      { name: "Approval and audit trail", text: "Frozen figures; maker cannot approve own plan", icon: BadgeCheck },
    ],
    outputs: ["Crew needs by role and quarter", "Senior capability gaps by location"],
    impact: [
      { id: "M1", name: "Planning lag", from: "15 days", to: "2 days", change: "−87%" },
      { id: "M2", name: "Planning effort a month", from: "400 h", to: "100 h", change: "−75%" },
      { id: "M3", name: "Field shortfall", from: "319", to: "239", change: "−25%" },
      { id: "M4", name: "Senior shortfall", from: "147", to: "117", change: "−20%" },
      { id: "M5", name: "Emergency cover cost", from: "$1.2M", to: "$0.9M", change: "−25%" },
      { id: "M6", name: "Licence spend a year", from: "$60k", to: "$0", change: "Add-on retired" },
    ],
    capability: "a 4-quarter view of headcount and senior skills by location, so hiring, moves and training start before gaps open. Separate crew files cannot show this today.",
  },

  financial: {
    benefits: [
      {
        name: "Cover costs avoided", driver: "$1.2M × 12.5% in year 1; × 25% after", metric: "M5", values: [150, 300, 300],
        basis: "In this model, 12,000 premium cover hours × $100 = $1.2M baseline; avoid 1,500 hours in year 1 and 3,000 thereafter.",
      },
      {
        name: "Hires avoided as activity grows", driver: "1, 1, then 2 planner hires avoided × $80k", metric: "M2", values: [80, 80, 160],
        basis: "In this model, analyst effort falls from 320 to 60 h monthly, releasing 3,120 h annually, enough for two future hires at 1,560 h each. Required crews rise 22.8%, rounded to 23%. No redundancies.",
      },
      {
        name: "Manager time released", driver: "480 h × $100; half in year 1", metric: "M2", values: [24, 48, 48],
        basis: "In this model, manager effort falls from 80 to 40 h monthly: 40 × 12 × $100 = $48k, half in year 1. Capacity value, not a cash reduction.",
      },
      {
        name: "Licences retired", driver: "20 × $250 × 6 months, then 12 months", metric: "M6", values: [30, 60, 60],
        basis: "In this model, 20 planning seats at $250 a month retire halfway through year 1, saving $30k then $60k annually.",
      },
      {
        name: "Rework avoided", driver: "300 h × $80; half in year 1", metric: "M1", values: [12, 24, 24],
        basis: "In this model, separate downstream operations rework falls by 300 h at $80 = $24k annually, half in year 1; excluded from planner and manager effort.",
      },
    ],
    investment,
    kpis: [
      { icon: Zap, value: "75%", label: "of planning hours released" },
      { icon: Timer, value: "2 days", label: "planning lag, down from 15" },
      { icon: RefreshCcw, value: "−25%", label: "field shortfall, 319 to 239" },
      { icon: UserPlus, value: "2 hires", label: "avoided as crews grow 23%, no redundancies" },
      { icon: Wallet, value: "$60k", label: "a year of licences retired" },
    ],
    proof: "A US franchise chain built staffing and store apps; pilot stores reported +30% revenue.",
  },

  why: {
    title: "Governed by IT, built by HR, live in weeks.",
    buildLead: "For this forecast",
    build: "built by two workforce analysts with Replit Agent, signed in through company SSO, with workforce data scoped by role and location, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with crew gaps visible by location.",
    tasks: [
      { name: "Build", text: "Two workforce analysts build with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Saudi Arabia crew leaders review plans weekly", bar: "Saudi Arabia", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, rig and HR feeds, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 6 locations; 8 planners trained in 30 minutes", bar: "All 6 locations", start: 4, span: 2 },
      { name: "Measure", text: "Six measures against the model baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.2, label: "January crew plan ready for review · Tue 2 Feb 2027" },
    decision: `Approve $${investment[0]}k for year 1 and start on 4 January 2027.`,
    owner: "Division Workforce Manager",
  },
};

export default businessCase;
