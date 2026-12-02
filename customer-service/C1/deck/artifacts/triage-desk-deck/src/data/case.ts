// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Building2, ClipboardList, Clock3, Filter, Inbox, Layers, ListOrdered, Phone, RefreshCcw, Search, Send,
  Sparkles, Ticket, Timer, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Customer Service",
  tagline: "Every urgent ticket answered within 30 minutes, and every repeated fault investigated once.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Urgent tickets wait up to 7 hours in a hand-sorted queue.",
    heading: "An urgent ticket today",
    scale: "Hours from arrival",
    columns: ["1", "2", "3", "4", "5", "6", "7"],
    phases: [
      { start: 1, span: 2, name: "Queue", text: "Lands among 900 tickets a day, oldest first", icon: Inbox },
      { start: 3, span: 2, name: "Sort", text: "Read and re-routed by hand", icon: Filter },
      { start: 5, span: 2, name: "Investigate", text: "Same fault looked into again by another agent", icon: Search },
      { start: 7, span: 1, name: "Reply", text: "First reply at 7 hours", icon: Send },
    ],
    stats: [
      {
        icon: Clock3, value: "15,800 h", label: "of sorting and chasing a year", text: "Agents and 12 team leads, every day",
        visual: { kind: "people", count: 9.6, label: "≈ 9.6 full-time people" },
      },
      {
        icon: Timer, value: "7 hours", label: "before an urgent ticket is answered", text: "The target is 4 hours; 1 in 5 urgent tickets misses it",
        visual: { kind: "journey", points: ["Logged", "4 h target", "Answered, 7 h"] },
      },
      {
        icon: TriangleAlert, value: "€900k", label: "a year in service credits", text: "Paid to clients when urgent response targets are missed",
        visual: { kind: "chips", items: ["Missed 4-hour targets", "Escalations", "Client penalties"] },
      },
    ],
    basis:
      "About 900 tickets a day arrive in one queue and are worked oldest first. Agents read and re-route them by hand, and the same fault is investigated again by different people: in November, 9 schools reported the same boiler error separately. Urgent tickets wait up to 7 hours for a first reply against a 4-hour target. That is about 15,800 hours a year of sorting and chasing, roughly 9.6 full-time people, and missed response targets cost €900k in service credits last year. Basis: agents spend 1,100 hours a month sorting and re-routing, and 12 team leads 220 hours managing the queue.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Urgent first reply", value: "7 h", caption: "Hours from arrival to first reply on urgent tickets; the target is 4", visual: { kind: "cells", count: 7 } },
      {
        id: "M2", name: "Triage effort", value: "1,320 h", unit: "a month", caption: "Time spent sorting, re-routing and chasing tickets",
        visual: { kind: "split", legend: true, parts: [{ label: "Agents · 1,100 h", share: 83.3 }, { label: "Team leads · 220 h", share: 16.7 }] },
      },
      {
        id: "M3", name: "Urgent on target", value: "78%", caption: "Urgent tickets answered within the 4-hour target",
        visual: { kind: "progress", share: 78, label: "Within 4 h", rest: "22% late" },
      },
      { id: "M4", name: "Duplicate investigations", value: "1 in 6", caption: "Faults investigated again because a linked ticket was missed", visual: { kind: "ratio", of: 6, icon: RefreshCcw } },
      {
        id: "M5", name: "Service credits", value: "€900k", unit: "a year", caption: "Credits paid to clients for missed response targets",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 250, display: "€250k" },
            { label: "Q2", value: 180, display: "€180k" },
            { label: "Q3", value: 170, display: "€170k" },
            { label: "Q4", value: 300, display: "€300k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€168k", unit: "a year", caption: "Ticket-routing add-on: 140 agent seats at €100 a month", visual: { kind: "units", count: 140, columns: 35 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the desk is live.",
  },

  solution: {
    title: "One triage desk answers urgent tickets within 30 minutes.",
    sourcesLabel: "Connected sources, synced every 5 minutes",
    sources: [
      { name: "Ticket system", icon: Ticket },
      { name: "Phone and email", icon: Phone },
      { name: "Site register", icon: Building2 },
      { name: "Job system", icon: ClipboardList },
    ],
    modules: [
      { name: "Risk-first queue", text: "Urgent and safety tickets sorted to the top", icon: ListOrdered },
      { name: "Linked problems", text: "The same fault at many sites grouped as one", icon: Layers },
      { name: "AI-drafted replies", text: "Replies and site updates drafted for approval", icon: Sparkles },
      { name: "Approval and audit trail", text: "Agents approve every reply; every step logged", icon: BadgeCheck },
    ],
    outputs: ["Urgent tickets answered in 30 minutes", "One investigation per fault"],
    impact: [
      { id: "M1", name: "Urgent first reply", from: "7 h", to: "30 min", change: "−93%" },
      { id: "M2", name: "Triage effort a month", from: "1,320 h", to: "400 h", change: "−70%" },
      { id: "M3", name: "Urgent on target", from: "78%", to: "98%", change: "+20 points" },
      { id: "M4", name: "Duplicate investigations", from: "1 in 6", to: "1 in 40", change: "−85%" },
      { id: "M5", name: "Service credits a year", from: "€900k", to: "€360k", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€168k", to: "€0", change: "Add-on retired" },
    ],
    capability: "one view of every fault across all sites, so a pattern is spotted on the second ticket, not the ninth. Neither is possible with a hand-sorted queue today.",
  },

  financial: {
    benefits: [
      {
        name: "Service credits avoided", driver: "Avoiding 30% of the €900k in year 1, 60% after", metric: "M5", values: [270, 540, 540],
        basis: "30% of the €900k paid in service credits for missed response targets is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as volume grows", driver: "2, 4, then 5 agent hires not needed, at €52k", metric: "M2", values: [104, 208, 260],
        basis: "Ticket volume grows 24% over three years, so the 140 agents would need about 34 more colleagues. Released agent time (about 5.8 full-time people) absorbs part of that, so 2, 4 and then 5 hires at €52k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,540 team-lead hours a year at €80", metric: "M2", values: [74, 123, 123],
        basis: "12 team leads spend 58% less time managing the queue: 1,540 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "140 routing add-on seats switched off mid-year 1", metric: "M6", values: [84, 168, 168],
        basis: "140 ticket-routing add-on seats at €100 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "2,040 fewer duplicate investigations a year", metric: "M4", values: [71, 118, 118],
        basis: "Duplicate investigations fall from 1 in 6 to 1 in 40 of 1,200 fault investigations a month: 2,040 fewer a year at 1 hour of engineer time and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [180, 90, 90],
    kpis: [
      { icon: Zap, value: "70%", label: "of triage hours automated" },
      { icon: Timer, value: "30 min", label: "urgent first reply, down from 7 hours" },
      { icon: RefreshCcw, value: "−85%", label: "duplicate investigations, 1 in 6 to 1 in 40" },
      { icon: UserPlus, value: "5 hires", label: "avoided as volume grows 24%, no redundancies" },
      { icon: Wallet, value: "€168k", label: "a year of licences retired" },
    ],
    proof: "A restaurant group cut ticket response time by about 90%.",
  },

  why: {
    title: "Governed by IT, built by Customer Service, live in weeks.",
    buildLead: "For this triage desk",
    build: "built by two service team leads with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, answering urgent tickets in 30 minutes.",
    tasks: [
      { name: "Build", text: "Two team leads build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "The emergency queue runs through it", bar: "Emergency queue", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 5 queues; 140 agents trained in 30 minutes", bar: "All 5 queues", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "Every urgent ticket answered in 30 min · Fri 5 Feb" },
    decision: "Approve €180k for year 1 and start on 4 January 2027.",
    owner: "Nadia Haddad, Customer Service Lead",
  },
};

export default businessCase;
