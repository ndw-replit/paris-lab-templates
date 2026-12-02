// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, BellRing, CalendarClock, CalendarDays, Clock3, Database, FileSpreadsheet, GraduationCap, HardHat, Mail,
  RefreshCcw, Sparkles, TriangleAlert, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "HR & Talent",
  tagline: "Every mandatory certificate tracked in one register, with renewals booked 60 days before expiry around the rota.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "1,200 work days a year are lost to lapsed certificates.",
    heading: "The monthly certificate check today",
    scale: "Week of the month",
    columns: ["1", "2", "3", "4"],
    phases: [
      { start: 1, span: 1, name: "Export", text: "Expiry dates pulled from 40 site spreadsheets", icon: FileSpreadsheet },
      { start: 2, span: 1, name: "Match", text: "Names matched to the rota by hand", icon: Users },
      { start: 3, span: 1, name: "Chase", text: "Managers emailed to release people", icon: Mail },
      { start: 4, span: 1, name: "Book", text: "Courses booked 10 days before expiry", icon: CalendarClock },
    ],
    stats: [
      {
        icon: Clock3, value: "8,400 h", label: "of certificate admin a year", text: "10 training coordinators and 40 site managers",
        visual: { kind: "people", count: 5.1, label: "≈ 5.1 full-time people" },
      },
      {
        icon: TriangleAlert, value: "1 in 10", label: "renewals booked after expiry", text: "Working at height, F-gas, first aid and electrical",
        visual: { kind: "ratio", of: 10, icon: TriangleAlert },
      },
      {
        icon: HardHat, value: "€1.5M", label: "a year covering stood-down technicians", text: "A technician with a lapsed certificate cannot work",
        visual: { kind: "chips", items: ["Agency cover", "Overtime", "Missed visits"] },
      },
    ],
    basis:
      "Kestrel tracks about 14,000 mandatory certificates for 3,500 technicians in 40 site spreadsheets. Each month coordinators pull expiry dates, match names to the rota by hand and email managers to release people, so courses are booked 10 days before expiry and 1 renewal in 10 is booked after it. That is about 8,400 hours a year, roughly 5.1 full-time people, and covering about 1,200 stood-down days costs €1.5M a year. Basis: 10 training coordinators spend 500 hours a month on certificate admin and 40 site managers 200 hours.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      {
        id: "M1", name: "Renewal notice", value: "10 days", caption: "Days before expiry that a renewal is booked",
        visual: { kind: "cells", count: 6, labels: ["60 d", "50 d", "40 d", "30 d", "20 d", "10 d"] },
      },
      {
        id: "M2", name: "Admin effort", value: "700 h", unit: "a month", caption: "Time spent tracking, matching and booking renewals",
        visual: { kind: "split", legend: true, parts: [{ label: "Training coordinators · 500 h", share: 71.4 }, { label: "Site managers · 200 h", share: 28.6 }] },
      },
      {
        id: "M3", name: "Booked 30+ days ahead", value: "45%", caption: "Renewals booked at least 30 days before expiry",
        visual: { kind: "progress", share: 45, label: "30+ days ahead", rest: "55% later" },
      },
      { id: "M4", name: "Course re-bookings", value: "1 in 6", caption: "Bookings moved because the technician can't be released", visual: { kind: "ratio", of: 6, icon: RefreshCcw } },
      {
        id: "M5", name: "Cover for lapsed certificates", value: "€1.5M", unit: "a year", caption: "Agency cover and overtime for stood-down technicians",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.4, display: "€0.4M" },
            { label: "Q2", value: 0.3, display: "€0.3M" },
            { label: "Q3", value: 0.4, display: "€0.4M" },
            { label: "Q4", value: 0.4, display: "€0.4M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€72k", unit: "a year", caption: "Training-records add-on: 40 seats at €150 a month", visual: { kind: "units", count: 40, columns: 20 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the tracker is live.",
  },

  solution: {
    title: "One tracker books every renewal 60 days before expiry.",
    sourcesLabel: "Connected sources, synced daily",
    sources: [
      { name: "HR system", icon: Users },
      { name: "Site spreadsheets", icon: FileSpreadsheet },
      { name: "Training providers", icon: GraduationCap },
      { name: "Crew rota", icon: CalendarDays },
    ],
    modules: [
      { name: "One expiry register", text: "Every certificate, person and site in one place", icon: Database },
      { name: "60-day alerts", text: "Safety-critical certificates flagged first", icon: BellRing },
      { name: "AI-drafted bookings", text: "Course dates proposed around the rota", icon: Sparkles },
      { name: "Approval and audit trail", text: "Each booking approved by the site manager", icon: BadgeCheck },
    ],
    outputs: ["Renewals booked 60 days ahead", "No technician stood down"],
    impact: [
      { id: "M1", name: "Renewal notice", from: "10 days", to: "60 days", change: "6× the notice" },
      { id: "M2", name: "Admin effort a month", from: "700 h", to: "230 h", change: "−67%" },
      { id: "M3", name: "Booked 30+ days ahead", from: "45%", to: "95%", change: "+50 points" },
      { id: "M4", name: "Course re-bookings", from: "1 in 6", to: "1 in 25", change: "−76%" },
      { id: "M5", name: "Cover for lapsed certificates", from: "€1.5M", to: "€0.6M", change: "−60%" },
      { id: "M6", name: "Licence spend a year", from: "€72k", to: "€0", change: "Add-on retired" },
    ],
    capability: "a live view of certified capacity by site and skill, so no contract is staffed on a lapsed certificate. Neither is possible from spreadsheets today.",
  },

  financial: {
    benefits: [
      {
        name: "Cover days avoided", driver: "Avoiding 30% of the €1.5M in year 1, 60% after", metric: "M5", values: [450, 900, 900],
        basis: "30% of the €1.5M spent covering about 1,200 stood-down days at €1,250 is avoided in year 1, 60% from year 2.",
      },
      {
        name: "Hires avoided as headcount grows", driver: "1, 1, then 2 training-coordinator hires not needed, at €55k", metric: "M2", values: [55, 55, 110],
        basis: "Headcount, and so certificates, grow 24% over three years, so the 10 training coordinators would need about 2 more colleagues. Released coordinator time (about 2.4 full-time people) absorbs that, so 1, 1 and then 2 hires at €55k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,620 site-manager hours a year at €80", metric: "M2", values: [78, 130, 130],
        basis: "40 site managers spend 67% less time on certificate admin: 1,620 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "40 training-records seats switched off mid-year 1", metric: "M6", values: [36, 72, 72],
        basis: "40 training-records add-on seats at €150 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "760 fewer course re-bookings a year", metric: "M4", values: [26, 44, 44],
        basis: "Course re-bookings fall from 1 in 6 to 1 in 25 of 6,000 renewals a year: 760 fewer at 1 hour and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [180, 90, 90],
    kpis: [
      { icon: Zap, value: "67%", label: "of certificate admin hours automated" },
      { icon: CalendarClock, value: "60 days", label: "renewal notice, up from 10" },
      { icon: RefreshCcw, value: "−76%", label: "course re-bookings, 1 in 6 to 1 in 25" },
      { icon: UserPlus, value: "2 hires", label: "avoided as headcount grows 24%, no redundancies" },
      { icon: Wallet, value: "€72k", label: "a year of licences retired" },
    ],
    proof: "A UK fire and rescue service's learning platform was nominated for a national award.",
  },

  why: {
    title: "Governed by IT, built by HR, live in weeks.",
    buildLead: "For this tracker",
    build: "built by two training coordinators with Replit Agent, signed in through company SSO, with employee data scoped by role, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, booking every renewal 60 days ahead.",
    tasks: [
      { name: "Build", text: "Two training coordinators build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Grenoble's technicians are tracked in it", bar: "Grenoble sites", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All 40 sites; 10 coordinators trained in 30 minutes", bar: "All 40 sites", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "Every renewal due by early April booked · Fri 5 Feb" },
    decision: "Approve €180k for year 1 and start on 4 January 2027.",
    owner: "Lea Garnier, HR Director",
  },
};

export default businessCase;
