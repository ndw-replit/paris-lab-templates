// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, BellRing, BookOpen, CalendarCheck, Clock3, GraduationCap, HardHat, Laptop, ListChecks, Mail,
  RefreshCcw, Sparkles, Timer, TriangleAlert, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "HR & Talent",
  tagline: "Every starter ready on day one, with buddy, kit and safety training in place and gaps flagged two weeks ahead.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "1 in 3 starters begins without a buddy or safety training.",
    heading: "Preparing one starter today",
    scale: "From signed offer to day one",
    columns: ["Week −3", "Week −2", "Week −1", "Day one"],
    phases: [
      { start: 1, span: 1, name: "Paperwork", text: "Contract and documents chased by email", icon: Mail },
      { start: 2, span: 1, name: "Kit and access", text: "Laptop, badge and accounts raised as tickets", icon: Laptop },
      { start: 3, span: 1, name: "Buddy", text: "Found by the manager, if there is time", icon: Users },
      { start: 4, span: 1, name: "Safety", text: "Safety training booked after day one", icon: HardHat },
    ],
    stats: [
      {
        icon: Clock3, value: "9,600 h", label: "of onboarding coordination a year", text: "15 HR coordinators and line managers, 1,200 starters",
        visual: { kind: "people", count: 5.8, label: "≈ 5.8 full-time people" },
      },
      {
        icon: TriangleAlert, value: "1 in 3", label: "starters has a gap on day one", text: "No buddy, or safety training not started",
        visual: { kind: "ratio", of: 3, icon: TriangleAlert },
      },
      {
        icon: UserPlus, value: "€1.2M", label: "a year replacing starters who leave early", text: "Starters who leave within 90 days, and slow first weeks",
        visual: { kind: "chips", items: ["Early leavers", "Re-hiring", "Idle first days"] },
      },
    ],
    basis:
      "Kestrel welcomes about 1,200 starters a year, 100 a month across 40 sites. Paperwork is chased by email, kit and access are raised as separate tickets, buddies are found by the manager when there is time and safety training is booked after day one, so 1 in 3 starters begins with a gap. That is about 9,600 hours a year, roughly 5.8 full-time people, and replacing starters who leave within 90 days costs €1.2M a year. Basis: 15 HR coordinators spend 600 hours a month on onboarding and line managers 200 hours chasing it.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to productive", value: "8 weeks", caption: "Weeks until a new technician works without supervision", visual: { kind: "cells", count: 8 } },
      {
        id: "M2", name: "Onboarding effort", value: "800 h", unit: "a month", caption: "Time spent preparing starters and chasing gaps",
        visual: { kind: "split", legend: true, parts: [{ label: "HR coordinators · 600 h", share: 75 }, { label: "Line managers · 200 h", share: 25 }] },
      },
      {
        id: "M3", name: "Ready on day one", value: "67%", caption: "Starters with buddy, kit and safety training in place",
        visual: { kind: "progress", share: 67, label: "Ready", rest: "33% with a gap" },
      },
      { id: "M4", name: "Set-up requests re-raised", value: "1 in 5", caption: "Kit and access requests raised again after an error", visual: { kind: "ratio", of: 5, icon: RefreshCcw } },
      {
        id: "M5", name: "Early-leaver cost", value: "€1.2M", unit: "a year", caption: "Replacing starters who leave within 90 days",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.3, display: "€0.3M" },
            { label: "Q2", value: 0.2, display: "€0.2M" },
            { label: "Q3", value: 0.4, display: "€0.4M" },
            { label: "Q4", value: 0.3, display: "€0.3M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€90k", unit: "a year", caption: "Onboarding add-on: 50 seats at €150 a month", visual: { kind: "units", count: 50, columns: 25 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the hub is live.",
  },

  solution: {
    title: "One hub gets every starter ready before day one.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "HR system", icon: Users },
      { name: "IT service desk", icon: Laptop },
      { name: "Learning system", icon: GraduationCap },
      { name: "Handbook", icon: BookOpen },
    ],
    modules: [
      { name: "Role-based checklists", text: "First-week tasks set by role and site", icon: ListChecks },
      { name: "Gap alerts", text: "Missing buddy or safety training flagged", icon: BellRing },
      { name: "AI-drafted answers", text: "Starters' questions answered with citations", icon: Sparkles },
      { name: "Approval and audit trail", text: "HR approves answer sources; all logged", icon: BadgeCheck },
    ],
    outputs: ["Every starter ready on day one", "Gaps flagged 2 weeks ahead"],
    impact: [
      { id: "M1", name: "Time to productive", from: "8 weeks", to: "5 weeks", change: "−3 weeks" },
      { id: "M2", name: "Onboarding effort a month", from: "800 h", to: "270 h", change: "−66%" },
      { id: "M3", name: "Ready on day one", from: "67%", to: "98%", change: "+31 points" },
      { id: "M4", name: "Set-up requests re-raised", from: "1 in 5", to: "1 in 25", change: "−80%" },
      { id: "M5", name: "Early-leaver cost a year", from: "€1.2M", to: "€0.6M", change: "−50%" },
      { id: "M6", name: "Licence spend a year", from: "€90k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a live view of every starter's readiness by site and manager, two weeks before day one. Neither is possible from email and tickets today.",
  },

  financial: {
    benefits: [
      {
        name: "Early leavers avoided", driver: "Avoiding 25% of the €1.2M in year 1, 50% after", metric: "M5", values: [300, 600, 600],
        basis: "25% of the €1.2M spent replacing starters who leave within 90 days is avoided in year 1, 50% from year 2.",
      },
      {
        name: "Hires avoided as hiring grows", driver: "1, 1, then 2 HR coordinator hires not needed, at €52k", metric: "M2", values: [52, 52, 104],
        basis: "Hiring grows 24% over three years, so the 15 HR coordinators would need about 4 more colleagues. Released coordinator time (about 2.9 full-time people) absorbs part of that, so 1, 1 and then 2 hires at €52k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,560 line-manager hours a year at €80", metric: "M2", values: [75, 125, 125],
        basis: "Line managers spend 65% less time chasing onboarding: 1,560 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "50 onboarding add-on seats switched off mid-year 1", metric: "M6", values: [45, 90, 90],
        basis: "50 onboarding add-on seats at €150 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "960 fewer re-raised requests a year", metric: "M4", values: [33, 56, 56],
        basis: "Re-raised kit and access requests fall from 1 in 5 to 1 in 25 of 6,000 a year: 960 fewer at 1 hour and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [140, 70, 70],
    kpis: [
      { icon: Zap, value: "66%", label: "of onboarding hours automated" },
      { icon: Timer, value: "5 weeks", label: "to productive, down from 8" },
      { icon: RefreshCcw, value: "−80%", label: "re-raised requests, 1 in 5 to 1 in 25" },
      { icon: UserPlus, value: "2 hires", label: "avoided as hiring grows 24%, no redundancies" },
      { icon: Wallet, value: "€90k", label: "a year of licences retired" },
    ],
    proof: "A luxury hotel group is building its procedures platform for 40+ hotels on Replit.",
  },

  why: {
    title: "Governed by IT, built by HR, live in weeks.",
    buildLead: "For this hub",
    build: "built by two HR coordinators with Replit Agent, signed in through company SSO, with employee data scoped by role, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with every starter ready on day one.",
    tasks: [
      { name: "Build", text: "Two HR coordinators build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "January's Lyon starters are prepared in it", bar: "Lyon starters", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 40 sites; 15 coordinators trained in 30 minutes", bar: "All 40 sites", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.0, label: "February starters all ready on day one · Mon 1 Feb" },
    decision: "Approve €140k for year 1 and start on 4 January 2027.",
    owner: "Lea Garnier, HR Director",
  },
};

export default businessCase;
