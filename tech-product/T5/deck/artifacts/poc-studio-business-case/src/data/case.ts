// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Blocks, Building2, CalendarClock, Clock3, Database, Hammer, Library, Mail, Palette, Presentation,
  RefreshCcw, SearchCheck, Sparkles, Target, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Tech & Product",
  tagline: "A tailored, approved walkthrough for every prospect, prepared in 4 hours instead of 4 days.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Every prospect walkthrough is built from scratch in 4 days.",
    heading: "A prospect walkthrough today",
    scale: "Working day of preparation",
    columns: ["1", "2", "3", "4", "5"],
    phases: [
      { start: 1, span: 1, name: "Brief", text: "Needs pulled from notes and emails", icon: Mail },
      { start: 2, span: 2, name: "Build", text: "Screens and data built from scratch", icon: Hammer },
      { start: 4, span: 1, name: "Review", text: "Claims checked by the sales manager", icon: SearchCheck },
      { start: 5, span: 1, name: "Meet", text: "Shown to the prospect on day 5", icon: Presentation },
    ],
    stats: [
      {
        icon: Clock3, value: "7,200 h", label: "of walkthrough preparation a year", text: "Solutions engineers and sales managers, 180 bids",
        visual: { kind: "people", count: 4.4, label: "≈ 4.4 full-time people" },
      },
      {
        icon: CalendarClock, value: "4 days", label: "to prepare each walkthrough", text: "Smaller bids get a generic deck instead",
        visual: { kind: "journey", points: ["Meeting booked", "Day 2", "Ready, day 4"] },
      },
      {
        icon: TriangleAlert, value: "€480k", label: "a year on agency-built POCs", text: "Agencies and contractors for the complex bids",
        visual: { kind: "chips", items: ["Agency builds", "Contractor hours", "Rushed fixes"] },
      },
    ],
    basis:
      "Kestrel bids for about 180 contracts a year. Each tailored walkthrough takes 4 working days: needs are pulled from notes and emails, screens and data are built from scratch, and the sales manager checks every claim before the meeting. That is about 7,200 hours a year, roughly 4.4 full-time people, and complex bids add €480k a year of agency and contractor builds. Basis: 14 solutions engineers spend 500 hours a month and sales managers 100 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to prepare", value: "4 days", caption: "Working days to prepare a tailored walkthrough for one prospect", visual: { kind: "cells", count: 4 } },
      {
        id: "M2", name: "Preparation effort", value: "600 h", unit: "a month", caption: "Solutions engineers building and sales managers reviewing",
        visual: { kind: "split", legend: true, parts: [{ label: "Engineers · 500 h", share: 83.3 }, { label: "Managers · 100 h", share: 16.7 }] },
      },
      {
        id: "M3", name: "Win rate", value: "22%", caption: "Competitive bids won where a walkthrough was shown",
        visual: { kind: "progress", share: 22, label: "Won", rest: "78% lost" },
      },
      { id: "M4", name: "Packs corrected", value: "1 in 5", caption: "Packs corrected after review for a wrong claim or name", visual: { kind: "ratio", of: 5, icon: RefreshCcw } },
      {
        id: "M5", name: "Agency spend", value: "€480k", unit: "a year", caption: "Agencies and contractors building complex POCs",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 100, display: "€100k" },
            { label: "Q2", value: 140, display: "€140k" },
            { label: "Q3", value: 110, display: "€110k" },
            { label: "Q4", value: 130, display: "€130k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€84k", unit: "a year", caption: "Presentation and walkthrough tools: 35 seats at €200 a month", visual: { kind: "units", count: 35, columns: 35 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the studio is live.",
  },

  solution: {
    title: "One studio prepares a tailored walkthrough in 4 hours.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "CRM", icon: Building2 },
      { name: "Proposal library", icon: Library },
      { name: "Brand kit", icon: Palette },
      { name: "Service data", icon: Database },
    ],
    modules: [
      { name: "Reusable modules", text: "Energy, compliance and repairs, ready to combine", icon: Blocks },
      { name: "Prospect set-up", text: "Sites and priorities filled in from the CRM", icon: Target },
      { name: "AI-drafted talk tracks", text: "Tour and talk track drafted for review", icon: Sparkles },
      { name: "Approval and audit trail", text: "Every claim approved; prospects kept apart", icon: BadgeCheck },
    ],
    outputs: ["Tailored walkthrough in 4 hours", "Every claim approved before use"],
    impact: [
      { id: "M1", name: "Time to prepare", from: "4 days", to: "4 hours", change: "3.5 days sooner" },
      { id: "M2", name: "Preparation effort a month", from: "600 h", to: "115 h", change: "−81%" },
      { id: "M3", name: "Win rate", from: "22%", to: "27%", change: "+5 points" },
      { id: "M4", name: "Packs corrected", from: "1 in 5", to: "1 in 40", change: "−88%" },
      { id: "M5", name: "Agency spend a year", from: "€480k", to: "€96k", change: "−80%" },
      { id: "M6", name: "Licence spend a year", from: "€84k", to: "€0", change: "Tools retired" },
    ],
    capability: "a tailored walkthrough for every bid, from a growing library of approved modules. Neither is possible from scratch today.",
  },

  financial: {
    benefits: [
      {
        name: "Agency spend avoided", driver: "Avoiding 40% of the €480k in year 1, 80% after", metric: "M5", values: [192, 384, 384],
        basis: "40% of the €480k spent on agency and contractor POCs is avoided in year 1, 80% from year 2.",
      },
      {
        name: "Hires avoided as bids grow", driver: "1, 2, then 3 solutions-engineer hires not needed, at €110k", metric: "M2", values: [110, 220, 330],
        basis: "Bid volume grows 24% over three years, so the 14 solutions engineers would need about 3 more colleagues. Released engineering time (about 3.1 full-time people) absorbs that growth, so 1, 2 and then 3 hires at €110k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "720 sales-manager hours a year at €80", metric: "M2", values: [35, 58, 58],
        basis: "Sales managers spend 60% less time reviewing packs: 720 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "35 tool seats switched off mid-year 1", metric: "M6", values: [42, 84, 84],
        basis: "35 presentation and walkthrough tool seats at €200 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "31 fewer corrected packs a year", metric: "M4", values: [13, 22, 22],
        basis: "Corrected packs fall from 1 in 5 to 1 in 40 of 180 a year: 31 fewer at 12 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [150, 75, 75],
    kpis: [
      { icon: Zap, value: "81%", label: "of preparation hours automated" },
      { icon: CalendarClock, value: "4 hours", label: "per walkthrough, down from 4 days" },
      { icon: RefreshCcw, value: "−88%", label: "corrected packs, 1 in 5 to 1 in 40" },
      { icon: UserPlus, value: "3 hires", label: "avoided as bids grow 24%, no redundancies" },
      { icon: Wallet, value: "€84k", label: "a year of licences retired" },
    ],
    proof: "A US defence software firm cut its bid costs about 20x.",
  },

  why: {
    title: "Governed by IT, built by Sales, live in weeks.",
    buildLead: "For this studio",
    build: "built by two solutions engineers with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with a tailored walkthrough for every bid.",
    tasks: [
      { name: "Build", text: "Two solutions engineers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "January's 3 prospect meetings prepared in it", bar: "3 prospect meetings", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 14 solutions engineers and 40 sellers", bar: "Every bid from February", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.4, label: "First walkthrough ready in 4 hours · Wed 3 Feb" },
    decision: "Approve €150k for year 1 and start on 4 January 2027.",
    owner: "Ines Morel, Sales & Marketing Director",
  },
};

export default businessCase;
