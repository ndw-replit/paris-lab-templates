// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Banknote, BellRing, CalendarClock, CalendarDays, Clock3, Landmark, Mail, PenLine, RefreshCcw, Scale,
  Sparkles, Stamp, TriangleAlert, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Finance",
  tagline: "Every close task, owner and blocker on one calendar, closing in 5 days instead of 10.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "The month-end close takes 10 days, tracked by email.",
    heading: "The month-end close today",
    scale: "Working day after month end",
    columns: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"],
    phases: [
      { start: 1, span: 3, name: "Post and accrue", text: "Journals and accruals for 12 entities", icon: PenLine },
      { start: 4, span: 3, name: "Reconcile", text: "Balance-sheet reconciliations in 60 spreadsheets", icon: Scale },
      { start: 7, span: 2, name: "Chase", text: "Late tasks chased by email and chat", icon: Mail },
      { start: 9, span: 2, name: "Report", text: "Group pack signed off on day 10", icon: Stamp },
    ],
    stats: [
      {
        icon: Clock3, value: "8,400 h", label: "of tracking and chasing a year", text: "Close managers, 60 task owners and business managers",
        visual: { kind: "people", count: 5.1, label: "≈ 5.1 full-time people" },
      },
      {
        icon: CalendarClock, value: "10 days", label: "to close the books", text: "Half of every month is spent on the month before",
        visual: { kind: "journey", points: ["Month end", "Day 5", "Closed, day 10"] },
      },
      {
        icon: TriangleAlert, value: "€480k", label: "a year on outside close help", text: "Contractors and audit overruns when the close slips",
        visual: { kind: "chips", items: ["Contractors", "Audit overruns", "Late adjustments"] },
      },
    ],
    basis:
      "The close takes 10 working days. Journals and accruals for 12 entities take three days, reconciliations in 60 spreadsheets another three, then late tasks are chased by email until the group pack is signed off on day 10. Tracking and chasing 420 close tasks takes about 8,400 hours a year, roughly 5.1 full-time people, and slipping closes cost €480k a year in contractors and audit overruns. Basis: close managers spend 280 hours a month, 60 task owners 300 hours and business managers 120 hours on status updates, chasing and meetings.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to close", value: "Day 10", caption: "Working days after month end until the group pack is signed off", visual: { kind: "cells", count: 10 } },
      {
        id: "M2", name: "Coordination effort", value: "700 h", unit: "a month", caption: "Time spent updating checklists, chasing and in status meetings",
        visual: {
          kind: "split", legend: true,
          parts: [{ label: "Close managers · 280 h", share: 40 }, { label: "Task owners · 300 h", share: 42.9 }, { label: "Managers · 120 h", share: 17.1 }],
        },
      },
      {
        id: "M3", name: "Tasks on time", value: "72%", caption: "Close tasks finished by their due day",
        visual: { kind: "progress", share: 72, label: "On time", rest: "28% late" },
      },
      { id: "M4", name: "Reopened accounts", value: "1 in 7", caption: "Balance-sheet accounts reopened after review", visual: { kind: "ratio", of: 7, icon: RefreshCcw } },
      {
        id: "M5", name: "Outside close help", value: "€480k", unit: "a year", caption: "Contractors and audit overruns when the close slips",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 140, display: "€140k" },
            { label: "Q2", value: 90, display: "€90k" },
            { label: "Q3", value: 100, display: "€100k" },
            { label: "Q4", value: 150, display: "€150k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€210k", unit: "a year", caption: "Close-management add-on: 70 seats at €250 a month", visual: { kind: "units", count: 70, columns: 35 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the tracker is live.",
  },

  solution: {
    title: "One tracker takes the close from 10 days to 5.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "Ledger", icon: Landmark },
      { name: "Bank", icon: Banknote },
      { name: "Payroll", icon: Users },
      { name: "Email", icon: Mail },
    ],
    modules: [
      { name: "Live close calendar", text: "All 420 tasks by day, owner and entity", icon: CalendarDays },
      { name: "Blocker alerts", text: "Late or blocked tasks flagged to the owner", icon: BellRing },
      { name: "AI-drafted daily brief", text: "CFO brief and reminders drafted for approval", icon: Sparkles },
      { name: "Sign-off and audit trail", text: "Preparer and reviewer kept apart; every step logged", icon: BadgeCheck },
    ],
    outputs: ["Group pack signed off by day 5", "Blockers cleared the same day"],
    impact: [
      { id: "M1", name: "Time to close", from: "Day 10", to: "Day 5", change: "5 days sooner" },
      { id: "M2", name: "Coordination a month", from: "700 h", to: "180 h", change: "−74%" },
      { id: "M3", name: "Tasks on time", from: "72%", to: "95%", change: "+23 points" },
      { id: "M4", name: "Reopened accounts", from: "1 in 7", to: "1 in 40", change: "−83%" },
      { id: "M5", name: "Outside close help", from: "€480k", to: "€120k", change: "−75%" },
      { id: "M6", name: "Licence spend a year", from: "€210k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a live view of close status for every entity, and a CFO brief each morning. Neither is possible with checklists and email today.",
  },

  financial: {
    benefits: [
      {
        name: "Outside help avoided", driver: "Cutting 40% of the €480k in year 1, 75% after", metric: "M5", values: [192, 360, 360],
        basis: "40% of the €480k spent on contractors and audit overruns is avoided in year 1, 75% from year 2.",
      },
      {
        name: "Hires avoided as the business grows", driver: "1, 2, then 3 accounting hires not needed, at €85k", metric: "M2", values: [85, 170, 255],
        basis: "Close volume grows 24% over three years, so the 30-person accounting team would need about 7 more people. Released finance time (about 3.1 full-time people) absorbs part of that, so 1, 2 and then 3 hires at €85k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,080 business-manager hours a year at €80", metric: "M2", values: [52, 86, 86],
        basis: "Business managers spend 75% less time on close queries and status meetings: 1,080 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "70 close add-on seats switched off mid-year 1", metric: "M6", values: [105, 210, 210],
        basis: "70 close-management add-on seats at €250 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "850 fewer reopened accounts a year", metric: "M4", values: [44, 74, 74],
        basis: "Reopened accounts fall from 1 in 7 to 1 in 40 across 7,200 account reviews a year: 850 fewer at 1.5 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [160, 80, 80],
    kpis: [
      { icon: Zap, value: "74%", label: "of close-coordination hours automated" },
      { icon: CalendarClock, value: "5 days", label: "sooner close, day 10 to day 5" },
      { icon: RefreshCcw, value: "−83%", label: "reopened accounts, 1 in 7 to 1 in 40" },
      { icon: UserPlus, value: "3 hires", label: "avoided as volume grows 24%, no redundancies" },
      { icon: Wallet, value: "€210k", label: "a year of licences retired" },
    ],
    proof: "A US marketing group built close automation for 15+ business units, aiming to cut each step from 1–3 hours to about 1.",
  },

  why: {
    title: "Governed by IT, built by Finance, live in weeks.",
    buildLead: "For this tracker",
    build: "built by two accountants with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, closing January in 5 working days.",
    tasks: [
      { name: "Build", text: "Two accountants build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "3 entities run the December close in it", bar: "December close, 3 entities", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 12 entities; 60 task owners trained in 30 minutes", bar: "All 420 close tasks", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "January close signed off on day 5 · Fri 5 Feb" },
    decision: "Approve €160k for year 1 and start on 4 January 2027.",
    owner: "Thomas Petit, CFO",
  },
};

export default businessCase;
