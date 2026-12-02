// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Banknote, BellRing, CalendarClock, ChartLine, Clock3, FileSpreadsheet, GitCompare, Landmark, Mail, Receipt,
  RefreshCcw, Scale, Stamp, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Finance",
  tagline: "A 13-week cash forecast refreshed every morning, with every funding option costed.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Cash is forecast once a week, in one fragile spreadsheet.",
    heading: "The weekly cash forecast today",
    scale: "Day of the forecast week",
    columns: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    phases: [
      { start: 1, span: 1, name: "Collect", text: "12 entity files emailed in", icon: Mail },
      { start: 2, span: 2, name: "Rebuild", text: "Receipts and payments re-keyed into one 40-tab workbook", icon: FileSpreadsheet },
      { start: 4, span: 1, name: "Check", text: "Totals tied back to the bank", icon: Scale },
      { start: 5, span: 1, name: "Decide", text: "Funding decided on Friday", icon: Stamp },
    ],
    stats: [
      {
        icon: Clock3, value: "9,150 h", label: "of manual forecasting a year", text: "Treasury and 40 entity controllers, every week",
        visual: { kind: "people", count: 5.5, label: "≈ 5.5 full-time people" },
      },
      {
        icon: CalendarClock, value: "4 days", label: "old by the time it is used", text: "Built from Monday's data, used for Friday's decisions",
        visual: { kind: "journey", points: ["Data cut, Mon", "Rebuilt", "Decision, Fri"] },
      },
      {
        icon: TriangleAlert, value: "€1.1M", label: "a year on short-notice funding", text: "Overdraft and late-payment costs when a dip is seen late",
        visual: { kind: "chips", items: ["Overdraft fees", "Late-payment interest", "Lost early-pay discounts"] },
      },
    ],
    basis:
      "Every week, 12 entities email their files on Monday, treasury re-keys receipts and payments into one 40-tab workbook on Tuesday and Wednesday, ties it back to the bank on Thursday and decides funding on Friday, using data that is already 4 days old. That is about 9,150 hours a year, roughly 5.5 full-time people. When a dip below the €2.0M treasury floor is seen late, short-notice funding cost €1.1M last year. Basis: treasury spends 96 hours a week on the forecast and 40 entity controllers spend 2 hours a week each.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Time to refresh", value: "4 days", caption: "From the Monday data cut to an approved 13-week forecast",
        visual: { kind: "cells", count: 5, mark: [3], labels: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
      },
      {
        id: "M2", name: "Manual effort", value: "760 h", unit: "a month", caption: "Treasury and entity time spent collecting, re-keying and checking",
        visual: { kind: "split", parts: [{ label: "Treasury · 415 h", share: 54.6 }, { label: "Entities · 345 h", share: 45.4 }] },
      },
      {
        id: "M3", name: "Forecast accuracy", value: "78%", caption: "Week-4 forecasts within 5% of actual closing cash",
        visual: { kind: "progress", share: 78, label: "Within 5%", rest: "22% off" },
      },
      { id: "M4", name: "Corrected forecasts", value: "1 in 6", caption: "Entity forecasts corrected after they were sent", visual: { kind: "ratio", of: 6, icon: RefreshCcw } },
      {
        id: "M5", name: "Short-notice funding", value: "€1.1M", unit: "a year", caption: "Overdraft, late-payment interest and lost early-pay discounts",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.2, display: "€0.2M" },
            { label: "Q2", value: 0.3, display: "€0.3M" },
            { label: "Q3", value: 0.4, display: "€0.4M" },
            { label: "Q4", value: 0.2, display: "€0.2M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€150k", unit: "a year", caption: "Cash-forecasting add-on: 25 seats at €500 a month", visual: { kind: "units", count: 25, columns: 25 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the planner is live.",
  },

  solution: {
    title: "One planner refreshes cash every morning, not once a week.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "Ledger", icon: Landmark },
      { name: "Bank feeds", icon: Banknote },
      { name: "Receivables", icon: Receipt },
      { name: "Payables", icon: Wallet },
    ],
    modules: [
      { name: "Live 13-week forecast", text: "All 12 entities, refreshed from the bank daily", icon: ChartLine },
      { name: "Floor alerts", text: "Any week under the €2.0M floor is flagged", icon: BellRing },
      { name: "Scenario compare", text: "Facility, supplier and collection options costed", icon: GitCompare },
      { name: "Approval and audit trail", text: "Whoever drafts can't approve; every step logged", icon: BadgeCheck },
    ],
    outputs: ["Forecast approved every morning", "Funding options costed in minutes"],
    impact: [
      { id: "M1", name: "Time to refresh", from: "4 days", to: "Same day", change: "Daily, not weekly" },
      { id: "M2", name: "Manual effort a month", from: "760 h", to: "190 h", change: "−75%" },
      { id: "M3", name: "Forecast accuracy", from: "78%", to: "93%", change: "+15 points" },
      { id: "M4", name: "Corrected forecasts", from: "1 in 6", to: "1 in 40", change: "−85%" },
      { id: "M5", name: "Short-notice funding", from: "€1.1M", to: "€0.4M", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€150k", to: "€0", change: "Add-on retired" },
    ],
    capability: "what-if scenarios for any supplier run or customer delay, costed before anyone commits. Neither is possible in one spreadsheet today.",
  },

  financial: {
    benefits: [
      {
        name: "Funding costs avoided", driver: "Avoiding 30% of the €1.1M in year 1, 60% after", metric: "M5", values: [330, 660, 660],
        basis: "30% of the €1.1M spent on short-notice funding is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as the business grows", driver: "1, 2, then 2 treasury hires not needed, at €95k", metric: "M2", values: [95, 190, 190],
        basis: "Entities grow from 12 to 15 over three years (+25%), so the 8-person treasury team would need 2 more analysts. Released treasury time (about 2.3 full-time people) absorbs that, so 1, 2 and then 2 hires at €95k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Controller time released", driver: "3,120 entity-controller hours a year at €80", metric: "M2", values: [150, 250, 250],
        basis: "40 entity controllers spend 75% less time on the forecast: 3,120 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "25 forecasting add-on seats switched off mid-year 1", metric: "M6", values: [75, 150, 150],
        basis: "25 cash-forecasting add-on seats at €500 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "88 fewer corrected forecasts a year", metric: "M4", values: [18, 31, 31],
        basis: "Corrected entity forecasts fall from 1 in 6 to 1 in 40: 88 fewer a year at 6 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [180, 90, 90],
    kpis: [
      { icon: Zap, value: "75%", label: "of forecasting hours automated" },
      { icon: CalendarClock, value: "Daily", label: "forecast refresh, from 4 days old" },
      { icon: RefreshCcw, value: "−85%", label: "corrected forecasts, 1 in 6 to 1 in 40" },
      { icon: UserPlus, value: "2 hires", label: "avoided as entities grow 25%, no redundancies" },
      { icon: Wallet, value: "€150k", label: "a year of licences retired" },
    ],
    proof: "A UK aerospace firm replaced a one-person Excel model for a few hundred dollars instead of a £45–55k contractor build.",
  },

  why: {
    title: "Governed by IT, built by Finance, live in weeks.",
    buildLead: "For this planner",
    build: "built by two treasury analysts with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with a daily cash forecast by February.",
    tasks: [
      { name: "Build", text: "Two treasury analysts build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "3 entities run their weekly forecast in it", bar: "3 entities, weekly forecast", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 12 entities; 40 controllers trained in 30 minutes", bar: "All 12 entities", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.05, label: "First daily group forecast approved · Mon 1 Feb" },
    decision: "Approve €180k for year 1 and start on 4 January 2027.",
    owner: "Thomas Petit, CFO",
  },
};

export default businessCase;
