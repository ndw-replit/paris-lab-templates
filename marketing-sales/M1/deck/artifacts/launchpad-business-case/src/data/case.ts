// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Building2, Calculator, CalendarClock, Clock3, FileSpreadsheet, Globe, Hammer, LayoutTemplate, ListOrdered,
  Mail, Megaphone, RefreshCcw, SearchCheck, Sparkles, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Marketing & Sales",
  tagline: "Every campaign live in a week, with a savings calculator for buyers and high-intent leads called first.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Each campaign takes 6 weeks to launch, with generic pages.",
    heading: "A campaign launch today",
    scale: "Week from the brief",
    columns: ["1", "2", "3", "4", "5", "6"],
    phases: [
      { start: 1, span: 1, name: "Brief", text: "Audience and offer agreed by email", icon: Mail },
      { start: 2, span: 3, name: "Build", text: "Pages and emails built by an agency", icon: Hammer },
      { start: 5, span: 1, name: "Approve", text: "Claims checked by legal and sales", icon: SearchCheck },
      { start: 6, span: 1, name: "Launch", text: "Leads passed on in a spreadsheet", icon: FileSpreadsheet },
    ],
    stats: [
      {
        icon: Clock3, value: "9,100 h", label: "of campaign building and lead sorting a year", text: "16 marketers and 8 sales managers",
        visual: { kind: "people", count: 5.5, label: "≈ 5.5 full-time people" },
      },
      {
        icon: CalendarClock, value: "3 days", label: "before a hot lead gets a call", text: "Leads are shared in a weekly spreadsheet",
        visual: { kind: "journey", points: ["Lead arrives", "Day 1", "Called, day 3"] },
      },
      {
        icon: TriangleAlert, value: "€1.1M", label: "a year on agencies and wasted media", text: "Agency builds, and media spent on leads nobody calls",
        visual: { kind: "chips", items: ["Agency builds", "Unworked leads", "Generic pages"] },
      },
    ],
    basis:
      "Kestrel runs about 40 campaigns a year. Each takes 6 weeks: the brief is agreed by email, an agency builds the pages and emails, legal and sales check the claims, and leads are passed to sellers in a weekly spreadsheet, so a hot lead waits 3 days for a call. That is about 9,100 hours a year, roughly 5.5 full-time people, and €1.1M a year goes on agency builds and media for leads nobody follows up. Basis: 16 marketers spend 600 hours a month building and sorting, and 8 sales managers 160 hours assigning leads.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to launch", value: "6 weeks", caption: "From the brief to a live campaign page", visual: { kind: "cells", count: 6 } },
      {
        id: "M2", name: "Campaign effort", value: "760 h", unit: "a month", caption: "Time spent building pages, sorting and assigning leads",
        visual: { kind: "split", legend: true, parts: [{ label: "Marketers · 600 h", share: 78.9 }, { label: "Sales managers · 160 h", share: 21.1 }] },
      },
      {
        id: "M3", name: "Leads called in a day", value: "18%", caption: "Inbound leads called within one working day",
        visual: { kind: "progress", share: 18, label: "1 day", rest: "82% wait longer" },
      },
      { id: "M4", name: "Pages reworked", value: "1 in 4", caption: "Pages and emails sent back after legal or sales review", visual: { kind: "ratio", of: 4, icon: RefreshCcw } },
      {
        id: "M5", name: "Agency and wasted media", value: "€1.1M", unit: "a year", caption: "Agency builds, and media spent on leads nobody calls",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 250, display: "€250k" },
            { label: "Q2", value: 300, display: "€300k" },
            { label: "Q3", value: 250, display: "€250k" },
            { label: "Q4", value: 300, display: "€300k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€96k", unit: "a year", caption: "Landing-page and form tools: 40 seats at €200 a month", visual: { kind: "units", count: 40, columns: 20 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the launchpad is live.",
  },

  solution: {
    title: "One launchpad takes a campaign live in 1 week, not 6.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "CRM", icon: Building2 },
      { name: "Website", icon: Globe },
      { name: "Email platform", icon: Mail },
      { name: "Price list", icon: Calculator },
    ],
    modules: [
      { name: "Campaign pages", text: "Ready-made pages for each sector", icon: LayoutTemplate },
      { name: "Savings calculator", text: "Buyers see their own savings, with editable inputs", icon: Calculator },
      { name: "AI-drafted call openers", text: "Leads ranked by intent; openers drafted", icon: Sparkles },
      { name: "Approval and audit trail", text: "Every claim approved; every send logged", icon: BadgeCheck },
    ],
    outputs: ["Campaigns live in 1 week", "Hot leads called within a day"],
    impact: [
      { id: "M1", name: "Time to launch", from: "6 weeks", to: "1 week", change: "5 weeks sooner" },
      { id: "M2", name: "Campaign effort a month", from: "760 h", to: "230 h", change: "−70%" },
      { id: "M3", name: "Leads called in a day", from: "18%", to: "85%", change: "+67 points" },
      { id: "M4", name: "Pages reworked", from: "1 in 4", to: "1 in 20", change: "−80%" },
      { id: "M5", name: "Agency and wasted media", from: "€1.1M", to: "€0.4M", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€96k", to: "€0", change: "Tools retired" },
    ],
    capability: "a campaign for every sector and region, and a live view of which leads turn into meetings. Neither is possible with agency builds today.",
  },

  financial: {
    benefits: [
      {
        name: "Campaign waste avoided", driver: "Avoiding 30% of the €1.1M in year 1, 60% after", metric: "M5", values: [330, 660, 660],
        basis: "30% of the €1.1M spent on agency builds and media for unworked leads is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as campaigns grow", driver: "1, 2, then 3 marketing hires not needed, at €75k", metric: "M2", values: [75, 150, 225],
        basis: "Campaign volume grows 24% over three years, so the 16 marketers would need about 4 more colleagues. Released marketing time (about 3 full-time people) absorbs most of that, so 1, 2 and then 3 hires at €75k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,340 sales-manager hours a year at €80", metric: "M2", values: [65, 108, 108],
        basis: "8 sales managers spend 70% less time sorting and assigning leads: 1,340 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "40 page and form tool seats switched off mid-year 1", metric: "M6", values: [48, 96, 96],
        basis: "40 landing-page and form tool seats at €200 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "120 fewer reworked pages a year", metric: "M4", values: [33, 56, 56],
        basis: "Reworked pages fall from 1 in 4 to 1 in 20 of 600 pages and emails a year: 120 fewer at 8 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [160, 80, 80],
    kpis: [
      { icon: Zap, value: "70%", label: "of campaign hours automated" },
      { icon: Megaphone, value: "1 week", label: "to launch a campaign, down from 6" },
      { icon: RefreshCcw, value: "−80%", label: "pages reworked, 1 in 4 to 1 in 20" },
      { icon: UserPlus, value: "3 hires", label: "avoided as campaigns grow 24%, no redundancies" },
      { icon: Wallet, value: "€96k", label: "a year of licences retired" },
    ],
    proof: "A B2B media company's valuation calculator has been used 334,835+ times.",
  },

  why: {
    title: "Governed by IT, built by Marketing, live in weeks.",
    buildLead: "For this launchpad",
    build: "built by two campaign managers with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, launching every campaign in 1 week.",
    tasks: [
      { name: "Build", text: "Two campaign managers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "The schools energy campaign runs through it", bar: "Schools campaign", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All campaigns; 16 marketers and 40 sellers trained", bar: "All campaigns", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.6, label: "First campaign launched in 1 week · Thu 4 Feb" },
    decision: "Approve €160k for year 1 and start on 4 January 2027.",
    owner: "Ines Morel, Sales & Marketing Director",
  },
};

export default businessCase;
