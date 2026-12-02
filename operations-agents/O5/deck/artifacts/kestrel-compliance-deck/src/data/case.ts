// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Building2, CalendarClock, Clock3, FileSearch, FileSpreadsheet, FileText, Inbox, Mail, PhoneCall,
  RefreshCcw, ShieldCheck, ShoppingCart, Sparkles, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Operations",
  tagline: "Every supplier's insurance, safety certificate and data agreement checked daily, with gaps chased before they block work.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "1 in 5 suppliers has an expired or missing document.",
    heading: "The quarterly compliance review today",
    scale: "Week of the review",
    columns: ["1", "2", "3", "4"],
    phases: [
      { start: 1, span: 1, name: "Collect", text: "Certificates requested by email", icon: Mail },
      { start: 2, span: 1, name: "Check", text: "Each document checked by hand", icon: FileSearch },
      { start: 3, span: 1, name: "Chase", text: "Gaps chased by phone and email", icon: PhoneCall },
      { start: 4, span: 1, name: "Record", text: "Results typed into the supplier file", icon: FileSpreadsheet },
    ],
    stats: [
      {
        icon: Clock3, value: "7,400 h", label: "of compliance checks a year", text: "20 buyers and 6 category managers",
        visual: { kind: "people", count: 4.5, label: "≈ 4.5 full-time people" },
      },
      {
        icon: TriangleAlert, value: "1 in 5", label: "suppliers has a gap", text: "Expired insurance, or a missing safety certificate or DPA",
        visual: { kind: "ratio", of: 5, icon: TriangleAlert },
      },
      {
        icon: ShoppingCart, value: "€900k", label: "a year in disruption and rework", text: "Orders paused, emergency suppliers and audit findings",
        visual: { kind: "chips", items: ["Paused orders", "Emergency suppliers", "Audit findings"] },
      },
    ],
    basis:
      "Kestrel works with about 1,500 suppliers. Once a quarter buyers request certificates by email, check each document by hand, chase gaps by phone and type results into the supplier file, so a lapsed insurance policy can go unseen for up to 3 months. 1 in 5 suppliers has a gap today. That is about 7,400 hours a year, roughly 4.5 full-time people, and paused orders, emergency suppliers and audit findings cost €900k a year. Basis: 20 buyers spend 520 hours a month on checks and 6 category managers 100 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Time to spot a gap", value: "3 months", caption: "Gaps are found at the quarterly review, not when they open",
        visual: { kind: "cells", count: 3, labels: ["Month 1", "Month 2", "Month 3"] },
      },
      {
        id: "M2", name: "Checking effort", value: "620 h", unit: "a month", caption: "Time spent requesting, checking and chasing documents",
        visual: { kind: "split", legend: true, parts: [{ label: "Buyers · 520 h", share: 83.9 }, { label: "Category managers · 100 h", share: 16.1 }] },
      },
      {
        id: "M3", name: "Suppliers fully compliant", value: "80%", caption: "Suppliers with every required document in date",
        visual: { kind: "progress", share: 80, label: "Compliant", rest: "20% gaps" },
      },
      { id: "M4", name: "Documents re-requested", value: "1 in 4", caption: "Documents requested again because the first was invalid", visual: { kind: "ratio", of: 4, icon: RefreshCcw } },
      {
        id: "M5", name: "Disruption and rework", value: "€900k", unit: "a year", caption: "Paused orders, emergency suppliers and audit findings",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 200, display: "€200k" },
            { label: "Q2", value: 250, display: "€250k" },
            { label: "Q3", value: 200, display: "€200k" },
            { label: "Q4", value: 250, display: "€250k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€60k", unit: "a year", caption: "Supplier-compliance add-on: 25 seats at €200 a month", visual: { kind: "units", count: 25, columns: 25 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the checker is live.",
  },

  solution: {
    title: "One checker finds every supplier gap the day it opens.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "Supplier file", icon: Building2 },
      { name: "Purchasing", icon: ShoppingCart },
      { name: "Document inbox", icon: Inbox },
      { name: "Contracts", icon: FileText },
    ],
    modules: [
      { name: "Three rules, every supplier", text: "Insurance, safety certificate and DPA checked daily", icon: ShieldCheck },
      { name: "Gap owners and deadlines", text: "Each gap assigned with a due date", icon: CalendarClock },
      { name: "AI-drafted requests", text: "Evidence requests drafted for buyers to send", icon: Sparkles },
      { name: "Approval and audit trail", text: "New evidence approved by a second person", icon: BadgeCheck },
    ],
    outputs: ["Gaps found the day they open", "Evidence approved before closing"],
    impact: [
      { id: "M1", name: "Time to spot a gap", from: "3 months", to: "1 day", change: "Daily checks" },
      { id: "M2", name: "Checking effort a month", from: "620 h", to: "160 h", change: "−74%" },
      { id: "M3", name: "Suppliers fully compliant", from: "80%", to: "98%", change: "+18 points" },
      { id: "M4", name: "Documents re-requested", from: "1 in 4", to: "1 in 20", change: "−80%" },
      { id: "M5", name: "Disruption and rework a year", from: "€900k", to: "€360k", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€60k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a live compliance view of every supplier, ready for any audit. Neither is possible from a quarterly spreadsheet today.",
  },

  financial: {
    benefits: [
      {
        name: "Disruption avoided", driver: "Avoiding 30% of the €900k in year 1, 60% after", metric: "M5", values: [270, 540, 540],
        basis: "30% of the €900k lost to paused orders, emergency suppliers and audit findings is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as suppliers grow", driver: "1, 1, then 2 buyer hires not needed, at €65k", metric: "M2", values: [65, 65, 130],
        basis: "The supplier base grows 24% over three years, so the 20 buyers would need about 5 more colleagues. Released buyer time (about 2.8 full-time people) absorbs most of that, so 1, 1 and then 2 hires at €65k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "840 category-manager hours a year at €80", metric: "M2", values: [40, 67, 67],
        basis: "6 category managers spend 70% less time on compliance reviews: 840 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "25 compliance add-on seats switched off mid-year 1", metric: "M6", values: [30, 60, 60],
        basis: "25 supplier-compliance add-on seats at €200 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "900 fewer re-requested documents a year", metric: "M4", values: [31, 52, 52],
        basis: "Re-requested documents fall from 1 in 4 to 1 in 20 of 4,500 a year: 900 fewer at 1 hour and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [140, 70, 70],
    kpis: [
      { icon: Zap, value: "74%", label: "of compliance-check hours automated" },
      { icon: CalendarClock, value: "Daily", label: "checks, instead of once a quarter" },
      { icon: RefreshCcw, value: "−80%", label: "documents re-requested, 1 in 4 to 1 in 20" },
      { icon: UserPlus, value: "2 hires", label: "avoided as suppliers grow 24%, no redundancies" },
      { icon: Wallet, value: "€60k", label: "a year of licences retired" },
    ],
    proof: "A pharma-data company expects to save at least a day on every compliance review.",
  },

  why: {
    title: "Governed by IT, built by Procurement, live in weeks.",
    buildLead: "For this checker",
    build: "built by two buyers with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, checking every supplier every day.",
    tasks: [
      { name: "Build", text: "Two buyers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "The 25 facilities suppliers are checked in it", bar: "25 suppliers", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 1,500 suppliers; 20 buyers trained in 30 minutes", bar: "All 1,500 suppliers", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.0, label: "Every supplier checked daily · Mon 1 Feb" },
    decision: "Approve €140k for year 1 and start on 4 January 2027.",
    owner: "Hugo Lambert, Procurement",
  },
};

export default businessCase;
