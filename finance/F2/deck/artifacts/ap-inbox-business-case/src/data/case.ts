// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Banknote, BellRing, Building2, CalendarClock, Clock3, Inbox, Keyboard, Landmark, Mail, RefreshCcw,
  ScanText, ShoppingCart, Sparkles, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Finance",
  tagline: "Every invoice matched to its order, and every exception held before payment.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Invoices wait 8 days in a shared mailbox, checked by hand.",
    heading: "A supplier invoice today",
    scale: "Working days from receipt",
    columns: ["1", "2", "3", "4", "5", "6", "7", "8"],
    phases: [
      { start: 1, span: 2, name: "Inbox", text: "2,400 invoices a month land in one shared mailbox", icon: Inbox },
      { start: 3, span: 2, name: "Key in", text: "Supplier, order and amounts re-typed into the ledger", icon: Keyboard },
      { start: 5, span: 3, name: "Match and chase", text: "Each order checked line by line; queries chased by email", icon: Mail },
      { start: 8, span: 1, name: "Pay", text: "Approved on day 8", icon: Banknote },
    ],
    stats: [
      {
        icon: Clock3, value: "16,500 h", label: "of manual handling a year", text: "AP accountants and 350 approving managers",
        visual: { kind: "people", count: 10, label: "≈ 10 full-time people" },
      },
      {
        icon: TriangleAlert, value: "1 in 8", label: "invoices breaks the policy", text: "Over its order by more than 2%, no order, or a repeated number",
        visual: { kind: "ratio", of: 8, icon: TriangleAlert },
      },
      {
        icon: Banknote, value: "€1.4M", label: "paid in error last year", text: "Duplicates and amounts over the order, found after payment",
        visual: { kind: "chips", items: ["Duplicate invoices", "Price over order", "No order number"] },
      },
    ],
    basis:
      "An invoice takes 8 working days from receipt to approval. 2,400 invoices a month arrive in one shared mailbox, are re-typed into the ledger and checked against their purchase order line by line, with queries chased by email. 1 in 8 breaks the matching policy: more than 2% over the order, no order number, or a repeated invoice number. That is about 16,500 hours a year, roughly 10 full-time people, and €1.4M was paid in error last year. Basis: 30 minutes per invoice for the AP team (1,200 h a month) and 30 minutes a month for each of 350 approving managers (175 h).",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to approve", value: "8 days", caption: "Working days from receipt until the invoice is approved for payment", visual: { kind: "cells", count: 8 } },
      {
        id: "M2", name: "Handling effort", value: "1,375 h", unit: "a month", caption: "Time spent keying, matching and chasing supplier invoices",
        visual: { kind: "split", legend: true, parts: [{ label: "AP team · 1,200 h", share: 87.3 }, { label: "Managers · 175 h", share: 12.7 }] },
      },
      {
        id: "M3", name: "First-time match", value: "61%", caption: "Invoices that match their order without anyone touching them",
        visual: { kind: "progress", share: 61, label: "Matched first time", rest: "39% by hand" },
      },
      { id: "M4", name: "Re-keyed invoices", value: "1 in 10", caption: "Invoices corrected and keyed again after a query", visual: { kind: "ratio", of: 10, icon: RefreshCcw } },
      {
        id: "M5", name: "Paid in error", value: "€1.4M", unit: "a year", caption: "Duplicate and over-order payments found after the money left",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.3, display: "€0.3M" },
            { label: "Q2", value: 0.4, display: "€0.4M" },
            { label: "Q3", value: 0.3, display: "€0.3M" },
            { label: "Q4", value: 0.4, display: "€0.4M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€190k", unit: "a year", caption: "Invoice-capture add-on: 120 seats at €132 a month", visual: { kind: "units", count: 120, columns: 30 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the inbox is live.",
  },

  solution: {
    title: "One AP inbox takes approval from 8 days to 2.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "Ledger", icon: Landmark },
      { name: "AP mailbox", icon: Mail },
      { name: "Orders", icon: ShoppingCart },
      { name: "Suppliers", icon: Building2 },
    ],
    modules: [
      { name: "Read and match", text: "Every invoice read and matched to its order", icon: ScanText },
      { name: "Exception flags", text: "Over 2%, no order or a repeated number is held", icon: BellRing },
      { name: "AI-drafted resolutions", text: "Evidence and next step drafted for review", icon: Sparkles },
      { name: "Approval and audit trail", text: "Whoever drafts can't approve; every step logged", icon: BadgeCheck },
    ],
    outputs: ["Clean invoices approved by day 2", "Exceptions held before payment"],
    impact: [
      { id: "M1", name: "Time to approve", from: "8 days", to: "2 days", change: "6 days sooner" },
      { id: "M2", name: "Handling effort a month", from: "1,375 h", to: "455 h", change: "−67%" },
      { id: "M3", name: "First-time match", from: "61%", to: "92%", change: "+31 points" },
      { id: "M4", name: "Re-keyed invoices", from: "1 in 10", to: "1 in 50", change: "−80%" },
      { id: "M5", name: "Paid in error a year", from: "€1.4M", to: "€0.4M", change: "−70%" },
      { id: "M6", name: "Licence spend a year", from: "€190k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a live view of what is owed to every supplier, and duplicate checks before each payment run. Neither is possible from a shared mailbox today.",
  },

  financial: {
    benefits: [
      {
        name: "Overpayments stopped", driver: "Stopping 40% of the €1.4M in year 1, 70% after", metric: "M5", values: [560, 980, 980],
        basis: "40% of the €1.4M paid in error is stopped before payment in year 1, 70% from year 2.",
      },
      {
        name: "Hires avoided as volume grows", driver: "1, 3, then 4 AP hires not needed, at €70k", metric: "M2", values: [70, 210, 280],
        basis: "Invoice volume grows 24% over three years, so the 18-person AP team would need about 4 more people. Released AP time (about 5.8 full-time people) absorbs that growth, so 1, 3 and then 4 hires at €70k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,470 approver hours a year at €80", metric: "M2", values: [71, 118, 118],
        basis: "Approving managers spend 70% less time on invoice queries: 1,470 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "120 capture add-on seats switched off mid-year 1", metric: "M6", values: [95, 190, 190],
        basis: "120 invoice-capture add-on seats at €132 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "2,300 fewer re-keyed invoices a year", metric: "M4", values: [60, 100, 100],
        basis: "Re-keyed invoices fall from 1 in 10 to 1 in 50: 2,300 fewer a year at 45 minutes and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [220, 110, 110],
    kpis: [
      { icon: Zap, value: "67%", label: "of invoice-handling hours automated" },
      { icon: CalendarClock, value: "6 days", label: "sooner approval, day 8 to day 2" },
      { icon: RefreshCcw, value: "−80%", label: "re-keyed invoices, 1 in 10 to 1 in 50" },
      { icon: UserPlus, value: "4 hires", label: "avoided as volume grows 24%, no redundancies" },
      { icon: Wallet, value: "€190k", label: "a year of licences retired" },
    ],
    proof: "A services firm processed $1M+ of invoices with OCR during an ERP outage.",
  },

  why: {
    title: "Governed by IT, built by Finance, live in weeks.",
    buildLead: "For this inbox",
    build: "built by two AP accountants with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, approving clean invoices within 2 days.",
    tasks: [
      { name: "Build", text: "Two AP accountants build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "One entity runs its January invoices through it", bar: "1 entity, January invoices", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 12 entities; 18 AP staff trained in 30 minutes", bar: "All entities and suppliers", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "First payment run with every exception held · Fri 5 Feb" },
    decision: "Approve €220k for year 1 and start on 4 January 2027.",
    owner: "Thomas Petit, CFO",
  },
};

export default businessCase;
