// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, CalendarClock, Clock3, Code, Component, Hourglass, ListChecks, PenTool, RefreshCcw, SearchCheck,
  Sparkles, TriangleAlert, UserPlus, Users, Wallet, Workflow, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Tech & Product",
  tagline: "Every new design turned into a working flow that users can try within 2 days.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "New designs reach users only after engineers build them.",
    heading: "A new screen design today",
    scale: "Weeks from design sign-off",
    columns: ["1", "2", "3", "4", "5", "6", "7", "8"],
    phases: [
      { start: 1, span: 1, name: "Design", text: "Static screens signed off", icon: PenTool },
      { start: 2, span: 3, name: "Queue", text: "Waits for an engineering sprint", icon: Hourglass },
      { start: 5, span: 3, name: "Build", text: "Coded; missing states found late", icon: Code },
      { start: 8, span: 1, name: "Research", text: "Users try it in week 8", icon: Users },
    ],
    stats: [
      {
        icon: Clock3, value: "10,300 h", label: "of handoff and rework a year", text: "Engineers and designers redoing screens and states",
        visual: { kind: "people", count: 6.3, label: "≈ 6.3 full-time people" },
      },
      {
        icon: CalendarClock, value: "8 weeks", label: "before a user tries a new design", text: "Research waits until engineers have built it",
        visual: { kind: "journey", points: ["Signed off", "Sprint", "Users, week 8"] },
      },
      {
        icon: TriangleAlert, value: "€900k", label: "a year fixing states after release", text: "Errors, cancellations and accessibility found by users",
        visual: { kind: "chips", items: ["Error states", "Cancel and move", "Accessibility"] },
      },
    ],
    basis:
      "A new design waits 8 weeks before users can try it: static screens are signed off, queued for an engineering sprint and coded, and missing error, cancel and accessibility states are found late. That is about 10,300 hours a year of handoff and rework, roughly 6.3 full-time people, and €900k a year goes on fixing missing states after release. Basis: engineers spend 560 hours a month building research versions and redoing screens, and 22 designers spend 300 hours on handoff documents and rework.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Time to user research", value: "8 weeks", caption: "From design sign-off until users can try the flow",
        visual: { kind: "cells", count: 8, labels: ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"] },
      },
      {
        id: "M2", name: "Handoff effort", value: "860 h", unit: "a month", caption: "Time spent building research versions and redoing screens",
        visual: { kind: "split", legend: true, parts: [{ label: "Engineers · 560 h", share: 65.1 }, { label: "Designers · 300 h", share: 34.9 }] },
      },
      {
        id: "M3", name: "States covered", value: "55%", caption: "Error, empty and recovery states designed before build",
        visual: { kind: "progress", share: 55, label: "Covered", rest: "45% found late" },
      },
      { id: "M4", name: "Screens reworked", value: "1 in 5", caption: "Screens reworked after release", visual: { kind: "ratio", of: 5, icon: RefreshCcw } },
      {
        id: "M5", name: "Post-release fixes", value: "€900k", unit: "a year", caption: "Engineering spent fixing missing states after release",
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
      { id: "M6", name: "Licence spend", value: "€72k", unit: "a year", caption: "Prototyping and handoff plug-ins: 40 seats at €150 a month", visual: { kind: "units", count: 40, columns: 20 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the builder is live.",
  },

  solution: {
    title: "One builder turns designs into flows users try in 2 days.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "Design files", icon: PenTool },
      { name: "Design system", icon: Component },
      { name: "Backlog", icon: ListChecks },
      { name: "Research panel", icon: Users },
    ],
    modules: [
      { name: "Design to working flow", text: "Signed-off screens become a working flow", icon: Workflow },
      { name: "Missing-state check", text: "Every error, empty and cancel state listed", icon: SearchCheck },
      { name: "AI-drafted research pack", text: "Tasks and questions drafted for review", icon: Sparkles },
      { name: "Approval and audit trail", text: "Design lead approves; every change logged", icon: BadgeCheck },
    ],
    outputs: ["Users try new designs in 2 days", "Missing states fixed before build"],
    impact: [
      { id: "M1", name: "Time to user research", from: "8 weeks", to: "2 days", change: "38 days sooner" },
      { id: "M2", name: "Handoff effort a month", from: "860 h", to: "260 h", change: "−70%" },
      { id: "M3", name: "States covered", from: "55%", to: "95%", change: "+40 points" },
      { id: "M4", name: "Screens reworked", from: "1 in 5", to: "1 in 25", change: "−80%" },
      { id: "M5", name: "Post-release fixes a year", from: "€900k", to: "€270k", change: "−70%" },
      { id: "M6", name: "Licence spend a year", from: "€72k", to: "€0", change: "Plug-ins retired" },
    ],
    capability: "research on every design before production code is written, and a library of approved flows to reuse. Neither is possible with static screens today.",
  },

  financial: {
    benefits: [
      {
        name: "Post-release fixes avoided", driver: "Avoiding 35% of the €900k in year 1, 70% after", metric: "M5", values: [315, 630, 630],
        basis: "35% of the €900k spent fixing missing states after release is avoided in year 1, 70% from year 2.",
      },
      {
        name: "Hires avoided as demand grows", driver: "1, 2, then 3 engineering hires not needed, at €95k", metric: "M2", values: [95, 190, 285],
        basis: "Digital demand grows 24% over three years, so the 40-person engineering team would need about 10 more people. Released engineering time (about 3 full-time people) absorbs part of that, so 1, 2 and then 3 hires at €95k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Designer time released", driver: "2,160 designer hours a year at €58", metric: "M2", values: [75, 125, 125],
        basis: "22 designers spend 60% less time on handoff documents and rework: 2,160 hours a year at €58 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "40 plug-in seats switched off mid-year 1", metric: "M6", values: [36, 72, 72],
        basis: "40 prototyping and handoff plug-in seats at €150 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "48 fewer reworked screens a year", metric: "M4", values: [67, 111, 111],
        basis: "Reworked screens fall from 1 in 5 to 1 in 25 of 300 released a year: 48 fewer at 40 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [150, 75, 75],
    kpis: [
      { icon: Zap, value: "70%", label: "of handoff hours automated" },
      { icon: CalendarClock, value: "38 days", label: "sooner research, 8 weeks to 2 days" },
      { icon: RefreshCcw, value: "−80%", label: "reworked screens, 1 in 5 to 1 in 25" },
      { icon: UserPlus, value: "3 hires", label: "avoided as demand grows 24%, no redundancies" },
      { icon: Wallet, value: "€72k", label: "a year of licences retired" },
    ],
    proof: "A travel-management company saved $400k+ and gets software to production twice as fast.",
  },

  why: {
    title: "Governed by IT, built by Product, live in weeks.",
    buildLead: "For this builder",
    build: "built by two product designers with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with users trying designs in 2 days.",
    tasks: [
      { name: "Build", text: "Two product designers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "6 building managers try the booking flow", bar: "Booking flow, 6 managers", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 4 product squads and 22 designers", bar: "All product squads", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.6, label: "First new design with users in 2 days · Thu 4 Feb" },
    decision: "Approve €150k for year 1 and start on 4 January 2027.",
    owner: "Sofia Rinaldi, IT & Digital",
  },
};

export default businessCase;
