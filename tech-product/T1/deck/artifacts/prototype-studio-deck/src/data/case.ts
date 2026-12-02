// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, CalendarClock, ChartColumn, Clock3, FileText, Headset, Hourglass, ListChecks, MessageSquareText,
  MousePointerClick, PenTool, RefreshCcw, Sparkles, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Tech & Product",
  tagline: "Every product idea in front of users as a clickable journey within a day.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Ideas wait 30 working days before anyone can click them.",
    heading: "A product idea today",
    scale: "Weeks from approval",
    columns: ["1", "2", "3", "4", "5", "6"],
    phases: [
      { start: 1, span: 1, name: "Brief", text: "Written up from scattered feedback", icon: FileText },
      { start: 2, span: 2, name: "Queue", text: "Waits for a design and engineering slot", icon: Hourglass },
      { start: 4, span: 2, name: "Design", text: "Static screens reviewed in meetings", icon: PenTool },
      { start: 6, span: 1, name: "Click", text: "Clickable on day 30", icon: MousePointerClick },
    ],
    stats: [
      {
        icon: Clock3, value: "11,200 h", label: "of spec and design work a year", text: "Product team and 120 business reviewers",
        visual: { kind: "people", count: 6.8, label: "≈ 6.8 full-time people" },
      },
      {
        icon: CalendarClock, value: "30 days", label: "before users can click an idea", text: "Users see an idea only once it is designed and built",
        visual: { kind: "journey", points: ["Idea approved", "Day 15", "Clickable, day 30"] },
      },
      {
        icon: TriangleAlert, value: "€1.2M", label: "a year on features dropped later", text: "Built before users saw them, then dropped or rebuilt",
        visual: { kind: "chips", items: ["Unused features", "Rebuilt screens", "Missed needs"] },
      },
    ],
    basis:
      "Each of the 120 ideas approved a year takes 30 working days to become something users can click: it is written up from scattered feedback, waits for a design and engineering slot, then becomes static screens reviewed in meetings. That is about 11,200 hours a year, roughly 6.8 full-time people, and €1.2M of engineering went on features that were dropped or rebuilt after launch. Basis: the 30-person product team spends 660 hours a month on specs and designs, and 120 business reviewers spend 270 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Time to clickable", value: "30 days", caption: "Working days from an approved idea to a journey users can click",
        visual: { kind: "cells", count: 6, labels: ["W1", "W2", "W3", "W4", "W5", "W6"] },
      },
      {
        id: "M2", name: "Spec and design effort", value: "930 h", unit: "a month", caption: "Time spent writing specs, drawing screens and reviewing them",
        visual: { kind: "split", legend: true, parts: [{ label: "Product team · 660 h", share: 71 }, { label: "Reviewers · 270 h", share: 29 }] },
      },
      {
        id: "M3", name: "Ideas validated first", value: "30%", caption: "Ideas put in front of users before engineering starts",
        visual: { kind: "progress", share: 30, label: "Validated", rest: "70% built unseen" },
      },
      { id: "M4", name: "Features reworked", value: "1 in 4", caption: "Features reworked within 3 months of launch", visual: { kind: "ratio", of: 4, icon: RefreshCcw } },
      {
        id: "M5", name: "Build on dropped features", value: "€1.2M", unit: "a year", caption: "Engineering spend on features dropped or rebuilt after launch",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.3, display: "€0.3M" },
            { label: "Q2", value: 0.2, display: "€0.2M" },
            { label: "Q3", value: 0.4, display: "€0.4M" },
            { label: "Q4", value: 0.3, display: "€0.3M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€90k", unit: "a year", caption: "Prototyping and research tools: 60 seats at €125 a month", visual: { kind: "units", count: 60, columns: 30 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the studio is live.",
  },

  solution: {
    title: "One studio takes an idea to a clickable journey in 1 day.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "Client feedback", icon: MessageSquareText },
      { name: "Service desk", icon: Headset },
      { name: "Design files", icon: PenTool },
      { name: "Backlog", icon: ListChecks },
    ],
    modules: [
      { name: "Feedback ranked", text: "Comments grouped and ranked by evidence", icon: ChartColumn },
      { name: "AI-drafted journeys", text: "Clickable screens drafted from the brief", icon: Sparkles },
      { name: "Share with users", text: "Users click through and leave notes", icon: MousePointerClick },
      { name: "Approval and audit trail", text: "Product owner approves; every change logged", icon: BadgeCheck },
    ],
    outputs: ["Clickable journey within 1 day", "Backlog ranked by user evidence"],
    impact: [
      { id: "M1", name: "Time to clickable", from: "30 days", to: "1 day", change: "29 days sooner" },
      { id: "M2", name: "Spec and design a month", from: "930 h", to: "290 h", change: "−69%" },
      { id: "M3", name: "Ideas validated first", from: "30%", to: "90%", change: "+60 points" },
      { id: "M4", name: "Features reworked", from: "1 in 4", to: "1 in 12", change: "−67%" },
      { id: "M5", name: "Dropped features a year", from: "€1.2M", to: "€0.5M", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€90k", to: "€0", change: "Tools retired" },
    ],
    capability: "every idea checked with real users in days, with the evidence attached to the backlog. Neither is possible with static screens today.",
  },

  financial: {
    benefits: [
      {
        name: "Wasted build avoided", driver: "Avoiding 30% of the €1.2M in year 1, 60% after", metric: "M5", values: [360, 720, 720],
        basis: "30% of the €1.2M spent on features later dropped or rebuilt is avoided in year 1, 60% from year 2, because users try each idea first.",
      },
      {
        name: "Hires avoided as demand grows", driver: "1, 2, then 3 product hires not needed, at €90k", metric: "M2", values: [90, 180, 270],
        basis: "Requests for new digital journeys grow 24% over three years, so the 30-person product team would need about 7 more people. Released product time (about 3.4 full-time people) absorbs part of that, so 1, 2 and then 3 hires at €90k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "2,140 reviewer hours a year at €80", metric: "M2", values: [103, 171, 171],
        basis: "120 business reviewers spend two-thirds less time in design reviews: 2,140 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "60 prototyping tool seats switched off mid-year 1", metric: "M6", values: [45, 90, 90],
        basis: "60 prototyping and research tool seats at €125 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "20 fewer reworked features a year", metric: "M4", values: [56, 93, 93],
        basis: "Reworked features fall from 1 in 4 to 1 in 12 of 120 launched a year: 20 fewer at 80 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [180, 90, 90],
    kpis: [
      { icon: Zap, value: "69%", label: "of spec and design hours automated" },
      { icon: CalendarClock, value: "29 days", label: "sooner to clickable, day 30 to day 1" },
      { icon: RefreshCcw, value: "−67%", label: "reworked features, 1 in 4 to 1 in 12" },
      { icon: UserPlus, value: "3 hires", label: "avoided as demand grows 24%, no redundancies" },
      { icon: Wallet, value: "€90k", label: "a year of licences retired" },
    ],
    proof: "A private equity firm ($85bn under management) builds tools in 45 minutes that save its teams 48+ hours a week.",
  },

  why: {
    title: "Governed by IT, built by Product, live in weeks.",
    buildLead: "For this studio",
    build: "built by two product managers with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with every new idea clickable in a day.",
    tasks: [
      { name: "Build", text: "Two product managers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "5 client sites click through the repair journey", bar: "Repair journey, 5 sites", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 30 product staff and 120 reviewers trained", bar: "Every new idea", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.4, label: "Every new idea clickable within 1 day · Wed 3 Feb" },
    decision: "Approve €180k for year 1 and start on 4 January 2027.",
    owner: "Sofia Rinaldi, IT & Digital",
  },
};

export default businessCase;
