import Frame from "../../components/Frame";
import Visual from "../../components/Visual";
import { businessCase } from "@/data/case";

const { problem } = businessCase;

// Phase colours deepen towards the end of the process.
const ladders: Record<number, string[]> = {
  2: ["bg-primary/25 text-primary", "bg-primary text-bg"],
  3: ["bg-primary/20 text-primary", "bg-primary/60 text-bg", "bg-primary text-bg"],
  4: ["bg-primary/20 text-primary", "bg-primary/50 text-bg", "bg-primary/75 text-bg", "bg-primary text-bg"],
  5: ["bg-primary/15 text-primary", "bg-primary/35 text-primary", "bg-primary/55 text-bg", "bg-primary/75 text-bg", "bg-primary text-bg"],
};

export default function Problem() {
  const tones = ladders[problem.phases.length] ?? ladders[4];
  const columns = { gridTemplateColumns: `repeat(${problem.columns.length}, minmax(0, 1fr))` };
  return (
    <Frame eyebrow="The problem" page={2} title={problem.title}>
      <div className="flex items-end justify-between">
        <p className="text-[1.15vw] font-bold text-primary">{problem.heading}</p>
        <p className="text-[0.95vw] font-semibold uppercase tracking-[0.14em] text-muted">{problem.scale}</p>
      </div>
      <div className="mt-[1.4vh] grid gap-x-[0.5vw]" style={columns}>
        {problem.columns.map((label, i) => (
          <div key={i} className="border-b-2 border-line pb-[0.8vh] text-center text-[1vw] font-bold tabular-nums text-muted">
            {label}
          </div>
        ))}
        {problem.phases.map(({ start, span, name, icon: Icon }, i) => (
          <div
            key={name}
            style={{ gridColumn: `${start} / span ${span}`, gridRow: 2 }}
            className={`mt-[1.4vh] flex h-[7vh] items-center gap-[0.7vw] overflow-hidden rounded-[0.6vw] px-[1vw] ${tones[i % tones.length]}`}
          >
            {span > 1 ? <Icon className="h-[1.7vw] w-[1.7vw] shrink-0" strokeWidth={2} /> : null}
            <span className="whitespace-nowrap text-[1.3vw] font-bold leading-none">{name}</span>
          </div>
        ))}
        {problem.phases.map(({ start, span, name, text }) => (
          <p key={name} style={{ gridColumn: `${start} / span ${span}`, gridRow: 3 }} className="mt-[1.2vh] pr-[0.6vw] text-[1.05vw] leading-snug text-text">
            {text}
          </p>
        ))}
      </div>

      <div className="mt-auto grid grid-cols-3 gap-[1.6vw]">
        {problem.stats.map(({ icon: Icon, value, label, text, visual }, i) => {
          const dark = i === 2;
          return (
            <div
              key={label}
              className={`flex flex-col rounded-[1vw] px-[1.8vw] py-[2.4vh] ${dark ? "bg-primary text-bg" : "border border-line bg-white text-text"}`}
            >
              <div className={`flex h-[3vw] w-[3vw] items-center justify-center rounded-full ${dark ? "bg-accent text-primary" : "bg-primary/10 text-primary"}`}>
                <Icon className="h-[1.5vw] w-[1.5vw]" strokeWidth={2} />
              </div>
              <p className={`mt-[1.8vh] whitespace-nowrap font-display text-[4.2vw] font-black leading-none tracking-tight ${dark ? "text-accent" : "text-primary"}`}>
                {value}
              </p>
              <p className={`mt-[1.1vh] text-[1.45vw] font-bold ${dark ? "text-bg" : "text-primary"}`}>{label}</p>
              <p className={`mt-[0.6vh] text-[1.02vw] leading-snug ${dark ? "text-bg/75" : "text-muted"}`}>{text}</p>
              <div className={`mt-[2vh] border-t pt-[1.6vh] ${dark ? "border-bg/20" : "border-line"}`}>
                <Visual spec={visual} onDark={dark} />
              </div>
            </div>
          );
        })}
      </div>
    </Frame>
  );
}
