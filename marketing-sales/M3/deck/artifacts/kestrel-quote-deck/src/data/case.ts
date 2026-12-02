// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Building2, Calculator, Clock3, FileText, Landmark, Mail, MapPin, Receipt, RefreshCcw, Route, Send,
  Sparkles, Stamp, Timer, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Marketing & Sales",
  tagline: "Every multi-site quote priced from the 2027 list, approved within policy and sent in 4 hours.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "A multi-site quote takes 3 weeks and 4 spreadsheets.",
    heading: "A multi-site quote today",
    scale: "Working days from the request",
    columns: ["3", "6", "9", "12", "15"],
    phases: [
      { start: 1, span: 1, name: "Scope", text: "Sites, units and visits counted from emails", icon: Mail },
      { start: 2, span: 2, name: "Price", text: "Lines priced by hand from the price list", icon: Calculator },
      { start: 4, span: 1, name: "Approve", text: "Discounts over 10% wait for the CFO", icon: Stamp },
      { start: 5, span: 1, name: "Send", text: "Quote sent on day 15", icon: Send },
    ],
    stats: [
      {
        icon: Clock3, value: "11,200 h", label: "of quoting a year", text: "45 bid staff and 12 sales managers, 2,000 quotes",
        visual: { kind: "people", count: 6.8, label: "≈ 6.8 full-time people" },
      },
      {
        icon: Timer, value: "3 weeks", label: "to send a multi-site quote", text: "Buyers often sign with whoever quotes first",
        visual: { kind: "journey", points: ["Request", "Week 2", "Sent, week 3"] },
      },
      {
        icon: TriangleAlert, value: "€1.5M", label: "a year in discount leakage", text: "Discounts over policy and prices below the list",
        visual: { kind: "chips", items: ["Over-policy discounts", "Old prices", "Missed indexation"] },
      },
    ],
    basis:
      "Kestrel sends about 2,000 quotes a year. A multi-site quote takes 15 working days: sites, units and visits are counted from emails, each line is priced by hand from the price list across 4 spreadsheets, and discounts over 10% wait for the CFO. That is about 11,200 hours a year, roughly 6.8 full-time people, and discounts over policy and prices below the list cost about €1.5M a year. Basis: 45 bid staff spend 780 hours a month on quotes and 12 sales managers 150 hours checking them.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Time to quote", value: "3 weeks", caption: "From the request to a priced, approved quote",
        visual: { kind: "cells", count: 3, labels: ["W1", "W2", "W3"] },
      },
      {
        id: "M2", name: "Quoting effort", value: "930 h", unit: "a month", caption: "Time spent scoping, pricing and checking quotes",
        visual: { kind: "split", legend: true, parts: [{ label: "Bid staff · 780 h", share: 83.9 }, { label: "Sales managers · 150 h", share: 16.1 }] },
      },
      {
        id: "M3", name: "Quotes within policy", value: "68%", caption: "Quotes priced from the current list with discounts in policy",
        visual: { kind: "progress", share: 68, label: "Within policy", rest: "32% over" },
      },
      { id: "M4", name: "Quotes re-issued", value: "1 in 5", caption: "Quotes sent again after a price or scope error", visual: { kind: "ratio", of: 5, icon: RefreshCcw } },
      {
        id: "M5", name: "Discount leakage", value: "€1.5M", unit: "a year", caption: "Discounts over policy and prices below the current list",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.3, display: "€0.3M" },
            { label: "Q2", value: 0.4, display: "€0.4M" },
            { label: "Q3", value: 0.4, display: "€0.4M" },
            { label: "Q4", value: 0.4, display: "€0.4M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€126k", unit: "a year", caption: "Quoting add-on: 50 seats at €210 a month", visual: { kind: "units", count: 50, columns: 25 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the generator is live.",
  },

  solution: {
    title: "One generator sends an approved quote in 4 hours.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "Price list", icon: Receipt },
      { name: "CRM", icon: Building2 },
      { name: "Site register", icon: MapPin },
      { name: "Finance system", icon: Landmark },
    ],
    modules: [
      { name: "Configure and price", text: "Sites, units and visits priced from the list", icon: Calculator },
      { name: "Discount routing", text: "Over 5% to the director, over 10% to the CFO", icon: Route },
      { name: "AI-drafted proposals", text: "Branded proposal drafted from the approved quote", icon: Sparkles },
      { name: "Approval and audit trail", text: "Only approved versions can be sent; all logged", icon: BadgeCheck },
    ],
    outputs: ["Approved quote in 4 hours", "Every discount within policy"],
    impact: [
      { id: "M1", name: "Time to quote", from: "3 weeks", to: "4 hours", change: "Same day" },
      { id: "M2", name: "Quoting effort a month", from: "930 h", to: "280 h", change: "−70%" },
      { id: "M3", name: "Quotes within policy", from: "68%", to: "97%", change: "+29 points" },
      { id: "M4", name: "Quotes re-issued", from: "1 in 5", to: "1 in 40", change: "−88%" },
      { id: "M5", name: "Discount leakage a year", from: "€1.5M", to: "€0.6M", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€126k", to: "€0", change: "Add-on retired" },
    ],
    capability: "margin and discount by client and region, visible before each quote is sent. Neither is possible from spreadsheets today.",
  },

  financial: {
    benefits: [
      {
        name: "Discount leakage stopped", driver: "Stopping 30% of the €1.5M in year 1, 60% after", metric: "M5", values: [450, 900, 900],
        basis: "30% of the €1.5M lost to discounts over policy and prices below the list is stopped in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as quotes grow", driver: "1, 2, then 3 bid-team hires not needed, at €70k", metric: "M2", values: [70, 140, 210],
        basis: "Quote volume grows 24% over three years, so the 45 bid staff would need about 11 more colleagues. Released bid-team time (about 4 full-time people) absorbs part of that, so 1, 2 and then 3 hires at €70k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,260 sales-manager hours a year at €80", metric: "M2", values: [60, 101, 101],
        basis: "12 sales managers spend 70% less time checking quotes: 1,260 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "50 quoting add-on seats switched off mid-year 1", metric: "M6", values: [63, 126, 126],
        basis: "50 quoting add-on seats at €210 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "350 fewer re-issued quotes a year", metric: "M4", values: [37, 61, 61],
        basis: "Re-issued quotes fall from 1 in 5 to 1 in 40 of 2,000 a year: 350 fewer at 3 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [180, 90, 90],
    kpis: [
      { icon: Zap, value: "70%", label: "of quoting hours automated" },
      { icon: Timer, value: "4 hours", label: "per quote, down from 3 weeks" },
      { icon: RefreshCcw, value: "−88%", label: "quotes re-issued, 1 in 5 to 1 in 40" },
      { icon: UserPlus, value: "3 hires", label: "avoided as quotes grow 24%, no redundancies" },
      { icon: Wallet, value: "€126k", label: "a year of licences retired" },
    ],
    proof: "A data company built its own CPQ for $250 instead of a $50k-a-year tool.",
  },

  why: {
    title: "Governed by IT, built by Sales, live in weeks.",
    buildLead: "For this generator",
    build: "built by two bid managers with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, sending approved quotes in 4 hours.",
    tasks: [
      { name: "Build", text: "Two bid managers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "The healthcare sales team quotes through it", bar: "Healthcare team", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All sales teams; 45 bid staff trained in 30 minutes", bar: "All sales teams", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.2, label: "First multi-site quote sent in 4 hours · Tue 2 Feb" },
    decision: "Approve €180k for year 1 and start on 4 January 2027.",
    owner: "Ines Morel, Sales & Marketing Director",
  },
};

export default businessCase;
