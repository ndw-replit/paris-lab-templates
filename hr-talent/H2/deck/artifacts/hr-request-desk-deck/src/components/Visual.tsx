import { UserRound } from "lucide-react";
import type { Visual as VisualSpec } from "@/data/types";

const light = {
  strong: "bg-primary text-bg",
  soft: "bg-primary/15 text-primary/70",
  mid: "bg-primary/30 text-primary",
  ink: "text-primary",
  quiet: "text-muted",
  track: "bg-primary/10",
};
const dark = {
  strong: "bg-accent text-primary",
  soft: "bg-bg/15 text-bg/80",
  mid: "bg-bg/30 text-bg",
  ink: "text-bg",
  quiet: "text-bg/70",
  track: "bg-bg/15",
};

export default function Visual({ spec, onDark = false }: { spec: VisualSpec; onDark?: boolean }) {
  const t = onDark ? dark : light;
  switch (spec.kind) {
    case "people": {
      const icons = Math.ceil(spec.count);
      const whole = Math.floor(spec.count);
      const part = spec.count - whole;
      // Ten icons fit at full size; more icons shrink to keep the row the same width.
      const size = `${icons > 10 ? (18 / icons).toFixed(2) : "1.8"}vw`;
      return (
        <div className="flex items-end gap-[0.3vw]">
          {Array.from({ length: icons }, (_, i) => (
            <div key={i} className="relative" style={{ height: size, width: size }}>
              <UserRound className={`absolute inset-0 h-full w-full ${onDark ? "text-bg/20" : "text-primary/20"}`} fill="currentColor" strokeWidth={1.5} />
              <UserRound
                className={`absolute inset-0 h-full w-full ${onDark ? "text-accent" : "text-primary"}`}
                fill="currentColor"
                strokeWidth={1.5}
                style={i < whole ? undefined : { clipPath: `inset(0 ${Math.round((1 - part) * 100)}% 0 0)` }}
              />
            </div>
          ))}
          <span className={`ml-[0.6vw] whitespace-nowrap text-[0.95vw] font-bold ${t.ink}`}>{spec.label}</span>
        </div>
      );
    }
    case "journey":
      return (
        <div className="relative h-[5.4vh]">
          <div className={`absolute inset-x-0 top-[0.6vh] flex justify-between text-[0.8vw] font-bold ${t.ink}`}>
            {spec.points.map((point) => (
              <span key={point}>{point}</span>
            ))}
          </div>
          <div className={`absolute left-[0.4vw] right-[0.4vw] top-[3.6vh] h-[0.4vh] rounded-full ${onDark ? "bg-bg" : "bg-primary"}`} />
          <span className={`absolute left-0 top-[3.1vh] h-[0.9vw] w-[0.9vw] rounded-full ${onDark ? "bg-bg" : "bg-primary"}`} />
          <span
            className={`absolute left-[calc(50%-0.45vw)] top-[3.1vh] h-[0.9vw] w-[0.9vw] rounded-full border-2 ${onDark ? "border-bg bg-primary" : "border-primary bg-bg"}`}
          />
          <span className={`absolute right-0 top-[3.1vh] h-[0.9vw] w-[0.9vw] rounded-full bg-accent ring-2 ${onDark ? "ring-bg" : "ring-primary"}`} />
        </div>
      );
    case "chips":
      return (
        <div className="flex flex-wrap gap-[0.4vw]">
          {spec.items.map((item) => (
            <span
              key={item}
              className={`rounded-full px-[0.8vw] py-[0.4vh] text-[0.85vw] font-semibold ${onDark ? "bg-bg/15 text-bg" : "bg-primary/10 text-primary"}`}
            >
              {item}
            </span>
          ))}
        </div>
      );
    case "cells": {
      const mark = spec.mark ?? [spec.count - 1];
      return (
        <div className="flex gap-[0.3vw]">
          {Array.from({ length: spec.count }, (_, i) => (
            <div
              key={i}
              className={`flex h-[3.4vh] min-w-0 flex-1 items-center justify-center rounded-[0.25vw] text-[0.85vw] font-bold tabular-nums ${
                mark.includes(i) ? t.strong : t.soft
              }`}
            >
              {spec.labels ? spec.labels[i] : i + 1}
            </div>
          ))}
        </div>
      );
    }
    case "split": {
      const tones = [t.strong, t.mid, "bg-accent text-primary"];
      // With a legend, labels sit under the bar so small segments stay readable.
      if (spec.legend)
        return (
          <div>
            <div className="flex h-[1.8vh] overflow-hidden rounded-[0.25vw]">
              {spec.parts.map((part, i) => (
                <div key={part.label} className={tones[i % tones.length]} style={{ width: `${part.share}%` }} />
              ))}
            </div>
            <div className="mt-[0.8vh] flex flex-wrap gap-x-[1.2vw] gap-y-[0.4vh]">
              {spec.parts.map((part, i) => (
                <span key={part.label} className={`flex items-center gap-[0.4vw] whitespace-nowrap text-[0.85vw] font-bold ${t.ink}`}>
                  <span className={`h-[0.8vw] w-[0.8vw] rounded-[0.15vw] ${tones[i % tones.length]}`} />
                  {part.label}
                </span>
              ))}
            </div>
          </div>
        );
      return (
        <div className="flex h-[3.4vh] overflow-hidden rounded-[0.25vw] text-[0.85vw] font-bold">
          {spec.parts.map((part, i) => (
            <div
              key={part.label}
              className={`flex min-w-0 items-center overflow-hidden whitespace-nowrap px-[0.6vw] ${tones[i % tones.length]}`}
              style={{ width: `${part.share}%` }}
            >
              {part.label}
            </div>
          ))}
        </div>
      );
    }
    case "progress":
      return (
        <div className={`relative h-[3.4vh] overflow-hidden rounded-[0.25vw] ${t.track}`}>
          <div
            className={`flex h-full items-center whitespace-nowrap px-[0.6vw] text-[0.85vw] font-bold ${t.strong}`}
            style={{ width: `${spec.share}%` }}
          >
            {spec.label}
          </div>
          <span className={`absolute right-[0.6vw] top-1/2 -translate-y-1/2 text-[0.85vw] font-bold ${onDark ? "text-bg/80" : "text-primary/70"}`}>
            {spec.rest}
          </span>
        </div>
      );
    case "ratio": {
      const Icon = spec.icon;
      return (
        <div className="flex gap-[0.4vw]">
          {Array.from({ length: spec.of }, (_, i) => (
            <div
              key={i}
              className={`flex h-[3.4vh] min-w-0 flex-1 items-center justify-center rounded-[0.25vw] ${
                i === 0 ? "bg-accent text-primary" : onDark ? "bg-bg/15" : "bg-primary/15"
              }`}
            >
              {i === 0 && Icon ? <Icon className="h-[1vw] w-[1vw]" strokeWidth={2.4} /> : null}
            </div>
          ))}
        </div>
      );
    }
    case "bars": {
      const peak = Math.max(...spec.items.map((item) => item.value));
      return (
        <div className="flex items-end gap-[0.8vw]">
          {spec.items.map((item) => (
            <div key={item.label} className="flex min-w-0 flex-1 flex-col items-center">
              <span className={`whitespace-nowrap text-[0.8vw] font-bold tabular-nums ${t.ink}`}>{item.display}</span>
              <div className="mt-[0.4vh] flex h-[4.2vh] w-full items-end">
                <div
                  className={`w-full rounded-t-[0.25vw] ${onDark ? "bg-accent" : "bg-primary"}`}
                  style={{ height: `${(item.value / peak) * 100}%` }}
                />
              </div>
              <span className={`mt-[0.4vh] whitespace-nowrap text-[0.8vw] font-semibold ${t.quiet}`}>{item.label}</span>
            </div>
          ))}
        </div>
      );
    }
    case "units":
      return (
        <div className="grid gap-[0.18vw]" style={{ gridTemplateColumns: `repeat(${spec.columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: spec.count }, (_, i) => (
            <div
              key={i}
              className={`aspect-square rounded-[0.08vw] ${
                spec.mark !== undefined && i < spec.mark ? "bg-accent" : onDark ? "bg-bg/40" : "bg-primary/45"
              }`}
            />
          ))}
        </div>
      );
  }
}
