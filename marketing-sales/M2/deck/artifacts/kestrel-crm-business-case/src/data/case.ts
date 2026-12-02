// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, BellRing, Building2, Database, Download, FileSpreadsheet, FileText, Landmark, Mail, Presentation,
  RefreshCcw, Clock3, Sparkles, TriangleAlert, UserPlus, Wallet, Zap, Activity,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Marketing & Sales",
  tagline: "Every open deal with a named next step, a live forecast, and stalled deals flagged on day 30.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "1 in 4 open deals has no next step, and nobody sees it.",
    heading: "The weekly pipeline review today",
    scale: "Working day of the week",
    columns: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    phases: [
      { start: 1, span: 1, name: "Export", text: "Deals exported from the CRM to a spreadsheet", icon: Download },
      { start: 2, span: 2, name: "Chase", text: "Sellers asked by email for updates", icon: Mail },
      { start: 4, span: 1, name: "Clean", text: "Figures corrected by hand", icon: FileSpreadsheet },
      { start: 5, span: 1, name: "Review", text: "Forecast reviewed, already out of date", icon: Presentation },
    ],
    stats: [
      {
        icon: Clock3, value: "11,000 h", label: "of pipeline admin a year", text: "60 sellers and 10 sales managers",
        visual: { kind: "people", count: 6.7, label: "≈ 6.7 full-time people" },
      },
      {
        icon: Activity, value: "1 in 4", label: "open deals has no next step", text: "Many have had no activity for more than 30 days",
        visual: { kind: "ratio", of: 4, icon: TriangleAlert },
      },
      {
        icon: TriangleAlert, value: "€1.6M", label: "a year of margin lost on stalled deals", text: "Deals that lapse or slip a year without a follow-up",
        visual: { kind: "chips", items: ["No next step", "Missed renewals", "Late follow-up"] },
      },
    ],
    basis:
      "Every week the pipeline is exported from the CRM to a spreadsheet, sellers are chased by email for updates, figures are corrected by hand and the forecast is reviewed on Friday, already out of date. 1 in 4 open deals has no recorded next step, and many have had no activity for more than 30 days. That is about 11,000 hours a year, roughly 6.7 full-time people, and deals that stall lose about €1.6M of margin a year. Basis: 60 sellers spend 720 hours a month on pipeline admin and 10 sales managers 200 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Time to a forecast", value: "5 days", caption: "Working days to prepare the weekly forecast",
        visual: { kind: "cells", count: 5, labels: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
      },
      {
        id: "M2", name: "Pipeline admin", value: "920 h", unit: "a month", caption: "Time spent updating, chasing and correcting the pipeline",
        visual: { kind: "split", legend: true, parts: [{ label: "Sellers · 720 h", share: 78.3 }, { label: "Sales managers · 200 h", share: 21.7 }] },
      },
      {
        id: "M3", name: "Deals with a next step", value: "74%", caption: "Open deals with a dated next step and an owner",
        visual: { kind: "progress", share: 74, label: "Next step set", rest: "26% none" },
      },
      { id: "M4", name: "Orders re-keyed", value: "1 in 6", caption: "Won deals keyed again into finance after an error", visual: { kind: "ratio", of: 6, icon: RefreshCcw } },
      {
        id: "M5", name: "Margin lost", value: "€1.6M", unit: "a year", caption: "Margin lost on deals that stalled without a follow-up",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.3, display: "€0.3M" },
            { label: "Q2", value: 0.4, display: "€0.4M" },
            { label: "Q3", value: 0.4, display: "€0.4M" },
            { label: "Q4", value: 0.5, display: "€0.5M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€216k", unit: "a year", caption: "CRM add-ons: 60 seats at €300 a month", visual: { kind: "units", count: 60, columns: 30 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the CRM is live.",
  },

  solution: {
    title: "One CRM gives every deal a next step and a live forecast.",
    sourcesLabel: "Connected sources, synced every 15 minutes",
    sources: [
      { name: "Current CRM", icon: Database },
      { name: "Email and calendar", icon: Mail },
      { name: "Contracts", icon: FileText },
      { name: "Finance system", icon: Landmark },
    ],
    modules: [
      { name: "Account view", text: "Sites, contracts and contacts on one page", icon: Building2 },
      { name: "Stalled-deal alerts", text: "Deals idle for 30 days flagged to the owner", icon: BellRing },
      { name: "AI-drafted next steps", text: "Follow-ups drafted from the last meeting", icon: Sparkles },
      { name: "Approval and audit trail", text: "Forecast changes approved; every edit logged", icon: BadgeCheck },
    ],
    outputs: ["Every deal with a next step", "Forecast live, not weekly"],
    impact: [
      { id: "M1", name: "Time to a forecast", from: "5 days", to: "Live", change: "Always current" },
      { id: "M2", name: "Pipeline admin a month", from: "920 h", to: "275 h", change: "−70%" },
      { id: "M3", name: "Deals with a next step", from: "74%", to: "98%", change: "+24 points" },
      { id: "M4", name: "Orders re-keyed", from: "1 in 6", to: "1 in 30", change: "−80%" },
      { id: "M5", name: "Margin lost a year", from: "€1.6M", to: "€0.8M", change: "−50%" },
      { id: "M6", name: "Licence spend a year", from: "€216k", to: "€0", change: "Add-ons retired" },
    ],
    capability: "a live forecast by region and service line, and every stalled deal flagged on day 30. Neither is possible from weekly spreadsheets today.",
  },

  financial: {
    benefits: [
      {
        name: "Margin recovered", driver: "Recovering 25% of the €1.6M in year 1, 50% after", metric: "M5", values: [400, 800, 800],
        basis: "25% of the €1.6M of margin lost on stalled deals is recovered in year 1, 50% from year 2. This counts margin, not the face value of the pipeline.",
      },
      {
        name: "Hires avoided as sales grow", driver: "1, 2, then 3 sales hires not needed, at €85k", metric: "M2", values: [85, 170, 255],
        basis: "Deal volume grows 24% over three years, so the 60 sellers would need about 14 more colleagues. Released seller time (about 3.7 full-time people) absorbs part of that, so 1, 2 and then 3 hires at €85k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,680 sales-manager hours a year at €80", metric: "M2", values: [81, 134, 134],
        basis: "10 sales managers spend 70% less time chasing and correcting the pipeline: 1,680 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "60 CRM add-on seats switched off mid-year 1", metric: "M6", values: [108, 216, 216],
        basis: "60 CRM add-on seats at €300 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "320 fewer re-keyed orders a year", metric: "M4", values: [22, 37, 37],
        basis: "Re-keyed orders fall from 1 in 6 to 1 in 30 of 2,400 won deals a year: 320 fewer at 2 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [200, 100, 100],
    kpis: [
      { icon: Zap, value: "70%", label: "of pipeline admin hours automated" },
      { icon: Presentation, value: "Live", label: "forecast, instead of 5 days each week" },
      { icon: RefreshCcw, value: "−80%", label: "orders re-keyed, 1 in 6 to 1 in 30" },
      { icon: UserPlus, value: "3 hires", label: "avoided as sales grow 24%, no redundancies" },
      { icon: Wallet, value: "€216k", label: "a year of licences retired" },
    ],
    proof: "A 60-person real estate investor replaced Salesforce with a CRM built in 25 hours, saving $100k+.",
  },

  why: {
    title: "Governed by IT, built by Sales, live in weeks.",
    buildLead: "For this CRM",
    build: "built by two sales operations analysts with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with a next step on every open deal.",
    tasks: [
      { name: "Build", text: "Two sales operations analysts build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "The Lyon region runs its pipeline in it", bar: "Lyon region", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 4 regions; 60 sellers trained in 30 minutes", bar: "All 4 regions", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "Every open deal has a next step · Fri 5 Feb" },
    decision: "Approve €200k for year 1 and start on 4 January 2027.",
    owner: "Ines Morel, Sales & Marketing Director",
  },
};

export default businessCase;
