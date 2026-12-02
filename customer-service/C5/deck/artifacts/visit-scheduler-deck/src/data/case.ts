// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Building2, CalendarCheck, CalendarDays, ClipboardList, Clock3, IdCard, Phone, PhoneCall, RefreshCcw,
  Route, Search, Sparkles, TriangleAlert, UserPlus, UserRound, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "Customer Service",
  tagline: "Every planned visit confirmed in one contact, with the right technician and cover gaps raised a week ahead.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "Booking one visit takes 3 calls, a voicemail and 2 days.",
    heading: "Booking a planned visit today",
    scale: "Half-days from the request",
    columns: ["1", "2", "3", "4"],
    phases: [
      { start: 1, span: 1, name: "Request", text: "Customer calls with a preferred day", icon: Phone },
      { start: 2, span: 1, name: "Search", text: "Planner checks skills and areas by hand", icon: Search },
      { start: 3, span: 1, name: "Call back", text: "Voicemail, then a second call", icon: PhoneCall },
      { start: 4, span: 1, name: "Confirm", text: "Slot confirmed on day 2", icon: CalendarCheck },
    ],
    stats: [
      {
        icon: Clock3, value: "12,700 h", label: "of booking and re-booking a year", text: "24 planners and 10 field supervisors",
        visual: { kind: "people", count: 7.7, label: "≈ 7.7 full-time people" },
      },
      {
        icon: UserRound, value: "3 in 20", label: "requests have no matching technician", text: "No one with the right skill in that area that week",
        visual: { kind: "units", count: 20, columns: 20, mark: 3 },
      },
      {
        icon: TriangleAlert, value: "€1.2M", label: "a year on failed visits", text: "Wrong skill, no access or customer not in",
        visual: { kind: "chips", items: ["Wrong skill", "No access", "Customer out"] },
      },
    ],
    basis:
      "About 9,000 planned visits are booked each month. Each takes 3 calls and a voicemail over 2 days while a planner checks skills and areas by hand, and 3 requests in 20 have no technician with the right skill in that area. That is about 12,700 hours a year, roughly 7.7 full-time people, and failed visits cost €1.2M last year. Basis: 24 planners spend 900 hours a month booking and 10 field supervisors 160 hours covering gaps.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Time to confirm", value: "2 days", caption: "From the customer's request to a confirmed slot",
        visual: { kind: "cells", count: 4, labels: ["D1 AM", "D1 PM", "D2 AM", "D2 PM"] },
      },
      {
        id: "M2", name: "Booking effort", value: "1,060 h", unit: "a month", caption: "Planner time booking visits and supervisors covering gaps",
        visual: { kind: "split", legend: true, parts: [{ label: "Planners · 900 h", share: 84.9 }, { label: "Supervisors · 160 h", share: 15.1 }] },
      },
      {
        id: "M3", name: "Booked in one contact", value: "35%", caption: "Visits confirmed in the customer's first contact",
        visual: { kind: "progress", share: 35, label: "One contact", rest: "65% need more" },
      },
      { id: "M4", name: "Failed visits", value: "1 in 12", caption: "Visits where the job could not be done", visual: { kind: "ratio", of: 12, icon: RefreshCcw } },
      {
        id: "M5", name: "Failed-visit cost", value: "€1.2M", unit: "a year", caption: "Technician time and travel wasted on failed visits",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 300, display: "€300k" },
            { label: "Q2", value: 250, display: "€250k" },
            { label: "Q3", value: 300, display: "€300k" },
            { label: "Q4", value: 350, display: "€350k" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€130k", unit: "a year", caption: "Scheduling add-on: 45 seats at €240 a month", visual: { kind: "units", count: 45, columns: 15 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the scheduler is live.",
  },

  solution: {
    title: "One scheduler confirms a visit in one contact, not 3 calls.",
    sourcesLabel: "Connected sources, synced every 5 minutes",
    sources: [
      { name: "Job system", icon: ClipboardList },
      { name: "Technician skills", icon: IdCard },
      { name: "Rota", icon: CalendarDays },
      { name: "Site register", icon: Building2 },
    ],
    modules: [
      { name: "Customer slot choice", text: "Customers pick from slots that fit", icon: CalendarCheck },
      { name: "Skill and area match", text: "Only technicians who can do the job", icon: Route },
      { name: "AI-drafted reminders", text: "Day-before reminders with access notes", icon: Sparkles },
      { name: "Approval and audit trail", text: "Cover gaps approved; every change logged", icon: BadgeCheck },
    ],
    outputs: ["Visits confirmed in one contact", "Cover gaps raised a week ahead"],
    impact: [
      { id: "M1", name: "Time to confirm", from: "2 days", to: "Same call", change: "Confirmed at once" },
      { id: "M2", name: "Booking effort a month", from: "1,060 h", to: "330 h", change: "−69%" },
      { id: "M3", name: "Booked in one contact", from: "35%", to: "90%", change: "+55 points" },
      { id: "M4", name: "Failed visits", from: "1 in 12", to: "1 in 30", change: "−60%" },
      { id: "M5", name: "Failed-visit cost a year", from: "€1.2M", to: "€0.5M", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€130k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a week-ahead view of skill gaps by area, so cover is arranged before customers wait. Neither is possible with phone booking today.",
  },

  financial: {
    benefits: [
      {
        name: "Failed visits avoided", driver: "Avoiding 30% of the €1.2M in year 1, 60% after", metric: "M5", values: [360, 720, 720],
        basis: "30% of the €1.2M of technician time and travel lost to failed visits is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as volume grows", driver: "1, 3, then 4 planner hires not needed, at €55k", metric: "M2", values: [55, 165, 220],
        basis: "Visit volume grows 24% over three years, so the 24 planners would need about 6 more colleagues. Released planner time (about 4.6 full-time people) absorbs most of that, so 1, 3 and then 4 hires at €55k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,200 supervisor hours a year at €80", metric: "M2", values: [58, 96, 96],
        basis: "10 field supervisors spend 62% less time covering gaps: 1,200 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "45 scheduling add-on seats switched off mid-year 1", metric: "M6", values: [65, 130, 130],
        basis: "45 scheduling add-on seats at €240 a month, switched off mid-year 1.",
      },
      {
        name: "Chase calls avoided", driver: "21,600 fewer chase calls a year", metric: "M3", values: [63, 104, 104],
        basis: "Customers chasing a booking fall by 60% from 3,000 calls a month: 21,600 fewer a year at 5 minutes of agent time and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [180, 90, 90],
    kpis: [
      { icon: Zap, value: "69%", label: "of booking hours automated" },
      { icon: CalendarCheck, value: "Same call", label: "confirmation, down from 2 days" },
      { icon: RefreshCcw, value: "−60%", label: "failed visits, 1 in 12 to 1 in 30" },
      { icon: UserPlus, value: "4 hires", label: "avoided as volume grows 24%, no redundancies" },
      { icon: Wallet, value: "€130k", label: "a year of licences retired" },
    ],
    proof: "A sports league built its scheduling in-house instead of six-figure vendor quotes.",
  },

  why: {
    title: "Governed by IT, built by Field Operations, live in weeks.",
    buildLead: "For this scheduler",
    build: "built by two planners with Replit Agent, signed in through company SSO, connected only through IT-approved connectors, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, confirming every visit in one contact.",
    tasks: [
      { name: "Build", text: "Two planners build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Lyon and Annecy book their visits in it", bar: "Lyon and Annecy", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All regions; 24 planners trained in 30 minutes", bar: "All regions", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.4, label: "Every region booking in one contact · Wed 3 Feb" },
    decision: "Approve €180k for year 1 and start on 4 January 2027.",
    owner: "Claire Fontaine, Field Operations",
  },
};

export default businessCase;
