import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import { brand } from "@/brand";
import { businessCase } from "@/data/case";
import Frame from "../../components/Frame";

const { solution } = businessCase;
const columns = "grid grid-cols-[3.4vw_1fr_6.6vw_2.4vw_8.4vw_10vw] items-center";

export default function Solution() {
  return (
    <Frame eyebrow="The solution" page={4} title={solution.title}>
      <div className="flex min-h-0 flex-1 gap-[2.2vw]">
        <div className="flex w-[40vw] flex-col">
          <p className="text-[1vw] font-bold uppercase tracking-[0.14em] text-muted">{solution.sourcesLabel}</p>
          <div className="mt-[1.2vh] grid grid-cols-4 gap-[0.6vw]">
            {solution.sources.map(({ name, icon: Icon }) => (
              <div key={name} className="flex min-w-0 items-center gap-[0.5vw] rounded-[0.5vw] border border-line bg-white px-[0.7vw] py-[1.1vh]">
                <Icon className="h-[1.2vw] w-[1.2vw] shrink-0 text-primary" strokeWidth={2} />
                <span className="text-[0.95vw] font-semibold leading-tight text-text">{name}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-center py-[0.8vh]">
            <ArrowDown className="h-[1.8vw] w-[1.8vw] text-accent" strokeWidth={2.6} />
          </div>
          <div className="flex flex-1 flex-col rounded-[1vw] bg-primary px-[1.5vw] py-[2vh]">
            <p className="text-[1.35vw] font-extrabold text-bg">{brand.productName}</p>
            <div className="mt-[1.6vh] grid flex-1 grid-cols-2 gap-[0.8vw]">
              {solution.modules.map(({ name, text, icon: Icon }) => (
                <div key={name} className="flex flex-col rounded-[0.6vw] bg-bg/10 px-[1vw] py-[1.5vh]">
                  <Icon className="h-[1.6vw] w-[1.6vw] text-accent" strokeWidth={2} />
                  <p className="mt-[1vh] text-[1.15vw] font-bold leading-tight text-bg">{name}</p>
                  <p className="mt-[0.6vh] text-[0.95vw] leading-snug text-bg/75">{text}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-center py-[0.8vh]">
            <ArrowDown className="h-[1.8vw] w-[1.8vw] text-accent" strokeWidth={2.6} />
          </div>
          <div className="grid grid-cols-2 gap-[0.6vw]">
            {solution.outputs.map((output) => (
              <div key={output} className="rounded-[0.5vw] border-2 border-primary px-[1vw] py-[1.1vh] text-[1vw] font-bold text-primary">
                {output}
              </div>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-[1vw] font-bold uppercase tracking-[0.14em] text-muted">In this model: projected impact</p>
          <div className={`${columns} mt-[1.2vh] border-b border-line pb-[0.9vh] text-[0.9vw] font-bold uppercase tracking-[0.1em] text-muted`}>
            <span />
            <span />
            <span className="text-right">Today</span>
            <span />
            <span>Target</span>
            <span className="text-right">Change</span>
          </div>
          <div className="flex flex-1 flex-col justify-between">
            {solution.impact.map(({ id, name, from, to, change }) => (
              <div key={id} className={`${columns} border-b border-line py-[1.2vh]`}>
                <span className="w-fit rounded-[0.35vw] bg-accent px-[0.55vw] py-[0.3vh] text-[0.9vw] font-extrabold text-primary">{id}</span>
                <span className="text-[1.2vw] font-semibold leading-tight text-text">{name}</span>
                <span className="whitespace-nowrap text-right text-[1.45vw] font-semibold tabular-nums text-muted">{from}</span>
                <ArrowRight className="mx-auto h-[1.3vw] w-[1.3vw] text-accent" strokeWidth={2.6} />
                <span className="whitespace-nowrap text-[1.75vw] font-black tabular-nums text-primary">{to}</span>
                <span className="justify-self-end whitespace-nowrap rounded-full bg-primary/10 px-[0.9vw] py-[0.5vh] text-[0.95vw] font-bold text-primary">
                  {change}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-[2vh] flex items-center gap-[1vw] rounded-[0.8vw] bg-accent/30 px-[1.4vw] py-[1.6vh]">
            <Sparkles className="h-[2vw] w-[2vw] shrink-0 text-primary" strokeWidth={2} />
            <p className="text-[1.1vw] leading-snug text-text">
              <span className="font-extrabold text-primary">New capability: </span>
              {solution.capability}
            </p>
          </div>
        </div>
      </div>
    </Frame>
  );
}
