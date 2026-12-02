// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, CalendarClock, ClipboardPaste, Clock3, Database, FileSpreadsheet, KeyRound, ListChecks, ListOrdered,
  Mail, RefreshCcw, Sparkles, TriangleAlert, UserPlus, UserRound, Wallet, Workflow, Wrench, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Tech & Product",
  tagline: "Every critical spreadsheet rebuilt as a governed app, starting with the riskiest five.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Critical work runs on 60 spreadsheets, 24 with one owner.",
    heading: "A critical spreadsheet each month",
    scale: "Week of the month",
    columns: ["1", "2", "3", "4"],
    phases: [
      { start: 1, span: 1, name: "Copy in", text: "Data pasted from 5 systems by hand", icon: ClipboardPaste },
      { start: 2, span: 1, name: "Repair", text: "Broken formulas and links fixed", icon: Wrench },
      { start: 3, span: 1, name: "Check", text: "Checked by the one person who knows it", icon: UserRound },
      { start: 4, span: 1, name: "Send", text: "Emailed out as version 37", icon: Mail },
    ],
    stats: [
      {
        icon: Clock3, value: "13,200 h", label: "of spreadsheet upkeep a year", text: "Spreadsheet owners and the staff who use them",
        visual: { kind: "people", count: 8, label: "≈ 8 full-time people" },
      },
      {
        icon: UserRound, value: "24 of 60", label: "depend on one person", text: "When the owner is away, the work stops or goes wrong",
        visual: { kind: "units", count: 60, columns: 30, mark: 24 },
      },
      {
        icon: TriangleAlert, value: "€1.0M", label: "a year of errors and missed work", text: "Wrong rotas, missed renewals and wrong invoices",
        visual: { kind: "chips", items: ["Missed visits", "Missed renewals", "Wrong invoices"] },
      },
    ],
    basis:
      "Kestrel runs 60 critical processes, from the technician rota to subcontractor invoices, on spreadsheets; 24 are understood by only one person. Each month data is pasted in from 5 systems, broken formulas are fixed, the owner checks it and it is emailed out. That is about 13,200 hours a year, roughly 8 full-time people, and errors and missed work cost €1.0M last year. Basis: owners spend 800 hours a month on upkeep and the staff who use the files 300 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to replace one", value: "6 months", caption: "From request to a supported app when IT builds it today", visual: { kind: "cells", count: 6 } },
      {
        id: "M2", name: "Upkeep effort", value: "1,100 h", unit: "a month", caption: "Time spent pasting data, fixing formulas and checking",
        visual: { kind: "split", legend: true, parts: [{ label: "Owners · 800 h", share: 72.7 }, { label: "Users · 300 h", share: 27.3 }] },
      },
      {
        id: "M3", name: "Backed-up spreadsheets", value: "60%", caption: "Critical spreadsheets with a second person who can run them",
        visual: { kind: "progress", share: 60, label: "Backed up", rest: "40% one owner" },
      },
      { id: "M4", name: "Corrected outputs", value: "1 in 6", caption: "Monthly outputs corrected after they were sent", visual: { kind: "ratio", of: 6, icon: RefreshCcw } },
      {
        id: "M5", name: "Cost of errors", value: "€1.0M", unit: "a year", caption: "Missed visits and renewals, wrong invoices and rotas",
        visual: {
          kind: "bars",
          items: [
            { label: "Visits", value: 400, display: "€400k" },
            { label: "Renewals", value: 300, display: "€300k" },
            { label: "Invoices", value: 200, display: "€200k" },
            { label: "Other", value: 100, display: "€100k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€150k", unit: "a year", caption: "Spreadsheet add-ons and app-builder seats: 125 at €100 a month", visual: { kind: "units", count: 125, columns: 25 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the factory is live.",
  },

  solution: {
    title: "One factory rebuilds a spreadsheet as an app in 2 weeks.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "Microsoft 365", icon: FileSpreadsheet },
      { name: "Entra ID", icon: KeyRound },
      { name: "Jira", icon: ListChecks },
      { name: "Business systems", icon: Database },
    ],
    modules: [
      { name: "Spreadsheet inventory", text: "All 60 ranked by risk and hours", icon: ListOrdered },
      { name: "AI-drafted app specs", text: "Owner reviews the spec before the build", icon: Sparkles },
      { name: "Governed rebuild queue", text: "IT approves each build; hours freed tracked", icon: Workflow },
      { name: "Approval and audit trail", text: "Retired files locked; every change logged", icon: BadgeCheck },
    ],
    outputs: ["A rebuilt app every 2 weeks", "Retired files set to read-only"],
    impact: [
      { id: "M1", name: "Time to replace one", from: "6 months", to: "2 weeks", change: "24 weeks sooner" },
      { id: "M2", name: "Upkeep effort a month", from: "1,100 h", to: "300 h", change: "−73%" },
      { id: "M3", name: "Backed-up spreadsheets", from: "60%", to: "100%", change: "+40 points" },
      { id: "M4", name: "Corrected outputs", from: "1 in 6", to: "1 in 50", change: "−88%" },
      { id: "M5", name: "Cost of errors a year", from: "€1.0M", to: "€0.3M", change: "−70%" },
      { id: "M6", name: "Licence spend a year", from: "€150k", to: "€0", change: "Add-ons retired" },
    ],
    capability: "every critical process with a backup owner, live data and an audit trail. Neither is possible with emailed spreadsheets today.",
  },

  financial: {
    benefits: [
      {
        name: "Errors avoided", driver: "Avoiding 35% of the €1.0M in year 1, 70% after", metric: "M5", values: [350, 700, 700],
        basis: "35% of the €1.0M lost to spreadsheet errors and missed work is avoided in year 1, 70% from year 2.",
      },
      {
        name: "Hires avoided as work grows", driver: "1, 3, then 4 analyst hires not needed, at €75k", metric: "M2", values: [75, 225, 300],
        basis: "Work grows 24% over three years, so the teams that own these spreadsheets would need about 14 more people. Released owner time (about 4.4 full-time people) absorbs part of that, so 1, 3 and then 4 hires at €75k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Staff time released", driver: "2,400 user hours a year at €58", metric: "M2", values: [84, 139, 139],
        basis: "The staff who use these files spend two-thirds less time on them: 2,400 hours a year at €58 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "125 add-on seats switched off mid-year 1", metric: "M6", values: [75, 150, 150],
        basis: "125 spreadsheet add-on and app-builder seats at €100 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "106 fewer corrected outputs a year", metric: "M4", values: [30, 49, 49],
        basis: "Corrected outputs fall from 1 in 6 to 1 in 50 of 720 a year: 106 fewer at 8 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [200, 100, 100],
    kpis: [
      { icon: Zap, value: "73%", label: "of spreadsheet upkeep hours automated" },
      { icon: CalendarClock, value: "24 weeks", label: "sooner to replace one, 6 months to 2 weeks" },
      { icon: RefreshCcw, value: "−88%", label: "corrected outputs, 1 in 6 to 1 in 50" },
      { icon: UserPlus, value: "4 hires", label: "avoided as work grows 24%, no redundancies" },
      { icon: Wallet, value: "€150k", label: "a year of licences retired" },
    ],
    proof: "A US real-estate marketplace: about 600 employees built 7,000+ apps on Replit in a year.",
  },

  why: {
    title: "Governed by IT, built by the business, live in weeks.",
    buildLead: "For this factory",
    build: "built by two business analysts with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with the 5 riskiest spreadsheets retired.",
    tasks: [
      { name: "Build", text: "Two business analysts build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Technician rota and subcontractor invoices rebuilt", bar: "First 2 rebuilt", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "Next 3 high-risk spreadsheets rebuilt and retired", bar: "5 high-risk retired", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "5 riskiest spreadsheets set to read-only · Fri 5 Feb" },
    decision: "Approve €200k for year 1 and start on 4 January 2027.",
    owner: "Sofia Rinaldi, IT & Digital",
  },
};

export default businessCase;
