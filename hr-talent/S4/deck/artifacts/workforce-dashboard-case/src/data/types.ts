import type { LucideIcon } from "lucide-react";

// Small infographics used on the problem and metrics slides.
export type Visual =
  | { kind: "people"; count: number; label: string }
  | { kind: "journey"; points: [string, string, string] }
  | { kind: "chips"; items: string[] }
  | { kind: "cells"; count: number; mark?: number[]; labels?: string[] }
  | { kind: "split"; parts: { label: string; share: number }[]; legend?: boolean }
  | { kind: "progress"; share: number; label: string; rest: string }
  | { kind: "ratio"; of: number; icon?: LucideIcon }
  | { kind: "bars"; items: { label: string; value: number; display: string }[] }
  | { kind: "units"; count: number; columns: number; mark?: number };

export type Stat = { icon: LucideIcon; value: string; label: string; text: string; visual: Visual };
export type Phase = { start: number; span: number; name: string; text: string; icon: LucideIcon };
export type Metric = { id: string; name: string; value: string; unit?: string; caption: string; visual: Visual };
export type Impact = { id: string; name: string; from: string; to: string; change: string };
export type Benefit = { name: string; driver: string; metric: string; values: [number, number, number]; basis: string };
export type Kpi = { icon: LucideIcon; value: string; label: string };
export type Task = { name: string; text: string; bar: string; start: number; span: number };

export type BusinessCase = {
  // Slide 1
  stream: string;
  tagline: string;
  audience: string;
  // Slide 2
  problem: {
    title: string;
    heading: string;
    scale: string;
    columns: string[];
    phases: Phase[];
    stats: [Stat, Stat, Stat];
    // Where the problem figures come from (speaker notes only).
    basis: string;
  };
  // Slide 3
  metrics: { title: string; items: Metric[]; footnote: string };
  // Slide 4
  solution: {
    title: string;
    sourcesLabel: string;
    sources: { name: string; icon: LucideIcon }[];
    modules: { name: string; text: string; icon: LucideIcon }[];
    outputs: [string, string];
    impact: Impact[];
    capability: string;
  };
  // Slide 5 ($k)
  financial: { benefits: Benefit[]; investment: [number, number, number]; kpis: Kpi[]; proof: string };
  // Slide 6
  why: { title: string; buildLead: string; build: string };
  // Slide 7
  timeline: {
    title: string;
    tasks: Task[];
    firstFlag: string;
    milestone: { week: number; at: number; label: string };
    decision: string;
    owner: string;
  };
};
