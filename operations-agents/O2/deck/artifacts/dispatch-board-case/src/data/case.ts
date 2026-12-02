// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, CalendarDays, ClipboardList, Clock3, Download, IdCard, PhoneCall, RefreshCcw, Send, ShieldCheck, Shuffle,
  Sparkles, Timer, TriangleAlert, Truck, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Operations",
  tagline: "Every job, crew and van on one board, with tomorrow's conflicts fixed before 18:00.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Tomorrow's 900 jobs are planned by phone every evening.",
    heading: "Evening planning today",
    scale: "Time of the evening",
    columns: ["16:30", "17:00", "17:30", "18:00"],
    phases: [
      { start: 1, span: 1, name: "Collect", text: "Jobs exported from the job system", icon: Download },
      { start: 2, span: 1, name: "Call", text: "Crews phoned for availability", icon: PhoneCall },
      { start: 3, span: 1, name: "Match", text: "Skills, areas and vans checked from memory", icon: Shuffle },
      { start: 4, span: 1, name: "Send", text: "Plans texted; conflicts found next morning", icon: Send },
    ],
    stats: [
      {
        icon: Clock3, value: "12,500 h", label: "of dispatch planning a year", text: "40 dispatchers and 12 area managers",
        visual: { kind: "people", count: 7.6, label: "≈ 7.6 full-time people" },
      },
      {
        icon: TriangleAlert, value: "15%", label: "of jobs at risk before crews leave", text: "No van, no matching skill or the wrong area",
        visual: { kind: "units", count: 20, columns: 20, mark: 3 },
      },
      {
        icon: Truck, value: "€1.6M", label: "a year on aborted visits and idle crews", text: "Crews sent without the van, skill or access they need",
        visual: { kind: "chips", items: ["Aborted visits", "Idle crew hours", "Return trips"] },
      },
    ],
    basis:
      "Kestrel plans about 900 jobs a day for 300 crews. Every evening dispatchers export tomorrow's jobs, phone crews for availability and match skills, areas and vans from memory, so 15% of jobs are at risk before crews leave. That is about 12,500 hours a year, roughly 7.6 full-time people, and aborted visits and idle crews cost €1.6M a year. Basis: 40 dispatchers spend 880 hours a month planning and 12 area managers 160 hours fixing plans.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Evening planning", value: "90 min", caption: "Time each dispatcher spends planning tomorrow",
        visual: { kind: "cells", count: 3, labels: ["30 min", "60 min", "90 min"] },
      },
      {
        id: "M2", name: "Planning effort", value: "1,040 h", unit: "a month", caption: "Time spent planning crews and fixing conflicts",
        visual: { kind: "split", legend: true, parts: [{ label: "Dispatchers · 880 h", share: 84.6 }, { label: "Area managers · 160 h", share: 15.4 }] },
      },
      {
        id: "M3", name: "First-visit completion", value: "78%", caption: "Jobs finished on the first visit",
        visual: { kind: "progress", share: 78, label: "First visit", rest: "22% back" },
      },
      { id: "M4", name: "Morning re-plans", value: "1 in 10", caption: "Crew plans re-done on the morning of the job", visual: { kind: "ratio", of: 10, icon: RefreshCcw } },
      {
        id: "M5", name: "Aborted visits and idle crews", value: "€1.6M", unit: "a year", caption: "Crew time and travel lost to visits that could not go ahead",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.4, display: "€0.4M" },
            { label: "Q2", value: 0.3, display: "€0.3M" },
            { label: "Q3", value: 0.4, display: "€0.4M" },
            { label: "Q4", value: 0.5, display: "€0.5M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€144k", unit: "a year", caption: "Route-planning add-on: 40 seats at €300 a month", visual: { kind: "units", count: 40, columns: 20 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the board is live.",
  },

  solution: {
    title: "One board catches tomorrow's conflicts before 18:00.",
    sourcesLabel: "Connected sources, synced every 5 minutes",
    sources: [
      { name: "Job system", icon: ClipboardList },
      { name: "Crew rota", icon: CalendarDays },
      { name: "Fleet", icon: Truck },
      { name: "Technician skills", icon: IdCard },
    ],
    modules: [
      { name: "Crew timeline", text: "Every job on one board, crew by crew", icon: CalendarDays },
      { name: "Constraint checks", text: "Skill, area, van and hours checked together", icon: ShieldCheck },
      { name: "AI-drafted fixes", text: "Swaps proposed for the dispatcher to approve", icon: Sparkles },
      { name: "Approval and audit trail", text: "Fixes approved before 18:00; every change logged", icon: BadgeCheck },
    ],
    outputs: ["Conflicts fixed before 18:00", "Crews leave with a clear plan"],
    impact: [
      { id: "M1", name: "Evening planning", from: "90 min", to: "30 min", change: "−67%" },
      { id: "M2", name: "Planning effort a month", from: "1,040 h", to: "350 h", change: "−66%" },
      { id: "M3", name: "First-visit completion", from: "78%", to: "92%", change: "+14 points" },
      { id: "M4", name: "Morning re-plans", from: "1 in 10", to: "1 in 50", change: "−80%" },
      { id: "M5", name: "Aborted visits and idle crews", from: "€1.6M", to: "€0.8M", change: "−50%" },
      { id: "M6", name: "Licence spend a year", from: "€144k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a live view of every crew, van and job, so a gap is fixed the evening before, not on site. Neither is possible by phone today.",
  },

  financial: {
    benefits: [
      {
        name: "Aborted visits avoided", driver: "Avoiding 25% of the €1.6M in year 1, 50% after", metric: "M5", values: [400, 800, 800],
        basis: "25% of the €1.6M of crew time and travel lost to aborted visits is avoided in year 1, 50% from year 2.",
      },
      {
        name: "Hires avoided as jobs grow", driver: "1, 3, then 4 dispatcher hires not needed, at €58k", metric: "M2", values: [58, 174, 232],
        basis: "Job volume grows 24% over three years, so the 40 dispatchers would need about 10 more colleagues. Released dispatcher time (about 4.3 full-time people) absorbs part of that, so 1, 3 and then 4 hires at €58k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,190 area-manager hours a year at €80", metric: "M2", values: [57, 95, 95],
        basis: "12 area managers spend 62% less time fixing plans: 1,190 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "40 route-planning seats switched off mid-year 1", metric: "M6", values: [72, 144, 144],
        basis: "40 route-planning add-on seats at €300 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "5,760 fewer morning re-plans a year", metric: "M4", values: [50, 84, 84],
        basis: "Morning re-plans fall from 1 in 10 to 1 in 50 of 72,000 crew-day plans a year: 5,760 fewer at 15 minutes and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [180, 90, 90],
    kpis: [
      { icon: Zap, value: "66%", label: "of planning hours automated" },
      { icon: Timer, value: "30 min", label: "evening planning, down from 90" },
      { icon: RefreshCcw, value: "−80%", label: "morning re-plans, 1 in 10 to 1 in 50" },
      { icon: UserPlus, value: "4 hires", label: "avoided as jobs grow 24%, no redundancies" },
      { icon: Wallet, value: "€144k", label: "a year of licences retired" },
    ],
    proof: "A helicopter operator's dispatch app can get firefighting crews to a fire about 30 minutes sooner.",
  },

  why: {
    title: "Governed by IT, built by Operations, live in weeks.",
    buildLead: "For this board",
    build: "built by two dispatchers with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with every plan clear before crews leave.",
    tasks: [
      { name: "Build", text: "Two dispatchers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Annecy and Saint-Etienne plan their crews in it", bar: "2 areas", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All areas; 40 dispatchers trained in 30 minutes", bar: "All areas", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "First week with no conflict at departure · Fri 5 Feb" },
    decision: "Approve €180k for year 1 and start on 4 January 2027.",
    owner: "Claire Fontaine, Field Operations",
  },
};

export default businessCase;
