import Frame from "../../components/Frame";
import Visual from "../../components/Visual";
import { businessCase } from "@/data/case";

const { metrics } = businessCase;

export default function Metrics() {
  return (
    <Frame eyebrow="How we will measure it" page={3} title={metrics.title}>
      <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-[1.3vw]">
        {metrics.items.map(({ id, name, value, unit, caption, visual }) => (
          <div key={id} className="flex min-h-0 flex-col rounded-[1vw] border border-line bg-white px-[1.6vw] py-[2.2vh]">
            <div className="flex items-center gap-[0.7vw]">
              <span className="rounded-[0.35vw] bg-accent px-[0.55vw] py-[0.3vh] text-[0.9vw] font-extrabold text-primary">{id}</span>
              <p className="text-[1.25vw] font-bold text-primary">{name}</p>
            </div>
            <div className="mt-[1.6vh] flex items-baseline gap-[0.6vw]">
              <p className="whitespace-nowrap font-display text-[3.3vw] font-black leading-none tracking-tight text-primary">{value}</p>
              {unit ? <p className="text-[1.15vw] font-semibold text-muted">{unit}</p> : null}
            </div>
            <p className="mt-[0.9vh] text-[1vw] leading-snug text-muted">{caption}</p>
            <div className="mt-auto pt-[1.4vh]">
              <Visual spec={visual} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-[1.6vh] text-[0.95vw] text-muted">{metrics.footnote}</p>
    </Frame>
  );
}
