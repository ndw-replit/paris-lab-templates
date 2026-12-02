// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, BellRing, Briefcase, ChartColumn, ClipboardList, Clock3, FileSpreadsheet, Presentation, RefreshCcw,
  Sparkles, Timer, TriangleAlert, UserMinus, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "HR & Talent",
  tagline: "Headcount against plan for every site, every day, with rising leaver trends flagged before gaps open.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Headcount is reported 15 days late, from 4 regional files.",
    heading: "The monthly workforce report today",
    scale: "Working days after month end",
    columns: ["3", "6", "9", "12", "15"],
    phases: [
      { start: 1, span: 1, name: "Collect", text: "Headcount files sent by 4 regions", icon: FileSpreadsheet },
      { start: 2, span: 2, name: "Reconcile", text: "Starters and leavers matched by hand", icon: Users },
      { start: 4, span: 1, name: "Chart", text: "Slides built for the leadership pack", icon: Presentation },
      { start: 5, span: 1, name: "Review", text: "Trends seen 3 weeks after month end", icon: ChartColumn },
    ],
    stats: [
      {
        icon: Clock3, value: "6,600 h", label: "of workforce reporting a year", text: "10 HR analysts and regional managers",
        visual: { kind: "people", count: 4, label: "≈ 4 full-time people" },
      },
      {
        icon: UserMinus, value: "4 of 40", label: "sites losing people faster than they hire", text: "Seen only when the monthly pack arrives",
        visual: { kind: "units", count: 40, columns: 20, mark: 4 },
      },
      {
        icon: TriangleAlert, value: "€2.0M", label: "a year replacing first-year leavers", text: "Recruiting, agency cover and training again",
        visual: { kind: "chips", items: ["Re-hiring", "Agency cover", "Re-training"] },
      },
    ],
    basis:
      "Kestrel's 6,000 staff are reported in 4 regional headcount files. Each month analysts collect the files, match starters and leavers by hand and build slides for the leadership pack, so a site losing people is seen 15 working days after month end; 4 of 40 sites are losing people faster than they hire. That is about 6,600 hours a year, roughly 4 full-time people, and replacing first-year leavers costs €2.0M a year. Basis: 10 HR analysts spend 400 hours a month on reporting and regional managers 150 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Reporting lag", value: "15 days", caption: "Working days from month end to the leadership pack",
        visual: { kind: "cells", count: 3, labels: ["Week 1", "Week 2", "Week 3"] },
      },
      {
        id: "M2", name: "Reporting effort", value: "550 h", unit: "a month", caption: "Time spent collecting, reconciling and charting headcount",
        visual: { kind: "split", legend: true, parts: [{ label: "HR analysts · 400 h", share: 72.7 }, { label: "Regional managers · 150 h", share: 27.3 }] },
      },
      {
        id: "M3", name: "Sites at planned headcount", value: "70%", caption: "Sites within 2% of their planned headcount",
        visual: { kind: "progress", share: 70, label: "At plan", rest: "30% below" },
      },
      { id: "M4", name: "Figures corrected", value: "1 in 5", caption: "Site figures corrected after the pack is sent", visual: { kind: "ratio", of: 5, icon: RefreshCcw } },
      {
        id: "M5", name: "First-year leaver cost", value: "€2.0M", unit: "a year", caption: "Replacing people who leave in their first year",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.5, display: "€0.5M" },
            { label: "Q2", value: 0.4, display: "€0.4M" },
            { label: "Q3", value: 0.6, display: "€0.6M" },
            { label: "Q4", value: 0.5, display: "€0.5M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€90k", unit: "a year", caption: "Analytics add-on: 30 seats at €250 a month", visual: { kind: "units", count: 30, columns: 15 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the dashboard is live.",
  },

  solution: {
    title: "One dashboard shows headcount against plan, every day.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "HR system", icon: Users },
      { name: "Payroll", icon: Wallet },
      { name: "Workforce plan", icon: ClipboardList },
      { name: "Recruiting", icon: Briefcase },
    ],
    modules: [
      { name: "Actual against plan", text: "Headcount by site and role, updated daily", icon: ChartColumn },
      { name: "Leaver trend alerts", text: "Rising leavers flagged by site", icon: BellRing },
      { name: "AI-drafted summaries", text: "Monthly leadership summary drafted for HR to edit", icon: Sparkles },
      { name: "Approval and audit trail", text: "Forecasts labelled; every figure traceable", icon: BadgeCheck },
    ],
    outputs: ["Headcount against plan, daily", "Leaver hotspots flagged early"],
    impact: [
      { id: "M1", name: "Reporting lag", from: "15 days", to: "2 days", change: "−87%" },
      { id: "M2", name: "Reporting effort a month", from: "550 h", to: "160 h", change: "−71%" },
      { id: "M3", name: "Sites at planned headcount", from: "70%", to: "90%", change: "+20 points" },
      { id: "M4", name: "Figures corrected", from: "1 in 5", to: "1 in 50", change: "−90%" },
      { id: "M5", name: "First-year leaver cost", from: "€2.0M", to: "€1.4M", change: "−30%" },
      { id: "M6", name: "Licence spend a year", from: "€90k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a 3-month forward view of headcount by site, so retention and hiring start before gaps open. Neither is possible from monthly files today.",
  },

  financial: {
    benefits: [
      {
        name: "Leaver costs avoided", driver: "Avoiding 15% of the €2.0M in year 1, 30% after", metric: "M5", values: [300, 600, 600],
        basis: "Hotspots are seen in days, not weeks, so retention reviews start sooner: 15% of the €2.0M spent replacing first-year leavers is avoided in year 1, 30% from year 2.",
      },
      {
        name: "Hires avoided as headcount grows", driver: "1, 1, then 2 HR analyst hires not needed, at €65k", metric: "M2", values: [65, 65, 130],
        basis: "Headcount grows 24% over three years, so the 10 HR analysts would need about 2 more colleagues. Released analyst time (about 2.2 full-time people) absorbs that, so 1, 1 and then 2 hires at €65k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,080 regional-manager hours a year at €80", metric: "M2", values: [52, 86, 86],
        basis: "Regional managers spend 60% less time on headcount reporting: 1,080 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "30 analytics add-on seats switched off mid-year 1", metric: "M6", values: [45, 90, 90],
        basis: "30 analytics add-on seats at €250 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "430 fewer corrected figures a year", metric: "M4", values: [15, 25, 25],
        basis: "Corrected site figures fall from 1 in 5 to 1 in 50 of 2,400 a year: about 430 fewer at 1 hour and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [140, 70, 70],
    kpis: [
      { icon: Zap, value: "71%", label: "of reporting hours automated" },
      { icon: Timer, value: "2 days", label: "reporting lag, down from 15" },
      { icon: RefreshCcw, value: "−90%", label: "corrected figures, 1 in 5 to 1 in 50" },
      { icon: UserPlus, value: "2 hires", label: "avoided as headcount grows 24%, no redundancies" },
      { icon: Wallet, value: "€90k", label: "a year of licences retired" },
    ],
    proof: "A US franchise chain built staffing and store apps; pilot stores reported +30% revenue.",
  },

  why: {
    title: "Governed by IT, built by HR, live in weeks.",
    buildLead: "For this dashboard",
    build: "built by two HR analysts with Replit Agent, signed in through company SSO, with employee data scoped by role, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with headcount against plan every day.",
    tasks: [
      { name: "Build", text: "Two HR analysts build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Grenoble's leadership team reviews it weekly", bar: "Grenoble region", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 4 regions; 10 analysts trained in 30 minutes", bar: "All 4 regions", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.2, label: "January report ready 2 days after month end · Tue 2 Feb" },
    decision: "Approve €140k for year 1 and start on 4 January 2027.",
    owner: "Lea Garnier, HR Director",
  },
};

export default businessCase;
