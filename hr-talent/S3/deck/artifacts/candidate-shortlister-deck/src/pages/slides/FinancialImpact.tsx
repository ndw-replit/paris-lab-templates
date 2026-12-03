import { businessCase } from "@/data/case";
import Frame from "../../components/Frame";
import CustomerProof from "../../components/CustomerProof";

const { benefits, investment, kpis, proof } = businessCase.financial;

const swatches = [
  { bar: "bg-primary", label: "text-bg" },
  { bar: "bg-primary/60", label: "text-bg" },
  { bar: "bg-primary/30", label: "text-primary" },
  { bar: "bg-accent", label: "text-bg" },
  { bar: "bg-accent/45", label: "text-primary" },
];
const years = ["Year 1 · 2027", "Year 2 · 2028", "Year 3 · 2029"];

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const totals = [0, 1, 2].map((i) => sum(benefits.map((b) => b.values[i])));
const net = totals.map((total, i) => total - investment[i]);
const peak = Math.max(...totals);
// Months to recover the year-1 investment from year-1 benefit, plus one month to build and launch.
const payback = Math.ceil(investment[0] / (totals[0] / 12)) + 1;
const k = (value: number) => value.toLocaleString("en-GB");
const money = (value: number) => (value >= 1000 ? `$${(value / 1000).toFixed(1)}M` : `$${value}k`);

const grid = "grid grid-cols-[1fr_3.4vw_5.6vw_5.6vw_5.6vw_6.4vw] items-center gap-x-[0.6vw]";

export default function FinancialImpact() {
  return (
    <Frame eyebrow="Financial impact · Division projection in this model" page={5} title={`${money(sum(totals))} of value in three years, for ${money(sum(investment))} invested.`}>
      <div className="flex min-h-0 flex-1 gap-[2.4vw]">
        <div className="flex w-[30vw] flex-col">
          <div className="flex items-center justify-between">
            <p className="text-[1vw] font-bold uppercase tracking-[0.14em] text-muted">Benefit by year</p>
            <p className="rounded-full bg-accent px-[0.9vw] py-[0.4vh] text-[0.95vw] font-extrabold text-primary">Payback within {payback} months</p>
          </div>
          <div className="mt-[1.2vh] flex min-h-0 flex-1 items-end gap-[1.8vw] border-b-2 border-primary/30 px-[0.8vw]">
            {years.map((year, i) => (
              <div key={year} className="flex h-full flex-1 flex-col items-center justify-end">
                <p className="text-[1.5vw] font-black tabular-nums text-primary">{money(totals[i])}</p>
                <div className="mt-[0.6vh] flex w-full flex-col-reverse overflow-hidden rounded-t-[0.4vw]" style={{ height: `${(totals[i] / peak) * 84}%` }}>
                  {benefits.map((b, j) => (
                    <div
                      key={b.name}
                      className={`flex items-center justify-center ${swatches[j % swatches.length].bar}`}
                      style={{ height: `${(b.values[i] / totals[i]) * 100}%` }}
                    >
                      {b.values[i] >= peak * 0.1 ? (
                        <span className={`text-[0.95vw] font-bold tabular-nums ${swatches[j % swatches.length].label}`}>{k(b.values[i])}</span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-[0.8vh] flex gap-[1.8vw] px-[0.8vw]">
            {years.map((year) => (
              <p key={year} className="flex-1 text-center text-[0.95vw] font-semibold text-muted">
                {year}
              </p>
            ))}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className={`${grid} border-b border-line pb-[0.8vh] text-[0.9vw] font-bold uppercase tracking-[0.1em] text-muted`}>
            <span>Projected benefit, $k</span>
            <span>Tracks</span>
            <span className="text-right">Year 1</span>
            <span className="text-right">Year 2</span>
            <span className="text-right">Year 3</span>
            <span className="text-right">3 years</span>
          </div>
          {benefits.map((b, j) => (
            <div key={b.name} className={`${grid} border-b border-line py-[0.6vh]`}>
              <div className="flex min-w-0 items-center gap-[0.8vw]">
                <span className={`h-[2.4vw] w-[0.55vw] shrink-0 rounded-full ${swatches[j % swatches.length].bar}`} />
                <div className="min-w-0">
                  <p className="text-[1.08vw] font-bold leading-tight text-primary">{b.name}</p>
                  <p className="mt-[0.2vh] truncate text-[0.82vw] text-muted">{b.driver}</p>
                </div>
              </div>
              <span className="w-fit rounded-[0.35vw] bg-accent/60 px-[0.5vw] py-[0.2vh] text-[0.85vw] font-extrabold text-primary">{b.metric}</span>
              {b.values.map((value, i) => (
                <span key={i} className="text-right text-[1.2vw] font-semibold tabular-nums text-text">
                  {k(value)}
                </span>
              ))}
              <span className="text-right text-[1.2vw] font-extrabold tabular-nums text-primary">{k(sum(b.values))}</span>
            </div>
          ))}
          <div className={`${grid} py-[0.7vh] text-[1.1vw]`}>
            <span className="font-bold text-text">Total benefit</span>
            <span />
            {totals.map((value, i) => (
              <span key={i} className="text-right font-bold tabular-nums text-text">
                {k(value)}
              </span>
            ))}
            <span className="text-right font-extrabold tabular-nums text-primary">{k(sum(totals))}</span>
          </div>
          <div className={`${grid} border-b border-line pb-[0.7vh] text-[1.1vw] text-muted`}>
            <span>Investment: platform, build, integration, training</span>
            <span />
            {investment.map((value, i) => (
              <span key={i} className="text-right tabular-nums">
                −{k(value)}
              </span>
            ))}
            <span className="text-right font-semibold tabular-nums">−{k(sum(investment))}</span>
          </div>
          <div className={`${grid} mt-[1vh] rounded-[0.6vw] bg-primary px-[0.9vw] py-[1.1vh] text-[1.25vw]`}>
            <span className="font-extrabold text-bg">Net benefit</span>
            <span />
            {net.map((value, i) => (
              <span key={i} className="text-right font-bold tabular-nums text-bg">
                {k(value)}
              </span>
            ))}
            <span className="text-right font-black tabular-nums text-accent">{k(sum(net))}</span>
          </div>
        </div>
      </div>

      <div className="mt-[2.2vh] grid grid-cols-5 gap-[0.9vw]">
        {kpis.map(({ icon: Icon, value, label }) => (
          <div key={value} className="flex items-center gap-[0.9vw] rounded-[0.8vw] border border-line bg-white px-[1vw] py-[1.1vh]">
            <div className="flex h-[2.8vw] w-[2.8vw] shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Icon className="h-[1.4vw] w-[1.4vw]" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <p className="whitespace-nowrap font-display text-[1.75vw] font-black leading-none text-primary">{value}</p>
              <p className="mt-[0.5vh] text-[0.85vw] leading-snug text-muted">{label}</p>
            </div>
          </div>
        ))}
      </div>
      <CustomerProof compact className="mt-[1.8vh]" text={proof} />
    </Frame>
  );
}
