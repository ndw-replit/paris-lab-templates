// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, BookOpen, CalendarDays, Clock3, Inbox, ListChecks, RefreshCcw, Route, Send, Sparkles, Timer,
  TriangleAlert, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "HR & Talent",
  tagline: "Every HR question answered the same day with the policy cited, and every leave request sent to the right manager.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "3,000 HR requests a month wait in one inbox for 3 days.",
    heading: "An HR request today",
    scale: "Half-days from the request",
    columns: ["1", "2", "3", "4", "5", "6"],
    phases: [
      { start: 1, span: 1, name: "Inbox", text: "Lands in the shared HR inbox", icon: Inbox },
      { start: 2, span: 2, name: "Look up", text: "Policy checked in the handbook by hand", icon: BookOpen },
      { start: 4, span: 2, name: "Route", text: "Leave and remote work forwarded to managers", icon: Route },
      { start: 6, span: 1, name: "Reply", text: "Answer sent on day 3", icon: Send },
    ],
    stats: [
      {
        icon: Clock3, value: "14,400 h", label: "of HR request handling a year", text: "18 HR advisers and line managers",
        visual: { kind: "people", count: 8.7, label: "≈ 8.7 full-time people" },
      },
      {
        icon: BookOpen, value: "8 in 20", label: "requests are answerable from the handbook", text: "Certificates and payslip questions, still answered by hand",
        visual: { kind: "units", count: 20, columns: 20, mark: 8 },
      },
      {
        icon: TriangleAlert, value: "€1.0M", label: "a year on leave clashes and payroll fixes", text: "Leave approved by email without the team rota",
        visual: { kind: "chips", items: ["Agency cover", "Payroll corrections", "Unrecorded leave"] },
      },
    ],
    basis:
      "Kestrel's 6,000 staff send about 3,000 HR requests a month to one shared inbox. An adviser reads each one, checks policy in the handbook by hand and forwards leave and remote-work requests to managers, so an answer takes 3 days and 8 requests in 20 could have been answered from the handbook at once. That is about 14,400 hours a year, roughly 8.7 full-time people, and leave clashes and payroll corrections cost €1.0M a year. Basis: 18 HR advisers spend 1,000 hours a month on requests (20 minutes each) and line managers 200 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Time to answer", value: "3 days", caption: "Working days to answer a certificate or payslip question",
        visual: { kind: "cells", count: 3, labels: ["Day 1", "Day 2", "Day 3"] },
      },
      {
        id: "M2", name: "Handling effort", value: "1,200 h", unit: "a month", caption: "Time spent reading, answering and routing requests",
        visual: { kind: "split", legend: true, parts: [{ label: "HR advisers · 1,000 h", share: 83.3 }, { label: "Line managers · 200 h", share: 16.7 }] },
      },
      {
        id: "M3", name: "Routed the same day", value: "50%", caption: "Requests that reach the right person on the day they arrive",
        visual: { kind: "progress", share: 50, label: "Same day", rest: "50% later" },
      },
      { id: "M4", name: "Requests re-opened", value: "1 in 8", caption: "Re-opened because the answer was wrong or incomplete", visual: { kind: "ratio", of: 8, icon: RefreshCcw } },
      {
        id: "M5", name: "Leave clashes and corrections", value: "€1.0M", unit: "a year", caption: "Agency cover for clashing leave and payroll corrections",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.2, display: "€0.2M" },
            { label: "Q2", value: 0.3, display: "€0.3M" },
            { label: "Q3", value: 0.3, display: "€0.3M" },
            { label: "Q4", value: 0.2, display: "€0.2M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€72k", unit: "a year", caption: "HR ticketing add-on: 30 seats at €200 a month", visual: { kind: "units", count: 30, columns: 15 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the desk is live.",
  },

  solution: {
    title: "One desk answers HR requests the same day, with citations.",
    sourcesLabel: "Connected sources, synced every 5 minutes",
    sources: [
      { name: "HR inbox", icon: Inbox },
      { name: "HR system", icon: Users },
      { name: "Handbook", icon: BookOpen },
      { name: "Team rotas", icon: CalendarDays },
    ],
    modules: [
      { name: "One request queue", text: "Email and portal requests in one place", icon: ListChecks },
      { name: "Approver routing", text: "Leave and remote work to the right manager", icon: Route },
      { name: "AI-drafted cited replies", text: "Answers with the handbook section, for approval", icon: Sparkles },
      { name: "Approval and audit trail", text: "Leave decisions stay with managers; all logged", icon: BadgeCheck },
    ],
    outputs: ["Answers sent the same day", "Every leave decision by a manager"],
    impact: [
      { id: "M1", name: "Time to answer", from: "3 days", to: "4 hours", change: "Same day" },
      { id: "M2", name: "Handling effort a month", from: "1,200 h", to: "480 h", change: "−60%" },
      { id: "M3", name: "Routed the same day", from: "50%", to: "95%", change: "+45 points" },
      { id: "M4", name: "Requests re-opened", from: "1 in 8", to: "1 in 40", change: "−80%" },
      { id: "M5", name: "Leave clashes and corrections", from: "€1.0M", to: "€0.4M", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€72k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a live view of what staff ask about, by site and topic, so confusing policies get fixed. Neither is possible from one inbox today.",
  },

  financial: {
    benefits: [
      {
        name: "Leave clashes avoided", driver: "Avoiding 30% of the €1.0M in year 1, 60% after", metric: "M5", values: [300, 600, 600],
        basis: "30% of the €1.0M spent on agency cover for clashing leave and on payroll corrections is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as staff grow", driver: "1, 3, then 4 HR adviser hires not needed, at €52k", metric: "M2", values: [52, 156, 208],
        basis: "Headcount grows 24% over three years, so the 18 HR advisers would need about 4 more colleagues. Released adviser time (about 4.4 full-time people) absorbs that, so 1, 3 and then 4 hires at €52k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,440 line-manager hours a year at €80", metric: "M2", values: [69, 115, 115],
        basis: "Line managers spend 60% less time on HR requests: 1,440 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "30 HR ticketing seats switched off mid-year 1", metric: "M6", values: [36, 72, 72],
        basis: "30 HR ticketing add-on seats at €200 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "3,600 fewer re-opened requests a year", metric: "M4", values: [42, 70, 70],
        basis: "Re-opened requests fall from 1 in 8 to 1 in 40 of 36,000 a year: 3,600 fewer at 20 minutes and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [160, 80, 80],
    kpis: [
      { icon: Zap, value: "60%", label: "of request-handling hours automated" },
      { icon: Timer, value: "4 hours", label: "to answer, down from 3 days" },
      { icon: RefreshCcw, value: "−80%", label: "re-opened requests, 1 in 8 to 1 in 40" },
      { icon: UserPlus, value: "4 hires", label: "avoided as staff grow 24%, no redundancies" },
      { icon: Wallet, value: "€72k", label: "a year of licences retired" },
    ],
    proof: "A helicopter operator replaced a 3-day email chain for time-off approvals.",
  },

  why: {
    title: "Governed by IT, built by HR, live in weeks.",
    buildLead: "For this desk",
    build: "built by two HR advisers with Replit Agent, signed in through company SSO, with employee data scoped by role, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, answering HR requests the same day.",
    tasks: [
      { name: "Build", text: "Two HR advisers build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Lyon staff send their requests through it", bar: "Lyon staff", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 6,000 staff; 18 advisers trained in 30 minutes", bar: "All staff", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.4, label: "Every request routed on the day it arrives · Wed 3 Feb" },
    decision: "Approve €160k for year 1 and start on 4 January 2027.",
    owner: "Lea Garnier, HR Director",
  },
};

export default businessCase;
