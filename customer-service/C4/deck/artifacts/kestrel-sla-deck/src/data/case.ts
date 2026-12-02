// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, BellRing, CalendarDays, ClipboardList, Clock3, CloudLightning, EyeOff, Phone, PhoneCall, RefreshCcw,
  Sparkles, Ticket, Timer, TriangleAlert, UserPlus, Wallet, Wrench, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Customer Service",
  tagline: "Every open job tracked against its SLA, with risks flagged before the deadline, not after.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Emergency jobs are fixed in 6.8 hours against a 4-hour SLA.",
    heading: "An emergency job today",
    scale: "Hours from the call",
    columns: ["1", "2", "3", "4", "5", "6", "7"],
    phases: [
      { start: 1, span: 1, name: "Logged", text: "Call logged in the queue", icon: Phone },
      { start: 2, span: 2, name: "Unseen", text: "SLA clock not visible to dispatch", icon: EyeOff },
      { start: 4, span: 3, name: "Chased", text: "Supervisors chase by phone after the breach", icon: PhoneCall },
      { start: 7, span: 1, name: "Fixed", text: "Resolved at 6.8 hours", icon: Wrench },
    ],
    stats: [
      {
        icon: Clock3, value: "9,100 h", label: "of SLA tracking and chasing a year", text: "20 supervisors and 8 duty managers",
        visual: { kind: "people", count: 5.5, label: "≈ 5.5 full-time people" },
      },
      {
        icon: Timer, value: "+70%", label: "over the emergency SLA", text: "6.8 hours to fix against a 4-hour target",
        visual: { kind: "journey", points: ["Call", "4 h target", "Fixed, 6.8 h"] },
      },
      {
        icon: TriangleAlert, value: "€1.4M", label: "a year in service credits", text: "Paid when resolution targets are missed",
        visual: { kind: "chips", items: ["Emergency", "Electrical", "Storm peaks"] },
      },
    ],
    basis:
      "Across 5 queues, response targets are met but resolution is not: emergency jobs take 6.8 hours against a 4-hour SLA and electrical jobs 52 hours against 48. Supervisors only see a breach after it happens and chase by phone, and storm peaks are planned in a separate spreadsheet. That is about 9,100 hours a year of tracking and chasing, roughly 5.5 full-time people, and missed resolution targets cost €1.4M in service credits last year. Basis: 20 supervisors spend 640 hours a month on SLA tracking and 8 duty managers 120 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Emergency resolution", value: "6.8 h", caption: "Hours from call to fix on emergency jobs; the SLA is 4", visual: { kind: "cells", count: 7, mark: [3, 6] } },
      {
        id: "M2", name: "Tracking effort", value: "760 h", unit: "a month", caption: "Supervisors and duty managers tracking clocks and chasing",
        visual: { kind: "split", legend: true, parts: [{ label: "Supervisors · 640 h", share: 84.2 }, { label: "Duty managers · 120 h", share: 15.8 }] },
      },
      {
        id: "M3", name: "Jobs inside SLA", value: "81%", caption: "Jobs resolved within their contract target",
        visual: { kind: "progress", share: 81, label: "Inside SLA", rest: "19% late" },
      },
      { id: "M4", name: "Escalations", value: "1 in 10", caption: "Priority jobs escalated to a manager after a breach", visual: { kind: "ratio", of: 10, icon: RefreshCcw } },
      {
        id: "M5", name: "Service credits", value: "€1.4M", unit: "a year", caption: "Credits paid for missed resolution targets",
        visual: {
          kind: "bars",
          items: [
            { label: "Emergency", value: 0.7, display: "€0.7M" },
            { label: "Electrical", value: 0.4, display: "€0.4M" },
            { label: "Heating", value: 0.2, display: "€0.2M" },
            { label: "Other", value: 0.1, display: "€0.1M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€90k", unit: "a year", caption: "Reporting add-on: 30 seats at €250 a month", visual: { kind: "units", count: 30, columns: 30 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the dashboard is live.",
  },

  solution: {
    title: "One dashboard flags every job before it breaches its SLA.",
    sourcesLabel: "Connected sources, synced every 5 minutes",
    sources: [
      { name: "Ticket system", icon: Ticket },
      { name: "Job system", icon: ClipboardList },
      { name: "Rota", icon: CalendarDays },
      { name: "Weather alerts", icon: CloudLightning },
    ],
    modules: [
      { name: "Live SLA clocks", text: "Every open job against its contract target", icon: Timer },
      { name: "Breach alerts", text: "Jobs at 75% of target flagged to dispatch", icon: BellRing },
      { name: "AI-drafted storm plans", text: "Cover plans drafted for the duty manager", icon: Sparkles },
      { name: "Approval and audit trail", text: "Duty manager approves; every action logged", icon: BadgeCheck },
    ],
    outputs: ["Emergency jobs fixed within 4 hours", "Storm cover planned a day ahead"],
    impact: [
      { id: "M1", name: "Emergency resolution", from: "6.8 h", to: "3.8 h", change: "3 hours sooner" },
      { id: "M2", name: "Tracking effort a month", from: "760 h", to: "220 h", change: "−71%" },
      { id: "M3", name: "Jobs inside SLA", from: "81%", to: "96%", change: "+15 points" },
      { id: "M4", name: "Escalations", from: "1 in 10", to: "1 in 40", change: "−75%" },
      { id: "M5", name: "Service credits a year", from: "€1.4M", to: "€0.6M", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€90k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a live view of every queue against its SLA, and storm cover planned before the weather arrives. Neither is possible with after-the-fact reports today.",
  },

  financial: {
    benefits: [
      {
        name: "Service credits avoided", driver: "Avoiding 30% of the €1.4M in year 1, 60% after", metric: "M5", values: [420, 840, 840],
        basis: "30% of the €1.4M paid in service credits for missed resolution targets is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as volume grows", driver: "1, 2, then 3 supervisor hires not needed, at €65k", metric: "M2", values: [65, 130, 195],
        basis: "Job volume grows 24% over three years, so the 20 supervisors would need about 5 more colleagues. Released supervisor time (about 3.4 full-time people) absorbs part of that, so 1, 2 and then 3 hires at €65k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "950 duty-manager hours a year at €80", metric: "M2", values: [46, 76, 76],
        basis: "8 duty managers spend two-thirds less time tracking and planning cover: 950 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "30 reporting add-on seats switched off mid-year 1", metric: "M6", values: [45, 90, 90],
        basis: "30 reporting add-on seats at €250 a month, switched off mid-year 1.",
      },
      {
        name: "Escalations avoided", driver: "2,700 fewer escalations a year", metric: "M4", values: [70, 117, 117],
        basis: "Escalations fall from 1 in 10 to 1 in 40 of 3,000 priority jobs a month: 2,700 fewer a year at 45 minutes and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [180, 90, 90],
    kpis: [
      { icon: Zap, value: "71%", label: "of SLA tracking hours automated" },
      { icon: Timer, value: "3 hours", label: "sooner emergency fixes, 6.8 h to 3.8 h" },
      { icon: RefreshCcw, value: "−75%", label: "escalations, 1 in 10 to 1 in 40" },
      { icon: UserPlus, value: "3 hires", label: "avoided as volume grows 24%, no redundancies" },
      { icon: Wallet, value: "€90k", label: "a year of licences retired" },
    ],
    proof: "A fintech's support lead built its SLA dashboard in 2 hours and expects to save almost a day a month.",
  },

  why: {
    title: "Governed by IT, built by Customer Service, live in weeks.",
    buildLead: "For this dashboard",
    build: "built by two service supervisors with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with emergency jobs fixed inside 4 hours.",
    tasks: [
      { name: "Build", text: "Two supervisors build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "The emergency queue tracked live in it", bar: "Emergency queue", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 5 queues; 20 supervisors trained in 30 minutes", bar: "All 5 queues", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "First week with no emergency breach · Fri 5 Feb" },
    decision: "Approve €180k for year 1 and start on 4 January 2027.",
    owner: "Nadia Haddad, Customer Service Lead",
  },
};

export default businessCase;
