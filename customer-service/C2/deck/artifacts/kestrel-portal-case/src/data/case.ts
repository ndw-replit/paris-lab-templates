// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Building2, CalendarCheck, CalendarClock, ClipboardList, Clock3, Hourglass, IdCard, MapPin, Phone,
  PhoneCall, Receipt, RefreshCcw, Search, Sparkles, TriangleAlert, UserPlus, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Customer Service",
  tagline: "Visit status, bookings and invoice copies answered online, at any hour, without a call.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Half of our 24,000 calls a month are routine questions.",
    heading: "A routine call today",
    scale: "Minutes from dialling",
    columns: ["1", "2", "3", "4", "5", "6", "7", "8", "9"],
    phases: [
      { start: 1, span: 4, name: "Wait", text: "Customer queues for an agent", icon: Hourglass },
      { start: 5, span: 1, name: "Identify", text: "Site and contract confirmed", icon: IdCard },
      { start: 6, span: 3, name: "Look up", text: "Job, visit and invoice checked in 3 systems", icon: Search },
      { start: 9, span: 1, name: "Answer", text: "Given by phone", icon: Phone },
    ],
    stats: [
      {
        icon: Clock3, value: "13,400 h", label: "on routine calls a year", text: "Agents and the billing team",
        visual: { kind: "people", count: 8.1, label: "≈ 8.1 full-time people" },
      },
      {
        icon: PhoneCall, value: "1 in 2", label: "calls asks a routine question", text: "Where is my technician, book or move a visit, invoice copies",
        visual: {
          kind: "split", legend: true,
          parts: [{ label: "Status · 5,000", share: 41.7 }, { label: "Bookings · 4,500", share: 37.5 }, { label: "Invoices · 2,500", share: 20.8 }],
        },
      },
      {
        icon: TriangleAlert, value: "€700k", label: "a year on overflow call handling", text: "Outsourced overflow and overtime at peak times",
        visual: { kind: "chips", items: ["Overflow partner", "Overtime", "Abandoned calls"] },
      },
    ],
    basis:
      "Kestrel takes about 24,000 calls a month and half are routine: 5,000 ask where the technician is, 4,500 book or move a visit and 2,500 ask for an invoice copy. Each caller waits in the queue, is identified, and is answered after an agent checks 3 systems. That is about 13,400 hours a year, roughly 8.1 full-time people, and peaks cost €700k a year in overflow handling and overtime. Basis: agents spend 1,000 hours a month on routine calls (12,000 at 5 minutes) and the billing team 120 hours on invoice copies.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to an answer", value: "9 min", caption: "Average wait plus handling for a routine question", visual: { kind: "cells", count: 9 } },
      {
        id: "M2", name: "Routine handling", value: "1,120 h", unit: "a month", caption: "Time spent on status, booking and invoice-copy requests",
        visual: { kind: "split", legend: true, parts: [{ label: "Agents · 1,000 h", share: 89.3 }, { label: "Billing · 120 h", share: 10.7 }] },
      },
      {
        id: "M3", name: "Answered first time", value: "71%", caption: "Routine calls resolved without a callback",
        visual: { kind: "progress", share: 71, label: "First time", rest: "29% call back" },
      },
      { id: "M4", name: "Repeat calls", value: "1 in 5", caption: "Customers calling again about the same visit", visual: { kind: "ratio", of: 5, icon: RefreshCcw } },
      {
        id: "M5", name: "Overflow handling", value: "€700k", unit: "a year", caption: "Outsourced overflow and overtime at peak times",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 200, display: "€200k" },
            { label: "Q2", value: 120, display: "€120k" },
            { label: "Q3", value: 130, display: "€130k" },
            { label: "Q4", value: 250, display: "€250k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€120k", unit: "a year", caption: "Customer-messaging add-on: 100 seats at €100 a month", visual: { kind: "units", count: 100, columns: 25 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the portal is live.",
  },

  solution: {
    title: "One portal answers routine questions without a call.",
    sourcesLabel: "Connected sources, synced every 5 minutes",
    sources: [
      { name: "Job system", icon: ClipboardList },
      { name: "Technician GPS", icon: MapPin },
      { name: "Billing", icon: Receipt },
      { name: "Site register", icon: Building2 },
    ],
    modules: [
      { name: "Where is my technician?", text: "Live arrival time for every visit", icon: MapPin },
      { name: "Book or move a visit", text: "Slots offered by skill and area", icon: CalendarCheck },
      { name: "AI-drafted answers", text: "Invoice and contract questions drafted for agents", icon: Sparkles },
      { name: "Hand-off and audit trail", text: "Faults and complaints go to an agent; all logged", icon: BadgeCheck },
    ],
    outputs: ["Routine questions answered online", "Faults and complaints to an agent"],
    impact: [
      { id: "M1", name: "Time to an answer", from: "9 min", to: "Instant", change: "Online, 24/7" },
      { id: "M2", name: "Routine handling a month", from: "1,120 h", to: "460 h", change: "−59%" },
      { id: "M3", name: "Answered first time", from: "71%", to: "90%", change: "+19 points" },
      { id: "M4", name: "Repeat calls", from: "1 in 5", to: "1 in 15", change: "−67%" },
      { id: "M5", name: "Overflow handling a year", from: "€700k", to: "€210k", change: "−70%" },
      { id: "M6", name: "Licence spend a year", from: "€120k", to: "€0", change: "Add-on retired" },
    ],
    capability: "answers at any hour, and a live view of why customers get in touch. Neither is possible by phone alone today.",
  },

  financial: {
    benefits: [
      {
        name: "Overflow costs avoided", driver: "Avoiding 35% of the €700k in year 1, 70% after", metric: "M5", values: [245, 490, 490],
        basis: "35% of the €700k spent on overflow handling and overtime is avoided in year 1, 70% from year 2.",
      },
      {
        name: "Hires avoided as volume grows", driver: "1, 3, then 4 agent hires not needed, at €52k", metric: "M2", values: [52, 156, 208],
        basis: "Call volume grows 24% over three years, so the 140 agents would need about 34 more colleagues. Released agent time (about 4.4 full-time people) absorbs part of that, so 1, 3 and then 4 hires at €52k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Billing time released", driver: "720 billing-team hours a year at €58", metric: "M2", values: [25, 42, 42],
        basis: "The billing team spends half as long on invoice copies: 720 hours a year at €58 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "100 messaging add-on seats switched off mid-year 1", metric: "M6", values: [60, 120, 120],
        basis: "100 customer-messaging add-on seats at €100 a month, switched off mid-year 1.",
      },
      {
        name: "Repeat calls avoided", driver: "19,200 fewer repeat calls a year", metric: "M4", values: [67, 111, 111],
        basis: "Repeat calls fall from 1 in 5 to 1 in 15 of 12,000 routine calls a month: 19,200 fewer a year at 6 minutes and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [180, 90, 90],
    kpis: [
      { icon: Zap, value: "59%", label: "of routine call hours automated" },
      { icon: CalendarClock, value: "24/7", label: "answers online, instead of a 9-minute call" },
      { icon: RefreshCcw, value: "−67%", label: "repeat calls, 1 in 5 to 1 in 15" },
      { icon: UserPlus, value: "4 hires", label: "avoided as volume grows 24%, no redundancies" },
      { icon: Wallet, value: "€120k", label: "a year of licences retired" },
    ],
    proof: "A UK healthcare provider built its patient portal in 4 days and saved £100k+ against agency quotes.",
  },

  why: {
    title: "Governed by IT, built by Customer Service, live in weeks.",
    buildLead: "For this portal",
    build: "built by two service analysts with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, answering routine questions online.",
    tasks: [
      { name: "Build", text: "Two service analysts build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "40 client sites use it for visit status", bar: "40 client sites", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 400 client sites; agents briefed in 30 minutes", bar: "All 400 sites", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.6, label: "Portal open to all 400 client sites · Thu 4 Feb" },
    decision: "Approve €180k for year 1 and start on 4 January 2027.",
    owner: "Nadia Haddad, Customer Service Lead",
  },
};

export default businessCase;
