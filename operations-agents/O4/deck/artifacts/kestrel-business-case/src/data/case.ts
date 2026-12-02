// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, BellRing, Building2, CalendarDays, ClipboardList, Clock3, Database, FileSpreadsheet, FileText, Mail,
  PhoneCall, QrCode, RefreshCcw, Sparkles, TriangleAlert, UserPlus, Wallet, Wrench, Zap, CalendarCheck,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Operations",
  tagline: "Every asset in one register, with each service planned before it falls due, safety-critical assets first.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "1 in 8 of our 8,000 assets is overdue for service.",
    heading: "The monthly service plan today",
    scale: "Week of the month",
    columns: ["1", "2", "3", "4"],
    phases: [
      { start: 1, span: 1, name: "Export", text: "Due dates pulled from 40 site spreadsheets", icon: FileSpreadsheet },
      { start: 2, span: 1, name: "Check", text: "Service records confirmed by phone", icon: PhoneCall },
      { start: 3, span: 1, name: "Plan", text: "Visits planned site by site", icon: CalendarDays },
      { start: 4, span: 1, name: "Chase", text: "Overdue items chased by email", icon: Mail },
    ],
    stats: [
      {
        icon: Clock3, value: "10,300 h", label: "of maintenance admin a year", text: "35 maintenance planners and 12 site managers",
        visual: { kind: "people", count: 6.3, label: "≈ 6.3 full-time people" },
      },
      {
        icon: TriangleAlert, value: "1 in 8", label: "assets overdue for service", text: "Including generators and lifts that are safety-critical",
        visual: { kind: "ratio", of: 8, icon: TriangleAlert },
      },
      {
        icon: Wrench, value: "€1.6M", label: "a year on breakdowns and emergency repairs", text: "Call-outs, hire equipment and client penalties",
        visual: { kind: "chips", items: ["Emergency call-outs", "Hire equipment", "Client penalties"] },
      },
    ],
    basis:
      "Kestrel maintains about 8,000 assets across 40 sites, tracked in site spreadsheets. Each month planners pull due dates, confirm service records by phone, plan visits site by site and chase overdue items by email, and 1 in 8 assets is overdue, including safety-critical generators and lifts. That is about 10,300 hours a year, roughly 6.3 full-time people, and breakdowns and emergency repairs cost €1.6M a year. Basis: 35 maintenance planners spend 700 hours a month on admin and 12 site managers 160 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Planning cycle", value: "4 weeks", caption: "Time to build and confirm the monthly service plan",
        visual: { kind: "cells", count: 4, labels: ["W1", "W2", "W3", "W4"] },
      },
      {
        id: "M2", name: "Admin effort", value: "860 h", unit: "a month", caption: "Time spent tracking, planning and chasing services",
        visual: { kind: "split", legend: true, parts: [{ label: "Planners · 700 h", share: 81.4 }, { label: "Site managers · 160 h", share: 18.6 }] },
      },
      {
        id: "M3", name: "Services on time", value: "74%", caption: "Planned services done by their due date",
        visual: { kind: "progress", share: 74, label: "On time", rest: "26% late" },
      },
      { id: "M4", name: "Repeat breakdowns", value: "1 in 9", caption: "Repairs repeated on the same asset within 90 days", visual: { kind: "ratio", of: 9, icon: RefreshCcw } },
      {
        id: "M5", name: "Breakdowns and repairs", value: "€1.6M", unit: "a year", caption: "Emergency call-outs, hire equipment and client penalties",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.5, display: "€0.5M" },
            { label: "Q2", value: 0.3, display: "€0.3M" },
            { label: "Q3", value: 0.3, display: "€0.3M" },
            { label: "Q4", value: 0.5, display: "€0.5M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€150k", unit: "a year", caption: "Maintenance add-on: 50 seats at €250 a month", visual: { kind: "units", count: 50, columns: 25 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the tracker is live.",
  },

  solution: {
    title: "One tracker plans every service before it falls due.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "Site spreadsheets", icon: FileSpreadsheet },
      { name: "Job system", icon: ClipboardList },
      { name: "Supplier contracts", icon: FileText },
      { name: "Site register", icon: Building2 },
    ],
    modules: [
      { name: "One asset register", text: "Every asset, site and due date in one place", icon: Database },
      { name: "Due-date alerts", text: "Safety-critical assets flagged first", icon: BellRing },
      { name: "AI-drafted service plans", text: "Visits grouped by site for planners to approve", icon: Sparkles },
      { name: "QR labels and audit trail", text: "Scanned on site; every service logged", icon: QrCode },
    ],
    outputs: ["Every service booked before due", "Safety-critical assets first"],
    impact: [
      { id: "M1", name: "Planning cycle", from: "4 weeks", to: "Live", change: "Always current" },
      { id: "M2", name: "Admin effort a month", from: "860 h", to: "295 h", change: "−66%" },
      { id: "M3", name: "Services on time", from: "74%", to: "97%", change: "+23 points" },
      { id: "M4", name: "Repeat breakdowns", from: "1 in 9", to: "1 in 25", change: "−64%" },
      { id: "M5", name: "Breakdowns and repairs", from: "€1.6M", to: "€0.8M", change: "−50%" },
      { id: "M6", name: "Licence spend a year", from: "€150k", to: "€0", change: "Add-on retired" },
    ],
    capability: "the condition and cost of every asset by site, so replacements are planned, not forced. Neither is possible from spreadsheets today.",
  },

  financial: {
    benefits: [
      {
        name: "Breakdowns avoided", driver: "Avoiding 25% of the €1.6M in year 1, 50% after", metric: "M5", values: [400, 800, 800],
        basis: "25% of the €1.6M spent on emergency call-outs, hire equipment and client penalties is avoided in year 1, 50% from year 2.",
      },
      {
        name: "Hires avoided as assets grow", driver: "1, 2, then 3 planner hires not needed, at €58k", metric: "M2", values: [58, 116, 174],
        basis: "The asset base grows 24% over three years, so the 35 maintenance planners would need about 8 more colleagues. Released planner time (about 3.4 full-time people) absorbs part of that, so 1, 2 and then 3 hires at €58k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,150 site-manager hours a year at €80", metric: "M2", values: [55, 92, 92],
        basis: "12 site managers spend 60% less time on maintenance admin: 1,150 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "50 maintenance add-on seats switched off mid-year 1", metric: "M6", values: [75, 150, 150],
        basis: "50 maintenance add-on seats at €250 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "320 fewer repeat repairs a year", metric: "M4", values: [45, 74, 74],
        basis: "Repeat breakdowns fall from 1 in 9 to 1 in 25 of 4,500 repairs a year: 320 fewer at 4 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [200, 100, 100],
    kpis: [
      { icon: Zap, value: "66%", label: "of maintenance admin hours automated" },
      { icon: CalendarCheck, value: "Live", label: "service plan, instead of a 4-week cycle" },
      { icon: RefreshCcw, value: "−64%", label: "repeat breakdowns, 1 in 9 to 1 in 25" },
      { icon: UserPlus, value: "3 hires", label: "avoided as assets grow 24%, no redundancies" },
      { icon: Wallet, value: "€150k", label: "a year of licences retired" },
    ],
    proof: "A 155-site car-wash chain cut its utility spend by $2.2M a year with Replit apps.",
  },

  why: {
    title: "Governed by IT, built by Operations, live in weeks.",
    buildLead: "For this tracker",
    build: "built by two maintenance planners with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, booking every service before it falls due.",
    tasks: [
      { name: "Build", text: "Two maintenance planners build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Annecy's sites track their assets in it", bar: "Annecy sites", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 40 sites; 35 planners trained in 30 minutes", bar: "All 40 sites", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "All safety-critical assets back in date · Fri 5 Feb" },
    decision: "Approve €200k for year 1 and start on 4 January 2027.",
    owner: "Claire Fontaine, Field Operations",
  },
};

export default businessCase;
