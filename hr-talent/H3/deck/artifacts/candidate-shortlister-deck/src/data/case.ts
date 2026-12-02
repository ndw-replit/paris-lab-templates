// All slide wording and figures for this deck. Company name, product name, colours and font are in src/brand.ts.
import {
  BadgeCheck, Briefcase, Clock3, Download, FileSearch, Globe, ListChecks, PhoneCall, RefreshCcw, Send, ShieldCheck,
  Sparkles, Timer, TriangleAlert, UserPlus, Users, Wallet, Zap,
} from "lucide-react";
import type { BusinessCase } from "./types";

export const businessCase: BusinessCase = {
  stream: "HR & Talent",
  tagline: "Every application checked against published criteria, with a shortlist in 2 days and a person deciding on every candidate.",
  audience: "Prepared for the Executive Committee · December 2026",

  problem: {
    title: "36,000 applications a year are screened by hand.",
    heading: "Shortlisting one technician role today",
    scale: "Working days from the closing date",
    columns: ["1", "2", "3", "4", "5"],
    phases: [
      { start: 1, span: 1, name: "Collect", text: "CVs downloaded from 3 job boards", icon: Download },
      { start: 2, span: 2, name: "Screen", text: "Each CV read against the must-haves", icon: FileSearch },
      { start: 4, span: 1, name: "Check", text: "Licences and clearances confirmed by phone", icon: PhoneCall },
      { start: 5, span: 1, name: "Shortlist", text: "Sent to the hiring manager on day 5", icon: Send },
    ],
    stats: [
      {
        icon: Clock3, value: "10,800 h", label: "of screening a year", text: "14 recruiters and hiring managers, 1,200 hires",
        visual: { kind: "people", count: 6.5, label: "≈ 6.5 full-time people" },
      },
      {
        icon: Timer, value: "5 days", label: "to send a shortlist", text: "Strong technicians accept other offers first",
        visual: { kind: "journey", points: ["Closing date", "Day 3", "Shortlist, day 5"] },
      },
      {
        icon: TriangleAlert, value: "€2.0M", label: "a year on agency cover for open roles", text: "Agency technicians and overtime while roles stay open",
        visual: { kind: "chips", items: ["Agency technicians", "Overtime", "Subcontracted jobs"] },
      },
    ],
    basis:
      "Kestrel hires about 1,200 people a year from about 36,000 applications. Recruiters download CVs from 3 job boards, read each one against the must-haves, confirm licences and clearances by phone and send a shortlist on day 5, by which time strong technicians have often accepted elsewhere. That is about 10,800 hours a year, roughly 6.5 full-time people, and agency cover while roles stay open costs €2.0M a year. Basis: 14 recruiters spend 750 hours a month screening (15 minutes an application) and hiring managers 150 hours reviewing CVs.",
  },

  metrics: {
    title: "Six measures will show the change. This is where we start.",
    items: [
      { id: "M1", name: "Time to shortlist", value: "5 days", caption: "Working days from the closing date to a shortlist", visual: { kind: "cells", count: 5 } },
      {
        id: "M2", name: "Screening effort", value: "900 h", unit: "a month", caption: "Time spent reading, checking and reviewing applications",
        visual: { kind: "split", legend: true, parts: [{ label: "Recruiters · 750 h", share: 83.3 }, { label: "Hiring managers · 150 h", share: 16.7 }] },
      },
      {
        id: "M3", name: "Shortlists accepted", value: "60%", caption: "Shortlists the hiring manager accepts without changes",
        visual: { kind: "progress", share: 60, label: "Accepted", rest: "40% redone" },
      },
      { id: "M4", name: "Interviews without a must-have", value: "1 in 6", caption: "Candidates interviewed who lack a licence or clearance", visual: { kind: "ratio", of: 6, icon: RefreshCcw } },
      {
        id: "M5", name: "Agency cover for open roles", value: "€2.0M", unit: "a year", caption: "Agency technicians and overtime while roles stay open",
        visual: {
          kind: "bars",
          items: [
            { label: "Q1", value: 0.5, display: "€0.5M" },
            { label: "Q2", value: 0.4, display: "€0.4M" },
            { label: "Q3", value: 0.5, display: "€0.5M" },
            { label: "Q4", value: 0.6, display: "€0.6M" },
          ],
        },
      },
      { id: "M6", name: "Licence spend", value: "€75k", unit: "a year", caption: "Screening add-on: 25 seats at €250 a month", visual: { kind: "units", count: 25, columns: 25 } },
    ],
    footnote: "Baselines from the last 12 months. Each measure is tracked monthly once the shortlister is live.",
  },

  solution: {
    title: "One shortlister sends a checked shortlist in 2 days.",
    sourcesLabel: "Connected sources, synced hourly",
    sources: [
      { name: "Job boards", icon: Briefcase },
      { name: "Careers site", icon: Globe },
      { name: "HR system", icon: Users },
      { name: "Role criteria", icon: ListChecks },
    ],
    modules: [
      { name: "Published criteria", text: "Must-haves agreed per role before screening", icon: ListChecks },
      { name: "Evidence checks", text: "Licences and clearances matched to each CV", icon: ShieldCheck },
      { name: "AI-drafted assessments", text: "Each score explained for the recruiter", icon: Sparkles },
      { name: "Approval and audit trail", text: "A person decides on every candidate; all logged", icon: BadgeCheck },
    ],
    outputs: ["Checked shortlist in 2 days", "A person decides on every candidate"],
    impact: [
      { id: "M1", name: "Time to shortlist", from: "5 days", to: "2 days", change: "−60%" },
      { id: "M2", name: "Screening effort a month", from: "900 h", to: "300 h", change: "−67%" },
      { id: "M3", name: "Shortlists accepted", from: "60%", to: "90%", change: "+30 points" },
      { id: "M4", name: "Interviews without a must-have", from: "1 in 6", to: "1 in 30", change: "−80%" },
      { id: "M5", name: "Agency cover for open roles", from: "€2.0M", to: "€1.4M", change: "−30%" },
      { id: "M6", name: "Licence spend a year", from: "€75k", to: "€0", change: "Add-on retired" },
    ],
    capability: "an explained record of why each candidate was shortlisted, ready for any fairness review. Neither is possible from inbox screening today.",
  },

  financial: {
    benefits: [
      {
        name: "Agency cover avoided", driver: "Avoiding 15% of the €2.0M in year 1, 30% after", metric: "M5", values: [300, 600, 600],
        basis: "Shortlists 3 days sooner mean roles fill sooner: 15% of the €2.0M spent on agency cover and overtime is avoided in year 1, 30% from year 2.",
      },
      {
        name: "Hires avoided as hiring grows", driver: "1, 2, then 3 recruiter hires not needed, at €60k", metric: "M2", values: [60, 120, 180],
        basis: "Hiring grows 24% over three years, so the 14 recruiters would need about 3 more colleagues. Released recruiter time (about 3.6 full-time people) absorbs that, so 1, 2 and then 3 hires at €60k loaded cost are not needed. No redundancies.",
      },
      {
        name: "Manager time released", driver: "1,200 hiring-manager hours a year at €80", metric: "M2", values: [58, 96, 96],
        basis: "Hiring managers spend 67% less time reviewing CVs: 1,200 hours a year at €80 an hour, 60% realised in year 1.",
      },
      {
        name: "Licences retired", driver: "25 screening add-on seats switched off mid-year 1", metric: "M6", values: [38, 75, 75],
        basis: "25 screening add-on seats at €250 a month, switched off mid-year 1.",
      },
      {
        name: "Rework avoided", driver: "640 fewer wasted interviews a year", metric: "M4", values: [45, 74, 74],
        basis: "Interviews with candidates who lack a must-have fall from 1 in 6 to 1 in 30 of 4,800 a year: 640 fewer at 2 hours and €58 an hour, 60% in year 1.",
      },
    ],
    investment: [140, 70, 70],
    kpis: [
      { icon: Zap, value: "67%", label: "of screening hours automated" },
      { icon: Timer, value: "2 days", label: "to a shortlist, down from 5" },
      { icon: RefreshCcw, value: "−80%", label: "wasted interviews, 1 in 6 to 1 in 30" },
      { icon: UserPlus, value: "3 hires", label: "avoided as hiring grows 24%, no redundancies" },
      { icon: Wallet, value: "€75k", label: "a year of licences retired" },
    ],
    proof: "A B2B events company's AI grader scores 4,000+ applications a year and replaced a $200k-a-year agency.",
  },

  why: {
    title: "Governed by IT, built by HR, live in weeks.",
    buildLead: "For this shortlister",
    build: "built by two recruiters with Replit Agent, signed in through company SSO, scoring only against published job criteria, and deployed privately after a security scan.",
  },

  timeline: {
    title: "Live in 6 weeks, with checked shortlists in 2 days.",
    tasks: [
      { name: "Build", text: "Two recruiters build it with Replit Agent", bar: "First version", start: 1, span: 1 },
      { name: "Pilot", text: "Technician roles in Lyon are screened in it", bar: "Lyon technicians", start: 2, span: 2 },
      { name: "Secure and connect", text: "SSO, roles, audit log, live connectors, IT review", bar: "IT sign-off by 29 Jan", start: 2, span: 3 },
      { name: "Roll out", text: "All roles; 14 recruiters trained in 30 minutes", bar: "All roles", start: 4, span: 2 },
      { name: "Measure", text: "Six measures reported against the baseline", bar: "Scorecard", start: 6, span: 1 },
    ],
    firstFlag: "Working app, Fri 8 Jan",
    milestone: { week: 5, at: 0.8, label: "Every open role shortlisted within 2 days · Fri 5 Feb" },
    decision: "Approve €140k for year 1 and start on 4 January 2027.",
    owner: "Lea Garnier, HR Director",
  },
};

export default businessCase;
