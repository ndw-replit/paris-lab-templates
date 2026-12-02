// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Calculator, CalendarClock, ClipboardList, Clock3, FileSpreadsheet, History, Landmark, Package,
  RefreshCcw, Scale, Sparkles, TriangleAlert, Upload, UserPlus, UserRound, Wallet, Wrench, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Tech & Product",
  tagline: "Every technician job costed at the right rate and posted to accounting by working day 2.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Every job is costed in a 2014 workbook only 2 people run.",
    heading: "Month-end job costing today",
    scale: "Working day after month end",
    columns: ["1", "2", "3", "4", "5", "6", "7", "8"],
    phases: [
      { start: 1, span: 2, name: "Export", text: "Jobs, hours and parts pasted into the workbook", icon: FileSpreadsheet },
      { start: 3, span: 3, name: "Repair", text: "Macros fixed whenever sites or rates change", icon: Wrench },
      { start: 6, span: 2, name: "Reconcile", text: "Totals checked by hand against the ledger", icon: Scale },
      { start: 8, span: 1, name: "Post", text: "CSV posted on day 8", icon: Upload },
    ],
    stats: [
      {
        icon: Clock3, value: "8,600 h", label: "of manual costing a year", text: "Cost controllers and 90 site managers",
        visual: { kind: "people", count: 5.2, label: "≈ 5.2 full-time people" },
      },
      {
        icon: UserRound, value: "2 of 20", label: "controllers can run it", text: "When one is away, month-end costing stops",
        visual: { kind: "units", count: 20, columns: 20, mark: 2 },
      },
      {
        icon: TriangleAlert, value: "€1.3M", label: "a year of costs never billed", text: "Jobs costed at old rates or missing travel and parts",
        visual: { kind: "chips", items: ["Old labour rates", "Missed travel", "Parts not billed"] },
      },
    ],
    basis:
      "Each month 15,000 technician jobs are costed in a 2014 workbook that only 2 of 20 cost controllers can run. Jobs, hours and parts are pasted in, macros are repaired whenever a site or rate changes, totals are checked by hand against the ledger and a CSV is posted to accounting on day 8. That is about 8,600 hours a year, roughly 5.2 full-time people, and €1.3M of labour, parts and travel went unbilled last year. Basis: cost controllers spend 540 hours a month and 90 site managers 2 hours each (180 h).",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to cost the month", value: "Day 8", caption: "Working days after month end until every job is costed and posted", visual: { kind: "cells", count: 8 } },
      {
        id: "M2", name: "Costing effort", value: "720 h", unit: "a month", caption: "Time spent pasting data, repairing macros and reconciling",
        visual: { kind: "split", legend: true, parts: [{ label: "Controllers · 540 h", share: 75 }, { label: "Site managers · 180 h", share: 25 }] },
      },
      {
        id: "M3", name: "Controllers able to run it", value: "2 of 20", caption: "Cost controllers trained and able to run month-end costing",
        visual: { kind: "units", count: 20, columns: 20, mark: 2 },
      },
      { id: "M4", name: "Jobs re-costed", value: "1 in 12", caption: "Jobs corrected after posting because a rate or rule was wrong", visual: { kind: "ratio", of: 12, icon: RefreshCcw } },
      {
        id: "M5", name: "Costs not billed", value: "€1.3M", unit: "a year", caption: "Labour, parts and travel missed or billed at old rates",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 300, display: "€300k" },
            { label: "Q2", value: 350, display: "€350k" },
            { label: "Q3", value: 300, display: "€300k" },
            { label: "Q4", value: 350, display: "€350k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€96k", unit: "a year", caption: "Reporting add-on: 40 seats at €200 a month", visual: { kind: "units", count: 40, columns: 20 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the app is live.",
  },

  solution: {
    title: "One app costs every job and posts the month by day 2.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "Job system", icon: ClipboardList },
      { name: "Timesheets", icon: Clock3 },
      { name: "Parts stock", icon: Package },
      { name: "Ledger", icon: Landmark },
    ],
    modules: [
      { name: "Every job costed", text: "Labour, parts and travel at the current rate", icon: Calculator },
      { name: "Rate history", text: "Every rate change dated and approved", icon: History },
      { name: "AI-drafted variance notes", text: "Differences from the workbook explained", icon: Sparkles },
      { name: "Approval and audit trail", text: "Whoever costs can't post; every step logged", icon: BadgeCheck },
    ],
    outputs: ["Month costed and posted by day 2", "Same accounting CSV, checked"],
    impact: [
      { id: "M1", name: "Time to cost the month", from: "Day 8", to: "Day 2", change: "6 days sooner" },
      { id: "M2", name: "Costing effort a month", from: "720 h", to: "180 h", change: "−75%" },
      { id: "M3", name: "Controllers able to run it", from: "2 of 20", to: "20 of 20", change: "All trained" },
      { id: "M4", name: "Jobs re-costed", from: "1 in 12", to: "1 in 200", change: "−94%" },
      { id: "M5", name: "Costs not billed a year", from: "€1.3M", to: "€0.4M", change: "−70%" },
      { id: "M6", name: "Licence spend a year", from: "€96k", to: "€0", change: "Add-on retired" },
    ],
    capability: "each job's margin the day after the visit, and rate changes tried before they go live. Neither is possible in the workbook today.",
  },

  financial: {
    benefits: [
      {
        name: "Unbilled costs recovered", driver: "Recovering 35% of the €1.3M in year 1, 70% after", metric: "M5", values: [455, 910, 910],
        basis: "35% of the €1.3M of labour, parts and travel that went unbilled is recovered in year 1, 70% from year 2.",
      },
      {
        name: "Hires avoided as volume grows", driver: "1, 2, then 3 controller hires not needed, at €85k", metric: "M2", values: [85, 170, 255],
        basis: "Job volume grows 24% over three years, so the 20-person cost-control team would need about 5 more people. Released controller time (about 3.1 full-time people) absorbs part of that, so 1, 2 and then 3 hires at €85k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,300 site-manager hours a year at €80", metric: "M2", values: [62, 104, 104],
        basis: "90 site managers spend 60% less time on costing queries: 1,300 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "40 add-on seats switched off mid-year 1", metric: "M6", values: [48, 96, 96],
        basis: "40 reporting add-on seats at €200 a month, not renewed and switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "14,100 fewer re-costed jobs a year", metric: "M4", values: [49, 82, 82],
        basis: "Re-costed jobs fall from 1 in 12 to 1 in 200 of 180,000 a year: 14,100 fewer at 6 minutes and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [160, 80, 80],
    kpis: [
      { icon: Zap, value: "75%", label: "of job-costing hours automated" },
      { icon: CalendarClock, value: "6 days", label: "sooner month-end costing, day 8 to day 2" },
      { icon: RefreshCcw, value: "−94%", label: "re-costed jobs, 1 in 12 to 1 in 200" },
      { icon: UserPlus, value: "3 hires", label: "avoided as jobs grow 24%, no redundancies" },
      { icon: Wallet, value: "€96k", label: "a year of licences retired" },
    ],
    proof: "A fintech replaced a multimillion-dollar platform; a software firm cuts a $30k SaaS contract every two weeks.",
  },

  why: {
    title: "Governed by IT, built by Finance, live in weeks.",
    buildLead: "For this costing app",
    build: "built by two cost controllers with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, costing January's jobs by working day 2.",
    tasks: [
      { name: "Build", text: "Two cost controllers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "December's jobs costed in both, matched within 1%", bar: "December, within 1%", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 400 sites; 20 controllers trained in 30 minutes", bar: "All 400 sites", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.2, label: "January's jobs costed and posted on day 2 · Tue 2 Feb" },
    decision: "Approve €160k for year 1 and start on 4 January 2027.",
    owner: "Thomas Petit, CFO",
  },
};

export default businessCase;
