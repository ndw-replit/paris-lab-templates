// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Building2, CalendarClock, CalendarDays, ClipboardList, Clock3, FileSpreadsheet, FileText, Library, Mail,
  RefreshCcw, Sparkles, Timer, TriangleAlert, UserPlus, UserRound, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Operations",
  tagline: "Every contract turned into owned, dated actions, with reminders before each deadline.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Contract obligations sit in 1,200 PDFs, read by hand.",
    heading: "Reviewing one service contract today",
    scale: "Hours of review",
    columns: ["1", "2", "3", "4", "5", "6"],
    phases: [
      { start: 1, span: 3, name: "Read", text: "Every clause read by a contract administrator", icon: FileText },
      { start: 4, span: 1, name: "Extract", text: "Obligations typed into a spreadsheet", icon: FileSpreadsheet },
      { start: 5, span: 1, name: "Assign", text: "Owners asked by email", icon: Mail },
      { start: 6, span: 1, name: "Remind", text: "Reminders set by hand", icon: CalendarClock },
    ],
    stats: [
      {
        icon: Clock3, value: "8,600 h", label: "of contract reading and tracking a year", text: "25 contract administrators and the legal team",
        visual: { kind: "people", count: 5.2, label: "≈ 5.2 full-time people" },
      },
      {
        icon: UserRound, value: "40%", label: "of obligations have no named owner", text: "Reports, inspections and notice dates",
        visual: { kind: "units", count: 10, columns: 10, mark: 4 },
      },
      {
        icon: TriangleAlert, value: "€900k", label: "a year in penalties and missed notices", text: "Late responses, missed reports and unwanted auto-renewals",
        visual: { kind: "chips", items: ["Late responses", "Missed reports", "Auto-renewals"] },
      },
    ],
    basis:
      "Kestrel manages about 1,200 client and supplier contracts. Each review takes 6 hours: every clause is read, obligations are typed into a spreadsheet, owners are asked by email and reminders are set by hand, and 40% of obligations still have no named owner. That is about 8,600 hours a year, roughly 5.2 full-time people, and late responses, missed reports and unwanted renewals cost €900k a year. Basis: 25 contract administrators spend 600 hours a month on reviews and the legal team 120 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to review", value: "6 hours", caption: "Review time for one service contract", visual: { kind: "cells", count: 6 } },
      {
        id: "M2", name: "Review effort", value: "720 h", unit: "a month", caption: "Time spent reading, extracting and assigning obligations",
        visual: { kind: "split", legend: true, parts: [{ label: "Contract admins · 600 h", share: 83.3 }, { label: "Legal · 120 h", share: 16.7 }] },
      },
      {
        id: "M3", name: "Obligations with an owner", value: "60%", caption: "Obligations with a named owner and a due date",
        visual: { kind: "progress", share: 60, label: "Owned", rest: "40% unowned" },
      },
      { id: "M4", name: "Dates corrected", value: "1 in 6", caption: "Recurring dates corrected after a missed deadline", visual: { kind: "ratio", of: 6, icon: RefreshCcw } },
      {
        id: "M5", name: "Penalties and missed notices", value: "€900k", unit: "a year", caption: "Late responses, missed reports and unwanted renewals",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 200, display: "€200k" },
            { label: "Q2", value: 250, display: "€250k" },
            { label: "Q3", value: 200, display: "€200k" },
            { label: "Q4", value: 250, display: "€250k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€84k", unit: "a year", caption: "Contract-management add-on: 35 seats at €200 a month", visual: { kind: "units", count: 35, columns: 35 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the reader is live.",
  },

  solution: {
    title: "One reader turns each contract into owned, dated actions.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "Contract store", icon: Library },
      { name: "CRM", icon: Building2 },
      { name: "Job system", icon: ClipboardList },
      { name: "Calendar", icon: CalendarDays },
    ],
    modules: [
      { name: "Clause-linked obligations", text: "Every obligation linked to its clause", icon: FileText },
      { name: "Owners and dates", text: "Each one assigned with a due date", icon: CalendarClock },
      { name: "AI-drafted reminders", text: "Notices and reminders drafted for review", icon: Sparkles },
      { name: "Approval and audit trail", text: "Legal reviews each extraction; all logged", icon: BadgeCheck },
    ],
    outputs: ["Every obligation owned and dated", "Reminders before every deadline"],
    impact: [
      { id: "M1", name: "Time to review", from: "6 hours", to: "2 hours", change: "−67%" },
      { id: "M2", name: "Review effort a month", from: "720 h", to: "240 h", change: "−67%" },
      { id: "M3", name: "Obligations with an owner", from: "60%", to: "100%", change: "Every one" },
      { id: "M4", name: "Dates corrected", from: "1 in 6", to: "1 in 30", change: "−80%" },
      { id: "M5", name: "Penalties and missed notices", from: "€900k", to: "€360k", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€84k", to: "€0", change: "Add-on retired" },
    ],
    capability: "one calendar of every contractual deadline across 1,200 contracts, by client and site. Neither is possible from PDFs today.",
  },

  financial: {
    benefits: [
      {
        name: "Penalties avoided", driver: "Avoiding 30% of the €900k in year 1, 60% after", metric: "M5", values: [270, 540, 540],
        basis: "30% of the €900k lost to late responses, missed reports and unwanted renewals is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as contracts grow", driver: "1, 1, then 2 contract-admin hires not needed, at €60k", metric: "M2", values: [60, 60, 120],
        basis: "Contract volume grows 24% over three years, so the 25 contract administrators would need about 6 more colleagues. Released review time (about 2.9 full-time people) absorbs part of that, so 1, 1 and then 2 hires at €60k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Legal time released", driver: "960 legal hours a year at €80", metric: "M2", values: [46, 77, 77],
        basis: "The legal team spends 67% less time on contract reviews: 960 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "35 contract add-on seats switched off mid-year 1", metric: "M6", values: [42, 84, 84],
        basis: "35 contract-management add-on seats at €200 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "800 fewer corrected dates a year", metric: "M4", values: [42, 70, 70],
        basis: "Corrected dates fall from 1 in 6 to 1 in 30 of 6,000 recurring obligations a year: 800 fewer at 1.5 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [140, 70, 70],
    kpis: [
      { icon: Zap, value: "67%", label: "of contract-review hours automated" },
      { icon: Timer, value: "2 hours", label: "per contract review, down from 6" },
      { icon: RefreshCcw, value: "−80%", label: "dates corrected, 1 in 6 to 1 in 30" },
      { icon: UserPlus, value: "2 hires", label: "avoided as contracts grow 24%, no redundancies" },
      { icon: Wallet, value: "€84k", label: "a year of licences retired" },
    ],
    proof: "A US electrical contractor cut a 160-page schedule review from 12–14 hours to 6 minutes.",
  },

  why: {
    title: "Governed by IT, built by Operations, live in weeks.",
    buildLead: "For this reader",
    build: "built by two contract administrators with Replit Agent, signed in through company SSO, with contract access scoped by role, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with every obligation owned and dated.",
    tasks: [
      { name: "Build", text: "Two contract administrators build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "The 20 largest contracts are read in it", bar: "20 largest contracts", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 1,200 contracts; 25 administrators trained", bar: "All 1,200 contracts", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.4, label: "Top 20 contracts fully owned and dated · Wed 3 Feb" },
    decision: "Approve €140k for year 1 and start on 4 January 2027.",
    owner: "Claire Fontaine, Field Operations",
  },
};

export default businessCase;
