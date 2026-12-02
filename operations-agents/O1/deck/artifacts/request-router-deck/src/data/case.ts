// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, CalendarCheck, ClipboardList, Clock3, Filter, Globe, Inbox, Receipt, RefreshCcw, Route, Shuffle,
  Sparkles, Stamp, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Operations",
  tagline: "Every request classified and routed in minutes, routine work booked the same day, only exceptions to a manager.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "6,000 requests a month wait in 3 inboxes, sorted by hand.",
    heading: "A site request today",
    scale: "Half-days from arrival",
    columns: ["1", "2", "3", "4"],
    phases: [
      { start: 1, span: 1, name: "Inbox", text: "Lands in one of 3 shared inboxes", icon: Inbox },
      { start: 2, span: 1, name: "Sort", text: "Read and forwarded by a coordinator", icon: Shuffle },
      { start: 3, span: 1, name: "Approve", text: "Routine work waits behind exceptions", icon: Stamp },
      { start: 4, span: 1, name: "Book", text: "Routine job booked on day 2", icon: CalendarCheck },
    ],
    stats: [
      {
        icon: Clock3, value: "14,400 h", label: "of request handling a year", text: "30 coordinators and 15 operations managers",
        visual: { kind: "people", count: 8.7, label: "≈ 8.7 full-time people" },
      },
      {
        icon: TriangleAlert, value: "1 in 8", label: "requests needs a manager", text: "Over €5,000 or safety-related, mixed in with routine work",
        visual: { kind: "ratio", of: 8, icon: TriangleAlert },
      },
      {
        icon: Receipt, value: "€1.0M", label: "a year on urgent purchasing and rework", text: "Rush orders, duplicate jobs and the wrong trade sent",
        visual: { kind: "chips", items: ["Rush orders", "Duplicate jobs", "Wrong trade sent"] },
      },
    ],
    basis:
      "About 6,000 requests a month arrive in 3 shared inboxes. Coordinators read and forward each one by hand, the 1 in 8 that is over €5,000 or safety-related waits for a manager alongside routine work, and routine jobs are booked on day 2. That is about 14,400 hours a year, roughly 8.7 full-time people, and urgent purchasing and rework cost €1.0M a year. Basis: 30 coordinators spend 1,000 hours a month sorting (10 minutes a request) and 15 operations managers 200 hours on approvals.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Time to book", value: "2 days", caption: "Working days from a routine request to a booked job",
        visual: { kind: "cells", count: 4, labels: ["D1 AM", "D1 PM", "D2 AM", "D2 PM"] },
      },
      {
        id: "M2", name: "Handling effort", value: "1,200 h", unit: "a month", caption: "Time spent reading, forwarding and approving requests",
        visual: { kind: "split", legend: true, parts: [{ label: "Coordinators · 1,000 h", share: 83.3 }, { label: "Managers · 200 h", share: 16.7 }] },
      },
      {
        id: "M3", name: "Routed first time", value: "64%", caption: "Requests that reach the right team without a re-route",
        visual: { kind: "progress", share: 64, label: "First time", rest: "36% re-routed" },
      },
      { id: "M4", name: "Duplicate requests", value: "1 in 12", caption: "Requests logged twice from different inboxes", visual: { kind: "ratio", of: 12, icon: RefreshCcw } },
      {
        id: "M5", name: "Urgent purchasing and rework", value: "€1.0M", unit: "a year", caption: "Rush orders, duplicate jobs and the wrong trade sent",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.2, display: "€0.2M" },
            { label: "Q2", value: 0.3, display: "€0.3M" },
            { label: "Q3", value: 0.2, display: "€0.2M" },
            { label: "Q4", value: 0.3, display: "€0.3M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€108k", unit: "a year", caption: "Shared-inbox add-on: 75 seats at €120 a month", visual: { kind: "units", count: 75, columns: 25 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the router is live.",
  },

  solution: {
    title: "One router books routine requests the same day.",
    sourcesLabel: "Connected sources, synced every 5 minutes",
    sources: [
      { name: "Shared inboxes", icon: Inbox },
      { name: "Client portal", icon: Globe },
      { name: "Job system", icon: ClipboardList },
      { name: "Purchasing", icon: Receipt },
    ],
    modules: [
      { name: "Classify every request", text: "Trade, site, value and safety read from each one", icon: Filter },
      { name: "Exception routing", text: "Over €5,000 or safety to a named manager", icon: Route },
      { name: "AI-drafted bookings", text: "Routine jobs drafted for the coordinator to confirm", icon: Sparkles },
      { name: "Approval and audit trail", text: "Every AI proposal reviewed; every step logged", icon: BadgeCheck },
    ],
    outputs: ["Routine work booked same day", "Only exceptions reach a manager"],
    impact: [
      { id: "M1", name: "Time to book", from: "2 days", to: "4 hours", change: "Same day" },
      { id: "M2", name: "Handling effort a month", from: "1,200 h", to: "400 h", change: "−67%" },
      { id: "M3", name: "Routed first time", from: "64%", to: "95%", change: "+31 points" },
      { id: "M4", name: "Duplicate requests", from: "1 in 12", to: "1 in 100", change: "−92%" },
      { id: "M5", name: "Urgent purchasing and rework", from: "€1.0M", to: "€0.4M", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€108k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a live view of demand by site, trade and client, with every exception owned by a named manager. Neither is possible from three inboxes today.",
  },

  financial: {
    benefits: [
      {
        name: "Urgent purchasing avoided", driver: "Avoiding 30% of the €1.0M in year 1, 60% after", metric: "M5", values: [300, 600, 600],
        basis: "30% of the €1.0M spent on rush orders, duplicate jobs and wrong-trade visits is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as requests grow", driver: "1, 3, then 4 coordinator hires not needed, at €55k", metric: "M2", values: [55, 165, 220],
        basis: "Request volume grows 24% over three years, so the 30 coordinators would need about 7 more colleagues. Released coordinator time (about 4.9 full-time people) absorbs most of that, so 1, 3 and then 4 hires at €55k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,560 manager hours a year at €80", metric: "M2", values: [75, 125, 125],
        basis: "15 operations managers spend 65% less time on approvals: 1,560 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "75 shared-inbox seats switched off mid-year 1", metric: "M6", values: [54, 108, 108],
        basis: "75 shared-inbox add-on seats at €120 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "5,280 fewer duplicate requests a year", metric: "M4", values: [46, 77, 77],
        basis: "Duplicate requests fall from 1 in 12 to 1 in 100 of 72,000 a year: 5,280 fewer at 15 minutes and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [160, 80, 80],
    kpis: [
      { icon: Zap, value: "67%", label: "of request-handling hours automated" },
      { icon: CalendarCheck, value: "Same day", label: "routine booking, down from 2 days" },
      { icon: RefreshCcw, value: "−92%", label: "duplicate requests, 1 in 12 to 1 in 100" },
      { icon: UserPlus, value: "4 hires", label: "avoided as requests grow 24%, no redundancies" },
      { icon: Wallet, value: "€108k", label: "a year of licences retired" },
    ],
    proof: "An e-commerce tech company (700+ staff) prioritises 30,000+ tasks a year with its task engines.",
  },

  why: {
    title: "Governed by IT, built by Operations, live in weeks.",
    buildLead: "For this router",
    build: "built by two operations coordinators with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, booking routine requests the same day.",
    tasks: [
      { name: "Build", text: "Two coordinators build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "The Lyon inbox runs through it", bar: "Lyon inbox", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 3 inboxes; 30 coordinators trained in 30 minutes", bar: "All 3 inboxes", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.0, label: "Every request routed through one queue · Mon 1 Feb" },
    decision: "Approve €160k for year 1 and start on 4 January 2027.",
    owner: "Claire Fontaine, Field Operations",
  },
};

export default businessCase;
