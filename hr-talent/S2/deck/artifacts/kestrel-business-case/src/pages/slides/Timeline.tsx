import { Flag } from "lucide-react";
import { brand } from "@/brand";
import { businessCase } from "@/data/case";
import Frame from "../../components/Frame";

const { timeline } = businessCase;

const weeks = [
  { label: "Week 1", date: "4 Jan" },
  { label: "Week 2", date: "11 Jan" },
  { label: "Week 3", date: "18 Jan" },
  { label: "Week 4", date: "25 Jan" },
  { label: "Week 5", date: "1 Feb" },
  { label: "Week 6", date: "8 Feb" },
];

const tones = ["bg-accent text-bg", "bg-primary/20 text-primary", "bg-primary/70 text-bg", "bg-primary text-bg", "bg-accent text-bg"];
const tasks = timeline.tasks.map((task, i) => ({ ...task, tone: tones[i % tones.length] }));
const first = timeline.tasks[0];
const { milestone } = timeline;

export default function Timeline() {
  return (
    <Frame eyebrow="Timeline" page={7} title={timeline.title}>
      <div className="flex items-center gap-[2.4vw]">
        <div className="grid flex-1 grid-cols-[11vw_1fr] items-center gap-x-[1vw] gap-y-[1.2vh]">
          <p className="text-[1.1vw] font-bold text-primary">Proposed delivery</p>
          <div>
            <div className="flex h-[4.4vh] items-center rounded-[0.4vw] bg-accent px-[0.9vw] text-[1.1vw] font-extrabold text-bg" style={{ width: `${(6 / 13) * 100}%` }}>
              6 weeks
            </div>
          </div>
          <p className="text-[1.1vw] font-bold text-muted">Crew mobilization</p>
          <div className="flex h-[4.4vh] items-center rounded-[0.4vw] bg-primary/15 px-[0.9vw] text-[1.1vw] font-bold text-primary/80">1 Apr 2027 · in this model</div>
        </div>
        <div className="w-[29vw] shrink-0 border-l-2 border-accent pl-[1.4vw]">
          <p className="text-[0.95vw] font-bold uppercase tracking-[0.12em] text-muted">Pilot scope · in this model</p>
          <p className="mt-[0.6vh] text-[1.1vw] leading-snug text-text">
            <span className="font-bold text-primary">12 people, 45 gaps</span> in the Saudi Arabia land drilling crew
          </p>
          <p className="mt-[0.4vh] text-[1.1vw] leading-snug text-text">
            <span className="font-bold text-primary">$48,600 course spend</span> plus supervised jobs planned by role
          </p>
        </div>
      </div>

      <div
        className="mt-[3vh] grid min-h-0 flex-1 grid-cols-[29vw_repeat(6,minmax(0,1fr))]"
        style={{ gridTemplateRows: `auto repeat(${tasks.length}, minmax(0, 1fr))` }}
      >
        <span />
        {weeks.map(({ label, date }) => (
          <div key={label} className="border-b-2 border-primary/25 pb-[0.8vh] text-center">
            <p className="text-[1vw] font-bold text-primary">{label}</p>
            <p className="text-[0.85vw] font-medium text-muted">{date}</p>
          </div>
        ))}
        {tasks.map(({ name, text }, i) => (
          <div key={name} style={{ gridColumn: 1, gridRow: i + 2 }} className="flex flex-col justify-center border-b border-line pr-[1.2vw]">
            <p className="text-[1.2vw] font-bold leading-tight text-primary">{name}</p>
            <p className="mt-[0.3vh] truncate text-[0.95vw] text-muted">{text}</p>
          </div>
        ))}
        {tasks.map(({ name }, i) =>
          weeks.map(({ label }, w) => (
            <div
              key={`${name}-${label}`}
              style={{ gridColumn: w + 2, gridRow: i + 2 }}
              className={`border-b border-line ${w % 2 === 0 ? "bg-primary/[0.035]" : ""}`}
            />
          )),
        )}
        {tasks.map(({ name, bar, start, span, tone }, i) => (
          <div
            key={`${name}-bar`}
            style={{ gridColumn: `${start + 1} / span ${span}`, gridRow: i + 2 }}
            className={`mx-[0.4vw] flex h-[4.6vh] items-center self-center overflow-hidden whitespace-nowrap rounded-full px-[1vw] text-[0.95vw] font-bold ${tone}`}
          >
            {bar}
          </div>
        ))}
        <div style={{ gridColumn: first.start + first.span + 1, gridRow: 2 }} className="flex items-center pl-[0.2vw]">
          <span className="flex items-center gap-[0.4vw] whitespace-nowrap text-[0.9vw] font-bold text-primary">
            <Flag className="h-[1vw] w-[1vw] text-accent" fill="currentColor" strokeWidth={2} />
            {timeline.firstFlag}
          </span>
        </div>
        <div style={{ gridColumn: milestone.week + 1, gridRow: `2 / span ${tasks.length}` }} className="pointer-events-none relative">
          <div className="absolute inset-y-0 border-l-2 border-dashed border-accent" style={{ left: `${milestone.at * 100}%` }} />
          <div
            className="absolute bottom-[1.6vh] mr-[0.4vw] flex items-center gap-[0.4vw] whitespace-nowrap rounded-full bg-text px-[0.9vw] py-[0.5vh] text-[0.9vw] font-bold text-bg"
            style={{ right: `${(1 - milestone.at) * 100}%` }}
          >
            <Flag className="h-[1vw] w-[1vw] text-accent" fill="currentColor" strokeWidth={2} />
            {milestone.label}
          </div>
        </div>
      </div>

      <div className="mt-[2.6vh] flex items-center gap-[1.6vw] rounded-[0.9vw] bg-primary px-[1.8vw] py-[2vh]">
        <p className="shrink-0 text-[1vw] font-bold uppercase tracking-[0.14em] text-bg">Decision today</p>
        <p className="text-[1.3vw] font-semibold leading-snug text-bg">{timeline.decision}</p>
        <p className="ml-auto shrink-0 text-right text-[1vw] text-bg/75">
          Owner
          <br />
          <span className="font-bold text-bg">
            {timeline.owner} · {brand.companyName}
          </span>
        </p>
      </div>
    </Frame>
  );
}
