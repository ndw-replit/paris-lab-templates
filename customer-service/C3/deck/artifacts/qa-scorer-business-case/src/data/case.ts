// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, BellRing, Clock3, FileSpreadsheet, Headphones, IdCard, ListChecks, MessageSquareText, RefreshCcw,
  Search, Shuffle, Sparkles, Ticket, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Customer Service",
  tagline: "Every customer conversation scored with evidence, and coaching for agents within a day.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Only 2 in 100 customer conversations are ever reviewed.",
    heading: "Quality review each month",
    scale: "Week of the month",
    columns: ["1", "2", "3", "4"],
    phases: [
      { start: 1, span: 1, name: "Pick", text: "900 conversations picked at random", icon: Shuffle },
      { start: 2, span: 1, name: "Listen", text: "Team leads replay calls and read chats", icon: Headphones },
      { start: 3, span: 1, name: "Score", text: "Five criteria scored in a spreadsheet", icon: FileSpreadsheet },
      { start: 4, span: 1, name: "Coach", text: "Feedback 3 weeks after the call", icon: MessageSquareText },
    ],
    stats: [
      {
        icon: Clock3, value: "9,000 h", label: "of manual review a year", text: "12 team leads and 4 QA analysts",
        visual: { kind: "people", count: 5.5, label: "≈ 5.5 full-time people" },
      },
      {
        icon: Search, value: "2%", label: "of conversations reviewed", text: "98 in 100 are never heard by anyone",
        visual: { kind: "units", count: 50, columns: 50, mark: 1 },
      },
      {
        icon: TriangleAlert, value: "€650k", label: "a year in credits and complaints", text: "Goodwill credits and complaint handling after poor calls",
        visual: { kind: "chips", items: ["Goodwill credits", "Complaints", "Repeat contacts"] },
      },
    ],
    basis:
      "Kestrel handles about 45,000 customer conversations a month. Team leads pick 900 at random, replay calls and read chats, score five criteria in a spreadsheet and give feedback about 3 weeks later, so 98 in 100 are never reviewed. That is about 9,000 hours a year, roughly 5.5 full-time people, and poor conversations cost €650k last year in goodwill credits and complaint handling. Basis: 12 team leads spend 450 hours a month reviewing and 4 QA analysts 300 hours on scoring and reports.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Time to feedback", value: "3 weeks", caption: "From the conversation to coaching for the agent",
        visual: { kind: "cells", count: 3, labels: ["W1", "W2", "W3"] },
      },
      {
        id: "M2", name: "Review effort", value: "750 h", unit: "a month", caption: "Time spent replaying, scoring and reporting",
        visual: { kind: "split", legend: true, parts: [{ label: "Team leads · 450 h", share: 60 }, { label: "QA analysts · 300 h", share: 40 }] },
      },
      {
        id: "M3", name: "Conversations reviewed", value: "2%", caption: "Conversations scored against the five criteria",
        visual: { kind: "units", count: 50, columns: 50, mark: 1 },
      },
      { id: "M4", name: "Repeat contacts", value: "1 in 7", caption: "Customers getting in touch again within 7 days", visual: { kind: "ratio", of: 7, icon: RefreshCcw } },
      {
        id: "M5", name: "Credits and complaints", value: "€650k", unit: "a year", caption: "Goodwill credits and complaint handling after poor conversations",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 150, display: "€150k" },
            { label: "Q2", value: 170, display: "€170k" },
            { label: "Q3", value: 140, display: "€140k" },
            { label: "Q4", value: 190, display: "€190k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€110k", unit: "a year", caption: "Quality-monitoring add-on: 150 seats at €61 a month", visual: { kind: "units", count: 150, columns: 30 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the scorer is live.",
  },

  solution: {
    title: "One scorer reviews every conversation, not 2 in 100.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "Call recordings", icon: Headphones },
      { name: "Chat and email", icon: MessageSquareText },
      { name: "Ticket system", icon: Ticket },
      { name: "HR system", icon: IdCard },
    ],
    modules: [
      { name: "Every conversation scored", text: "Five criteria, each with its evidence", icon: ListChecks },
      { name: "Coaching flags", text: "Low scores sent to the team lead in a day", icon: BellRing },
      { name: "AI-drafted coaching notes", text: "Notes drafted for the team lead to approve", icon: Sparkles },
      { name: "Approval and audit trail", text: "Scores used for coaching only; all logged", icon: BadgeCheck },
    ],
    outputs: ["Every conversation scored daily", "Coaching within 24 hours"],
    impact: [
      { id: "M1", name: "Time to feedback", from: "3 weeks", to: "1 day", change: "20 days sooner" },
      { id: "M2", name: "Review effort a month", from: "750 h", to: "225 h", change: "−70%" },
      { id: "M3", name: "Conversations reviewed", from: "2%", to: "100%", change: "Every one" },
      { id: "M4", name: "Repeat contacts", from: "1 in 7", to: "1 in 9", change: "−22%" },
      { id: "M5", name: "Credits and complaints", from: "€650k", to: "€325k", change: "−50%" },
      { id: "M6", name: "Licence spend a year", from: "€110k", to: "€0", change: "Add-on retired" },
    ],
    capability: "quality trends by agent, queue and topic every morning, with the evidence behind each score. Neither is possible from 2 reviews in 100 today.",
  },

  financial: {
    benefits: [
      {
        name: "Credits and complaints avoided", driver: "Avoiding 25% of the €650k in year 1, 50% after", metric: "M5", values: [163, 325, 325],
        basis: "25% of the €650k spent on goodwill credits and complaint handling is avoided in year 1, 50% from year 2.",
      },
      {
        name: "Hires avoided as volume grows", driver: "1, 1, then 2 team-lead hires not needed, at €75k", metric: "M2", values: [75, 75, 150],
        basis: "Conversation volume grows 24% over three years, so the 12 team leads would need about 3 more colleagues. Released team-lead time (about 2.3 full-time people) absorbs most of that, so 1, 1 and then 2 hires at €75k loaded cost are not needed. No redundancies.",
      },
      {
        name: "QA analyst time released", driver: "2,520 analyst hours a year at €58", metric: "M2", values: [88, 146, 146],
        basis: "4 QA analysts spend 70% less time scoring and reporting: 2,520 hours a year at €58 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "150 quality add-on seats switched off mid-year 1", metric: "M6", values: [55, 110, 110],
        basis: "150 quality-monitoring add-on seats at €61 a month, switched off mid-year 1.",
      },
      {
        name: "Repeat contacts avoided", driver: "17,100 fewer repeat contacts a year", metric: "M4", values: [60, 99, 99],
        basis: "Repeat contacts fall from 1 in 7 to 1 in 9 of 45,000 conversations a month: 17,100 fewer a year at 6 minutes and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [150, 75, 75],
    kpis: [
      { icon: Zap, value: "70%", label: "of review hours automated" },
      { icon: ListChecks, value: "100%", label: "of conversations reviewed, up from 2%" },
      { icon: RefreshCcw, value: "−22%", label: "repeat contacts, 1 in 7 to 1 in 9" },
      { icon: UserPlus, value: "2 hires", label: "avoided as volume grows 24%, no redundancies" },
      { icon: Wallet, value: "€110k", label: "a year of licences retired" },
    ],
    proof: "A mattress brand retired $40k a year of QA software and avoided a $112k build.",
  },

  why: {
    title: "Governed by IT, built by Customer Service, live in weeks.",
    buildLead: "For this scorer",
    build: "built by two QA analysts with Replit Agent, signed in through company SSO, with access to recordings scoped by role, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, reviewing every conversation every day.",
    tasks: [
      { name: "Build", text: "Two QA analysts build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Scores calibrated with 12 team leads on one queue", bar: "1 queue, calibrated", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, scoped recordings access, audit log, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 5 queues; 140 agents briefed on coaching use", bar: "All 45,000 a month", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.2, label: "Every conversation scored for the first time · Tue 2 Feb" },
    decision: "Approve €150k for year 1 and start on 4 January 2027.",
    owner: "Nadia Haddad, Customer Service Lead",
  },
};

export default businessCase;
