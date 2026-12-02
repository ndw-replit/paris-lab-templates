// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, BellRing, CalendarClock, Clock3, FileSpreadsheet, Files, Gauge, Headset, Landmark, Mail, RefreshCcw,
  ShoppingCart, Sparkles, Stamp, TriangleAlert, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Finance",
  tagline: "Every overspend explained and signed off by working day 2.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Overspends are explained 9 working days late, by hand.",
    heading: "The month-end close today",
    scale: "Working day after month end",
    columns: ["1", "2", "3", "4", "5", "6", "7", "8", "9"],
    phases: [
      { start: 1, span: 2, name: "Extract", text: "Ledger copied into 46 spreadsheets", icon: FileSpreadsheet },
      { start: 3, span: 4, name: "Chase", text: "210 budget owners asked to explain variances by email", icon: Mail },
      { start: 7, span: 2, name: "Consolidate", text: "24 packs assembled by hand; 1 in 8 re-issued", icon: Files },
      { start: 9, span: 1, name: "Sign-off", text: "CFO signs off on day 9", icon: Stamp },
    ],
    stats: [
      {
        icon: Clock3, value: "15,800 h", label: "of manual work a year", text: "Finance analysts and 210 budget owners, every month",
        visual: { kind: "people", count: 9.6, label: "≈ 9.6 full-time people" },
      },
      {
        icon: CalendarClock, value: "6 weeks", label: "from overspend to explanation", text: "An overspend early in the month waits for the close",
        visual: { kind: "journey", points: ["Overspend", "Month end", "Explained, day 9"] },
      },
      {
        icon: TriangleAlert, value: "€6.3M", label: "of overspend found too late", text: "Explained only after quarter close in the last 12 months",
        visual: { kind: "chips", items: ["Storm overtime", "Fleet repairs", "Cloud double-running"] },
      },
    ],
    basis:
      "Today the close takes 9 working days. Analysts copy the ledger into 46 spreadsheets, chase 210 budget owners by email and assemble 24 business-unit packs by hand; 1 in 8 is re-issued. That is about 15,800 hours a year, roughly 9.6 full-time people. Because explanations arrive late, €6.3M of overspend was only explained after the quarter had closed. Basis: 28 FP&A analysts spend 32 hours a month each on variance packs (896 h) and 210 budget owners spend 2 hours a month each (420 h).",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to sign-off", value: "Day 9", caption: "Working days after month end until the CFO signs off the variance pack", visual: { kind: "cells", count: 9 } },
      {
        id: "M2", name: "Manual effort", value: "1,316 h", unit: "a month", caption: "Time spent extracting, chasing and consolidating variance explanations",
        visual: { kind: "split", parts: [{ label: "FP&A analysts · 896 h", share: 68.1 }, { label: "Owners · 420 h", share: 31.9 }] },
      },
      {
        id: "M3", name: "Explanations on time", value: "58%", caption: "Flagged cost centres with an approved explanation by the deadline",
        visual: { kind: "progress", share: 58, label: "On time", rest: "42% late or missing" },
      },
      { id: "M4", name: "Re-issued packs", value: "1 in 8", caption: "Monthly business-unit packs corrected and re-sent after review", visual: { kind: "ratio", of: 8, icon: RefreshCcw } },
      {
        id: "M5", name: "Overspend found late", value: "€6.3M", unit: "a year", caption: "Overspend first explained after the quarter had already closed",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 1.2, display: "€1.2M" },
            { label: "Q2", value: 1.9, display: "€1.9M" },
            { label: "Q3", value: 1.4, display: "€1.4M" },
            { label: "Q4", value: 1.8, display: "€1.8M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€240k", unit: "a year", caption: "Commentary add-on for the reporting tool: 180 seats at €111 a month", visual: { kind: "units", count: 180, columns: 36 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the cockpit is live.",
  },

  solution: {
    title: "One cockpit takes sign-off from day 9 to day 2.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "Ledger", icon: Landmark },
      { name: "HR system", icon: Users },
      { name: "Procurement", icon: ShoppingCart },
      { name: "Service desk", icon: Headset },
    ],
    modules: [
      { name: "Live budget vs actuals", text: "All 380 cost centres, refreshed daily", icon: Gauge },
      { name: "Variance flags", text: "Over 5% or €25k goes straight to the owner", icon: BellRing },
      { name: "AI-drafted commentary", text: "Owner input becomes board-ready text", icon: Sparkles },
      { name: "Approval and audit trail", text: "Whoever drafts can't approve; every step logged", icon: BadgeCheck },
    ],
    outputs: ["24 packs signed off by day 2", "Mid-month alerts to owners"],
    impact: [
      { id: "M1", name: "Time to sign-off", from: "Day 9", to: "Day 2", change: "7 days sooner" },
      { id: "M2", name: "Manual effort a month", from: "1,316 h", to: "370 h", change: "−72%" },
      { id: "M3", name: "Explanations on time", from: "58%", to: "95%", change: "+37 points" },
      { id: "M4", name: "Re-issued packs", from: "1 in 8", to: "1 in 50", change: "−84%" },
      { id: "M5", name: "Overspend found late", from: "€6.3M", to: "Near €0", change: "Flagged in 48 h" },
      { id: "M6", name: "Licence spend a year", from: "€240k", to: "€0", change: "Add-on retired" },
    ],
    capability: "mid-month overspend alerts and what-if forecasts for every budget owner. Neither is possible with spreadsheets today.",
  },

  financial: {
    benefits: [
      {
        name: "Overspend avoided", driver: "Acting on 10% of the €6.3M in year 1, 20% after", metric: "M5", values: [630, 1260, 1260],
        basis: "10% of the €6.3M found late is acted on in year 1, 20% from year 2.",
      },
      {
        name: "Hires avoided as the business grows", driver: "2, 4, then 5 FP&A hires not needed, at €95k", metric: "M2", values: [190, 380, 475],
        basis: "Cost centres grow from 380 to 470 (+24%) over three years; released FP&A time (about 4.9 full-time people) absorbs that growth, so 2, 4 and then 5 hires at €95k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "3,276 budget-owner hours a year at €80", metric: "M2", values: [157, 262, 262],
        basis: "3,276 budget-owner hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "180 add-on seats switched off mid-year 1", metric: "M6", values: [120, 240, 240],
        basis: "180 commentary add-on seats at €111 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "30 fewer re-issued packs a year", metric: "M4", values: [25, 42, 42],
        basis: "30 fewer re-issued packs a year at 24 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [250, 120, 120],
    kpis: [
      { icon: Zap, value: "72%", label: "of variance-reporting hours automated" },
      { icon: CalendarClock, value: "7 days", label: "sooner sign-off, day 9 to day 2" },
      { icon: RefreshCcw, value: "−84%", label: "re-issued packs, 1 in 8 to 1 in 50" },
      { icon: UserPlus, value: "5 hires", label: "avoided as volume grows 24%, no redundancies" },
      { icon: Wallet, value: "€240k", label: "a year of licences retired" },
    ],
    proof: "A US media company ($60M revenue) is on track to save $100k a month with its budget app.",
  },

  why: {
    title: "Governed by IT, built by Finance, live in weeks.",
    buildLead: "For this cockpit",
    build: "built by two Finance analysts with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, signing off the January close on day 2.",
    tasks: [
      { name: "Build", text: "Two Finance analysts build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "3 business units run the December close in it", bar: "December close, 3 units", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "24 business units, 210 owners trained in 30 minutes", bar: "All 380 cost centres", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.2, label: "January close signed off on day 2 · Tue 2 Feb" },
    decision: "Approve €250k for year 1 and start on 4 January 2027.",
    owner: "Thomas Petit, CFO",
  },
};

export default businessCase;
