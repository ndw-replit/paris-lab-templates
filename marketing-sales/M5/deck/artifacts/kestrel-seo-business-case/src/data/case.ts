// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, BarChart3, BellRing, Building2, Clock3, EyeOff, Library, ListChecks, Mail, PenLine, RefreshCcw, Search,
  Sparkles, TrendingDown, TriangleAlert, UserPlus, Wallet, Zap, CalendarClock,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Marketing & Sales",
  tagline: "Every page that loses visits flagged within a day, and refreshed within a week.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Website visits fell 31% in a month before anyone noticed.",
    heading: "A page losing visits today",
    scale: "Week from the drop",
    columns: ["1", "2", "3", "4", "5", "6"],
    phases: [
      { start: 1, span: 2, name: "Unseen", text: "The drop shows only in the monthly report", icon: EyeOff },
      { start: 3, span: 1, name: "Diagnose", text: "An analyst exports and compares pages", icon: Search },
      { start: 4, span: 1, name: "Brief", text: "An agency briefed by email", icon: Mail },
      { start: 5, span: 2, name: "Rewrite", text: "Page rewritten and reviewed", icon: PenLine },
    ],
    stats: [
      {
        icon: Clock3, value: "7,900 h", label: "of content work a year", text: "12 marketers and 30 service experts",
        visual: { kind: "people", count: 4.8, label: "≈ 4.8 full-time people" },
      },
      {
        icon: TrendingDown, value: "−31%", label: "website visits in one month", text: "Three key service pages lost more than 20%",
        visual: { kind: "journey", points: ["Drop starts", "Monthly report", "Fixed, week 6"] },
      },
      {
        icon: TriangleAlert, value: "€1.3M", label: "a year on agency content and paid search", text: "Paid search bought to replace lost visits",
        visual: { kind: "chips", items: ["Agency rewrites", "Paid search top-up", "Lost enquiries"] },
      },
    ],
    basis:
      "Website visits fell from 8,000 in September to 5,480 in October, down 31%, and three key service pages lost more than 20%. A drop only shows in the monthly report; an analyst then compares pages, an agency is briefed and the page is rewritten, 6 weeks in all. That is about 7,900 hours a year, roughly 4.8 full-time people, and €1.3M a year goes on agency content and paid search bought to replace lost visits. Basis: 12 marketers spend 420 hours a month on content and 30 service experts 240 hours reviewing technical advice.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to refresh a page", value: "6 weeks", caption: "From a traffic drop to a refreshed, approved page", visual: { kind: "cells", count: 6 } },
      {
        id: "M2", name: "Content effort", value: "660 h", unit: "a month", caption: "Time spent analysing, briefing, writing and reviewing",
        visual: { kind: "split", legend: true, parts: [{ label: "Marketers · 420 h", share: 63.6 }, { label: "Service experts · 240 h", share: 36.4 }] },
      },
      {
        id: "M3", name: "Pages up to date", value: "45%", caption: "Service pages reviewed in the last 6 months",
        visual: { kind: "progress", share: 45, label: "Up to date", rest: "55% stale" },
      },
      { id: "M4", name: "Pages rewritten", value: "1 in 4", caption: "Pages sent back after a technical review", visual: { kind: "ratio", of: 4, icon: RefreshCcw } },
      {
        id: "M5", name: "Agency and paid search", value: "€1.3M", unit: "a year", caption: "Agency rewrites and paid search bought to replace visits",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.3, display: "€0.3M" },
            { label: "Q2", value: 0.3, display: "€0.3M" },
            { label: "Q3", value: 0.3, display: "€0.3M" },
            { label: "Q4", value: 0.4, display: "€0.4M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€72k", unit: "a year", caption: "SEO and content tools: 20 seats at €300 a month", visual: { kind: "units", count: 20, columns: 20 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the studio is live.",
  },

  solution: {
    title: "One studio refreshes a falling page in 1 week, not 6.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "Web analytics", icon: BarChart3 },
      { name: "Search console", icon: Search },
      { name: "Content library", icon: Library },
      { name: "CRM", icon: Building2 },
    ],
    modules: [
      { name: "Traffic-drop alerts", text: "Pages falling more than 20% flagged daily", icon: BellRing },
      { name: "Editorial checklist", text: "Each likely cause marked as a hypothesis", icon: ListChecks },
      { name: "AI-drafted refreshes", text: "Pages drafted for expert review", icon: Sparkles },
      { name: "Approval and audit trail", text: "Technical advice approved by a specialist", icon: BadgeCheck },
    ],
    outputs: ["Drops flagged within a day", "Pages refreshed in 1 week"],
    impact: [
      { id: "M1", name: "Time to refresh a page", from: "6 weeks", to: "1 week", change: "5 weeks sooner" },
      { id: "M2", name: "Content effort a month", from: "660 h", to: "200 h", change: "−70%" },
      { id: "M3", name: "Pages up to date", from: "45%", to: "90%", change: "+45 points" },
      { id: "M4", name: "Pages rewritten", from: "1 in 4", to: "1 in 20", change: "−80%" },
      { id: "M5", name: "Agency and paid search", from: "€1.3M", to: "€0.5M", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€72k", to: "€0", change: "Tools retired" },
    ],
    capability: "a daily view of which pages bring enquiries and which are slipping. Neither is possible from a monthly report today.",
  },

  financial: {
    benefits: [
      {
        name: "Agency and paid search avoided", driver: "Avoiding 30% of the €1.3M in year 1, 60% after", metric: "M5", values: [390, 780, 780],
        basis: "30% of the €1.3M spent on agency rewrites and paid search to replace lost visits is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as content grows", driver: "1, 1, then 2 content hires not needed, at €70k", metric: "M2", values: [70, 70, 140],
        basis: "Content volume grows 24% over three years, so the 12 marketers would need about 3 more colleagues. Released marketing time (about 2.1 full-time people) absorbs most of that, so 1, 1 and then 2 hires at €70k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Expert time released", driver: "2,020 service-expert hours a year at €58", metric: "M2", values: [70, 117, 117],
        basis: "30 service experts spend 70% less time reviewing content: 2,020 hours a year at €58 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "20 SEO tool seats switched off mid-year 1", metric: "M6", values: [36, 72, 72],
        basis: "20 SEO and content tool seats at €300 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "96 fewer rewritten pages a year", metric: "M4", values: [20, 33, 33],
        basis: "Rewritten pages fall from 1 in 4 to 1 in 20 of 480 pages a year: 96 fewer at 6 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [150, 75, 75],
    kpis: [
      { icon: Zap, value: "70%", label: "of content hours automated" },
      { icon: CalendarClock, value: "1 week", label: "to refresh a page, down from 6" },
      { icon: RefreshCcw, value: "−80%", label: "pages rewritten, 1 in 4 to 1 in 20" },
      { icon: UserPlus, value: "2 hires", label: "avoided as content grows 24%, no redundancies" },
      { icon: Wallet, value: "€72k", label: "a year of licences retired" },
    ],
    proof: "A media group lifted SEO 26% and Google Discover referrals from 850k to 1.3M in a month.",
  },

  why: {
    title: "Governed by IT, built by Marketing, live in weeks.",
    buildLead: "For this studio",
    build: "built by two content managers with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, refreshing a falling page within a week.",
    tasks: [
      { name: "Build", text: "Two content managers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "The 3 pages that fell most are refreshed in it", bar: "3 priority pages", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 480 pages; 12 marketers trained in 30 minutes", bar: "All 480 pages", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "First drop flagged and fixed within a week · Fri 5 Feb" },
    decision: "Approve €150k for year 1 and start on 4 January 2027.",
    owner: "Ines Morel, Sales & Marketing Director",
  },
};

export default businessCase;
