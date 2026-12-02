// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Building2, CalendarClock, Clock3, FileText, Landmark, Mail, PenLine, RefreshCcw, Search, Sparkles,
  Ticket, TriangleAlert, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Marketing & Sales",
  tagline: "A sourced, one-page brief for every key account meeting, ready two days ahead.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Each key account meeting takes 4 hours to prepare.",
    heading: "Preparing a key account meeting today",
    scale: "Hours of preparation",
    columns: ["1", "2", "3", "4"],
    phases: [
      { start: 1, span: 1, name: "Gather", text: "Notes, CRM and emails searched", icon: Search },
      { start: 2, span: 1, name: "Check", text: "Contract terms and SLAs read again", icon: FileText },
      { start: 3, span: 1, name: "Ask", text: "Finance asked about late payments", icon: Landmark },
      { start: 4, span: 1, name: "Write", text: "Brief written the night before", icon: PenLine },
    ],
    stats: [
      {
        icon: Clock3, value: "9,600 h", label: "of meeting preparation a year", text: "60 account managers, 2,400 key meetings",
        visual: { kind: "people", count: 5.8, label: "≈ 5.8 full-time people" },
      },
      {
        icon: CalendarClock, value: "1 in 3", label: "renewal meetings without a full brief", text: "Contract obligations or open issues missed",
        visual: { kind: "ratio", of: 3, icon: TriangleAlert },
      },
      {
        icon: TriangleAlert, value: "€1.9M", label: "a year of margin lost at renewal", text: "Lost renewals and price concessions",
        visual: { kind: "chips", items: ["Lost renewals", "Price concessions", "SLA penalties"] },
      },
    ],
    basis:
      "60 account managers prepare about 2,400 key meetings a year. Each brief takes 4 hours: notes, CRM and emails are searched, contract terms and SLAs read again, finance asked about payments, and the brief written the night before. 1 in 3 renewal meetings goes ahead without a full brief. That is about 9,600 hours a year, roughly 5.8 full-time people, and lost renewals and price concessions cost about €1.9M of margin a year. Basis: account managers spend 680 hours a month preparing and finance and service leads 120 hours answering their questions.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to prepare", value: "4 hours", caption: "Preparation time for one key account meeting", visual: { kind: "cells", count: 4 } },
      {
        id: "M2", name: "Preparation effort", value: "800 h", unit: "a month", caption: "Time spent searching, checking and writing briefs",
        visual: { kind: "split", legend: true, parts: [{ label: "Account managers · 680 h", share: 85 }, { label: "Finance and service · 120 h", share: 15 }] },
      },
      {
        id: "M3", name: "Briefs ready 2 days ahead", value: "20%", caption: "Key meetings with a reviewed brief two days before",
        visual: { kind: "progress", share: 20, label: "Ready", rest: "80% last-minute" },
      },
      { id: "M4", name: "Promises corrected", value: "1 in 8", caption: "Meeting commitments corrected later by operations", visual: { kind: "ratio", of: 8, icon: RefreshCcw } },
      {
        id: "M5", name: "Margin lost at renewal", value: "€1.9M", unit: "a year", caption: "Lost renewals and price concessions on key accounts",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.4, display: "€0.4M" },
            { label: "Q2", value: 0.5, display: "€0.5M" },
            { label: "Q3", value: 0.4, display: "€0.4M" },
            { label: "Q4", value: 0.6, display: "€0.6M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€108k", unit: "a year", caption: "Account-research tool: 30 seats at €300 a month", visual: { kind: "units", count: 30, columns: 30 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the builder is live.",
  },

  solution: {
    title: "One brief per key meeting, ready 2 days ahead.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "CRM", icon: Building2 },
      { name: "Contracts", icon: FileText },
      { name: "Service tickets", icon: Ticket },
      { name: "Finance system", icon: Landmark },
    ],
    modules: [
      { name: "Sourced account brief", text: "Contacts, contract and service history, with sources", icon: FileText },
      { name: "Stakeholder priorities", text: "What each person cares about, and why", icon: Users },
      { name: "AI-drafted talking points", text: "Points drafted for the account manager to edit", icon: Sparkles },
      { name: "Approval and audit trail", text: "Service promises checked by operations; logged", icon: BadgeCheck },
    ],
    outputs: ["Brief ready 2 days ahead", "Promises checked before the meeting"],
    impact: [
      { id: "M1", name: "Time to prepare", from: "4 hours", to: "30 min", change: "−88%" },
      { id: "M2", name: "Preparation effort a month", from: "800 h", to: "200 h", change: "−75%" },
      { id: "M3", name: "Briefs ready 2 days ahead", from: "20%", to: "95%", change: "+75 points" },
      { id: "M4", name: "Promises corrected", from: "1 in 8", to: "1 in 40", change: "−80%" },
      { id: "M5", name: "Margin lost at renewal", from: "€1.9M", to: "€1.1M", change: "−40%" },
      { id: "M6", name: "Licence spend a year", from: "€108k", to: "€0", change: "Tool retired" },
    ],
    capability: "a renewal calendar with risk flags for every key account, 90 days ahead. Neither is possible from scattered notes today.",
  },

  financial: {
    benefits: [
      {
        name: "Renewal margin retained", driver: "Retaining 20% of the €1.9M in year 1, 40% after", metric: "M5", values: [380, 760, 760],
        basis: "20% of the €1.9M of margin lost at renewal is retained in year 1, 40% from year 2. This counts margin, not contract value.",
      },
      {
        name: "Hires avoided as accounts grow", driver: "1, 2, then 3 account-manager hires not needed, at €85k", metric: "M2", values: [85, 170, 255],
        basis: "Key accounts grow 24% over three years, so the 60 account managers would need about 14 more colleagues. Released preparation time (about 3.7 full-time people) absorbs part of that, so 1, 2 and then 3 hires at €85k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Specialist time released", driver: "1,080 finance and service hours a year at €58", metric: "M2", values: [38, 63, 63],
        basis: "Finance and service leads spend 75% less time answering account questions: 1,080 hours a year at €58 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "30 research tool seats switched off mid-year 1", metric: "M6", values: [54, 108, 108],
        basis: "30 account-research tool seats at €300 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "240 fewer corrected commitments a year", metric: "M4", values: [33, 56, 56],
        basis: "Corrected commitments fall from 1 in 8 to 1 in 40 of 2,400 key meetings a year: 240 fewer at 4 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [160, 80, 80],
    kpis: [
      { icon: Zap, value: "75%", label: "of preparation hours automated" },
      { icon: CalendarClock, value: "30 min", label: "per brief, down from 4 hours" },
      { icon: RefreshCcw, value: "−80%", label: "promises corrected, 1 in 8 to 1 in 40" },
      { icon: UserPlus, value: "3 hires", label: "avoided as accounts grow 24%, no redundancies" },
      { icon: Wallet, value: "€108k", label: "a year of licences retired" },
    ],
    proof: "A YC data start-up's AI account-research app helped close a $200k deal.",
  },

  why: {
    title: "Governed by IT, built by Sales, live in weeks.",
    buildLead: "For this brief builder",
    build: "built by two account managers with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with every key meeting briefed 2 days ahead.",
    tasks: [
      { name: "Build", text: "Two account managers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "The 20 largest accounts are prepared in it", bar: "20 largest accounts", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 400 key accounts; 60 managers trained", bar: "All 400 key accounts", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "Every key meeting briefed 2 days ahead · Fri 5 Feb" },
    decision: "Approve €160k for year 1 and start on 4 January 2027.",
    owner: "Ines Morel, Sales & Marketing Director",
  },
};

export default businessCase;
