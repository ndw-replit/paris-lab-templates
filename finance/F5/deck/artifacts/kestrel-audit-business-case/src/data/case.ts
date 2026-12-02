// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Banknote, BellRing, Clock3, FileSpreadsheet, IdCard, ListChecks, Mail, Receipt, RefreshCcw, ScanText,
  Search, Sparkles, TriangleAlert, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Finance",
  tagline: "Every payroll and expense line checked against all six policy rules before anyone is paid.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Only 1 in 20 payroll and expense lines is ever checked.",
    heading: "The monthly payroll and expense check today",
    scale: "Working day of the pay cycle",
    columns: ["1", "2", "3", "4", "5", "6", "7", "8"],
    phases: [
      { start: 1, span: 2, name: "Export", text: "15,000 lines exported to spreadsheets", icon: FileSpreadsheet },
      { start: 3, span: 3, name: "Spot-check", text: "Reviewers check 1 line in 20 against six policy rules", icon: Search },
      { start: 6, span: 2, name: "Chase", text: "Receipts and approvals chased by email", icon: Mail },
      { start: 8, span: 1, name: "Pay", text: "Paid on day 8", icon: Banknote },
    ],
    stats: [
      {
        icon: Clock3, value: "9,500 h", label: "of manual review a year", text: "Payroll, finance and 600 approving managers",
        visual: { kind: "people", count: 5.7, label: "≈ 5.7 full-time people" },
      },
      {
        icon: Search, value: "95%", label: "of lines paid unchecked", text: "Only 1 line in 20 is reviewed before payment",
        visual: { kind: "units", count: 20, columns: 20, mark: 1 },
      },
      {
        icon: TriangleAlert, value: "€620k", label: "paid outside policy last year", text: "Found later by audit; most never recovered",
        visual: { kind: "chips", items: ["Over hotel caps", "Unapproved overtime", "Duplicate receipts"] },
      },
    ],
    basis:
      "Each month 15,000 payroll and expense lines are exported to spreadsheets, reviewers check 1 line in 20 against six policy rules, and missing receipts and approvals are chased by email before payment on day 8. That is about 9,500 hours a year, roughly 5.7 full-time people, and €620k was paid outside policy last year. Basis: the payroll and finance team spends 490 hours a month on review and 600 approving managers spend 30 minutes a month each (300 h).",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Lines checked", value: "5%", caption: "Payroll and expense lines checked against all six rules before payment", visual: { kind: "units", count: 20, columns: 20, mark: 1 } },
      {
        id: "M2", name: "Review effort", value: "790 h", unit: "a month", caption: "Time spent exporting, checking and chasing evidence",
        visual: { kind: "split", parts: [{ label: "Payroll and finance · 490 h", share: 62 }, { label: "Managers · 300 h", share: 38 }] },
      },
      {
        id: "M3", name: "Resolved on time", value: "64%", caption: "Flagged lines resolved before the next payroll run",
        visual: { kind: "progress", share: 64, label: "On time", rest: "36% carried over" },
      },
      { id: "M4", name: "Payroll corrections", value: "1 in 60", caption: "Payslips corrected in a later run", visual: { kind: "units", count: 60, columns: 30, mark: 1 } },
      {
        id: "M5", name: "Paid outside policy", value: "€620k", unit: "a year", caption: "Payments outside policy found after audit",
        visual: {
          kind: "bars",
          items: [
            { label: "Hotels", value: 190, display: "€190k" },
            { label: "Overtime", value: 240, display: "€240k" },
            { label: "Duplicates", value: 110, display: "€110k" },
            { label: "Other", value: 80, display: "€80k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€130k", unit: "a year", caption: "Expense-audit add-on: 40 reviewer seats at €270 a month", visual: { kind: "units", count: 40, columns: 20 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the checker is live.",
  },

  solution: {
    title: "One checker covers every line against all six rules.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "Payroll", icon: Users },
      { name: "Expenses", icon: Receipt },
      { name: "Receipts", icon: ScanText },
      { name: "HR system", icon: IdCard },
    ],
    modules: [
      { name: "Every line checked", text: "All 15,000 lines checked against six rules", icon: ListChecks },
      { name: "Exception queue", text: "Each failure shown with its evidence", icon: BellRing },
      { name: "AI-drafted findings", text: "Reviewer notes drafted from the evidence", icon: Sparkles },
      { name: "Decisions and audit trail", text: "Decisions kept; payroll access scoped by role", icon: BadgeCheck },
    ],
    outputs: ["Every line checked by day 3", "Exceptions held before payroll"],
    impact: [
      { id: "M1", name: "Lines checked", from: "5%", to: "100%", change: "Every line" },
      { id: "M2", name: "Review effort a month", from: "790 h", to: "225 h", change: "−72%" },
      { id: "M3", name: "Resolved on time", from: "64%", to: "95%", change: "+31 points" },
      { id: "M4", name: "Payroll corrections", from: "1 in 60", to: "1 in 300", change: "−80%" },
      { id: "M5", name: "Paid outside policy", from: "€620k", to: "€190k", change: "−70%" },
      { id: "M6", name: "Licence spend a year", from: "€130k", to: "€0", change: "Add-on retired" },
    ],
    capability: "rule changes tried on last year's lines before they go live, and policy trends by team. Neither is possible with spot-checks today.",
  },

  financial: {
    benefits: [
      {
        name: "Out-of-policy pay stopped", driver: "Stopping 35% of the €620k in year 1, 70% after", metric: "M5", values: [217, 434, 434],
        basis: "35% of the €620k paid outside policy is stopped before payment in year 1, 70% from year 2.",
      },
      {
        name: "Hires avoided as the business grows", driver: "1, 2, then 3 payroll hires not needed, at €70k", metric: "M2", values: [70, 140, 210],
        basis: "Headcount and claims grow 24% over three years, so the 14-person payroll and finance team would need about 3 more people. Released team time (about 3.0 full-time people) absorbs that growth, so 1, 2 and then 3 hires at €70k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,800 approving-manager hours a year at €80", metric: "M2", values: [86, 144, 144],
        basis: "600 approving managers spend half as long on expense queries and approvals: 1,800 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "40 audit add-on seats switched off mid-year 1", metric: "M6", values: [65, 130, 130],
        basis: "40 expense-audit add-on seats at €270 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "960 fewer payroll corrections a year", metric: "M4", values: [33, 56, 56],
        basis: "Payroll corrections fall from 1 in 60 to 1 in 300 of 72,000 payslips a year: 960 fewer at 1 hour and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [150, 75, 75],
    kpis: [
      { icon: Zap, value: "72%", label: "of review hours automated" },
      { icon: ListChecks, value: "100%", label: "of lines checked, up from 5%" },
      { icon: RefreshCcw, value: "−80%", label: "payroll corrections, 1 in 60 to 1 in 300" },
      { icon: UserPlus, value: "3 hires", label: "avoided as volume grows 24%, no redundancies" },
      { icon: Wallet, value: "€130k", label: "a year of licences retired" },
    ],
    proof: "A US electrical contractor (3,600 staff) cut payroll audits from 4–8 hours a project to near-instant, an 85% efficiency gain.",
  },

  why: {
    title: "Governed by IT, built by Finance, live in weeks.",
    buildLead: "For this checker",
    build: "built by two payroll analysts with Replit Agent, signed in through company SSO, with payroll data scoped by role, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, checking every line from February payroll.",
    tasks: [
      { name: "Build", text: "Two payroll analysts build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "January expenses checked alongside today's review", bar: "January expenses", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, scoped payroll access, audit log, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "Payroll and expenses for all 6,000 staff", bar: "All 15,000 lines a month", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.6, label: "First payroll with every line checked · Thu 4 Feb" },
    decision: "Approve €150k for year 1 and start on 4 January 2027.",
    owner: "Thomas Petit, CFO",
  },
};

export default businessCase;
