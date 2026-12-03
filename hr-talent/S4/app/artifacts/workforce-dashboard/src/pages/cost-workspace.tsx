import { useEffect, useState } from "react";
import { Link, useSearch } from "wouter";
import { ArrowRight, Check, Download, Loader2, Save, ShieldAlert, Sparkles, TriangleAlert } from "lucide-react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { GatedButton, PageHeader, Panel, StatusBadge } from "@/components/common/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { brand } from "@/config/brand";
import { optionRates, staffingNeeds } from "@/data/seed";
import type { Decision, LimitCode, NeedId, PlanResult, SeatMix } from "@/data/types";
import { useT } from "@/i18n/i18n";
import { countLabel, tpl, type Dict, type Lang } from "@/i18n/translations";
import { can, canDecision, isSodBlocked } from "@/lib/permissions";
import { fmtDateTime, fmtPct } from "@/lib/format";
import { actions, getPerson, getState, useAppState, useCurrentPerson } from "@/store/store";
import { cn } from "@/lib/utils";
import { defaultInputs, OPTION_CODES, optimise, portfolio } from "../../../../lib/api-zod/src/business-rules";

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-3))", "hsl(var(--chart-2))", "hsl(var(--chart-5))"];
const tableClass = "w-full min-w-[760px] text-[12px] [&_th]:text-left [&_th]:font-medium [&_th]:text-muted-foreground [&_th]:bg-muted/50 [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-3 [&_tr]:border-b [&_tr]:border-border/60";
const moneyFor = (lang: Lang) => (n: number) => new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
function limitCount(result: PlanResult, key: LimitCode) {
  return key === "local_min" ? result.limits.localMin : key === "senior_cover" ? result.limits.localMax : key === "contractor_cap" ? result.limits.contractorMax : result.limits.trainMax;
}
const limitLabel = (result: PlanResult, key: LimitCode, t: Dict) => tpl(t.limits[key], { seats: countLabel(limitCount(result, key), key === "local_min" || key === "senior_cover" ? "localSeat" : "seat", t) });
const mixLabel = (mix: SeatMix | null, t: Dict) => mix ? OPTION_CODES.filter(o => mix[o]).map(o => countLabel(mix[o], o, t)).join(" + ") : "—";
function seedMemo(d: Decision, t: Dict, lang: Lang) {
  const r = d.result;
  const money = moneyFor(lang);
  const values: Record<string, string | number> = {
    mix: mixLabel(r.mix, t), total: money(r.totalCost ?? 0), seatMonth: money(r.costPerSeatMonth ?? 0),
    allContractor: money(r.allContractor), allRedeploy: money(r.allRedeploy), saving: money(r.saving ?? 0), savingPct: fmtPct(r.savingPct ?? 0, lang, false),
    binding: r.binding.map(k => limitLabel(r, k, t)).join("; "), bridgeTotal: countLabel(r.bridgeSeatMonths ?? 0, "seatMonth", t),
    localMin: r.limits.localMin, localMax: r.limits.localMax, contractorMax: r.limits.contractorMax, trainMax: r.limits.trainMax,
  };
  r.options.forEach(o => { values[`${o.option}Cost`] = money(o.costPerSeat); values[`${o.option}Bridge`] = countLabel(o.bridgeMonths, "bridgedMonth", t); });
  return tpl(t.decisions.seedMemo, values);
}
function Stat({ label, value, detail, positive }: { label: string; value: string; detail?: string; positive?: boolean }) {
  return <div className="min-w-0 border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className={cn("mt-2 text-[25px] font-semibold leading-none tracking-tight tabular", positive && "text-success")}>{value}</p>{detail && <p className="mt-2 text-[11px] text-muted-foreground">{detail}</p>}</div>;
}
function MixBar({ result, t }: { result: PlanResult; t: Dict }) {
  const total = result.mix ? OPTION_CODES.reduce((n, o) => n + result.mix![o], 0) : 1;
  return <div>
    <div className="flex h-10 w-full overflow-hidden" role="img" aria-label={mixLabel(result.mix, t)}>{OPTION_CODES.map((o, i) => result.mix?.[o] ? <div key={o} style={{ width: `${result.mix[o] / total * 100}%`, background: COLORS[i] }} className={cn("grid place-items-center border-r border-white/50 text-sm font-semibold", i === 3 ? "text-foreground" : "text-white")}>{result.mix[o]}</div> : null)}</div>
    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">{OPTION_CODES.map((o, i) => <span key={o} className="inline-flex items-center gap-1.5 text-xs"><span style={{ background: COLORS[i] }} className="size-2.5" /><strong className="font-medium tabular">{countLabel(result.mix?.[o] ?? 0, o, t)}</strong></span>)}</div>
  </div>;
}
function ResultSummary({ result, compact = false }: { result: PlanResult; compact?: boolean }) {
  const { t, lang } = useT();
  const money = moneyFor(lang);
  if (!result.feasible) return <div role="alert" className="border border-destructive/30 bg-destructive/5 p-5"><h2 className="flex gap-2 text-base font-semibold text-destructive"><TriangleAlert className="size-5" />{t.planner.noMix}</h2><p className="mt-2 text-sm">{tpl(t.planner.conflict, { requirement: countLabel(result.limits.localMin, "localRequirement", t), maximum: countLabel(result.limits.localMax, "localSeat", t) })}</p><div className="mt-3 flex flex-wrap gap-2">{result.conflicts.map(k => <span className="border border-destructive/20 px-2 py-1 text-xs" key={k}>{limitLabel(result, k, t)}</span>)}</div></div>;
  return <div className="space-y-4">
    <div className={cn("grid gap-3", compact ? "sm:grid-cols-2" : "md:grid-cols-3")}><Stat label={t.planner.total} value={money(result.totalCost!)} /><Stat label={t.planner.seatMonth} value={money(result.costPerSeatMonth!)} /><Stat label={t.planner.saving} value={money(result.saving!)} detail={fmtPct(result.savingPct!, lang, false)} positive /></div>
    <MixBar result={result} t={t} />
    <div className="border-t pt-3"><p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t.planner.binding}</p><div className="flex flex-wrap gap-2">{result.binding.map(k => <span key={k} className="border border-primary/20 bg-primary-soft px-2.5 py-1.5 text-xs font-medium text-primary">{limitLabel(result, k, t)}</span>)}</div></div>
  </div>;
}

export function CostPlanner() {
  const { t, lang } = useT();
  const { data } = useAppState();
  const person = useCurrentPerson();
  const query = useSearch();
  const queryNeed = new URLSearchParams(query).get("need");
  const [id, setId] = useState<NeedId>(staffingNeeds.some(n => n.id === queryNeed) ? queryNeed as NeedId : "saudi");
  useEffect(() => { if (staffingNeeds.some(n => n.id === queryNeed)) setId(queryNeed as NeedId); }, [queryNeed]);
  const need = staffingNeeds.find(n => n.id === id)!;
  const inputs = data.planner[id];
  const result = optimise(need, optionRates, inputs);
  const decision = data.decisions.find(d => d.needId === id)!;
  const money = moneyFor(lang);
  const gate = can(person, "adjust_sliders", { scope: id });
  const [message, setMessage] = useState("");
  useEffect(() => { setMessage(""); }, [id]);
  const summary = [
    [t.planner.seats, countLabel(need.seats, "seat", t)], [t.planner.duration, countLabel(inputs.durationMonths, "month", t)], [t.planner.starts, countLabel(inputs.startsInMonths, "month", t)],
    [t.planner.senior, fmtPct(need.level3Share, lang, false)], [t.planner.country, fmtPct(inputs.inCountryMin, lang, false)],
    [t.planner.contractors, fmtPct(need.contractorCap, lang, false)], [t.planner.training, fmtPct(need.trainingCap, lang, false)],
  ];
  const comparison = [{ name: t.planner.allContractor, cost: result.allContractor }, { name: t.planner.allRedeploy, cost: result.allRedeploy }, ...(result.feasible ? [{ name: t.planner.recommended, cost: result.totalCost! }] : [])];
  const combined = portfolio(staffingNeeds, optionRates);
  return <div className="space-y-4">
    <PageHeader title={t.planner.title} subtitle={t.planner.intro} actions={<Select value={id} onValueChange={v => setId(v as NeedId)}><SelectTrigger className="w-full bg-card sm:w-[410px]" aria-label={t.planner.choose} data-testid="select-need"><SelectValue /></SelectTrigger><SelectContent>{staffingNeeds.map(n => <SelectItem key={n.id} value={n.id}>{t.needs[n.id]}</SelectItem>)}</SelectContent></Select>} />
    <section className="border bg-primary-soft/40 p-4">
      <h2 className="text-lg font-semibold">{t.needs[id]}</h2>
      <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 md:grid-cols-4 xl:grid-cols-7">{summary.map(([label, value]) => <div key={label}><p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-1 text-sm font-semibold tabular">{value}</p></div>)}</div>
      <div className="mt-4 flex flex-wrap gap-2 border-t pt-3">{(["local_min", "senior_cover", "contractor_cap", "training_cap"] as const).map(key => <span key={key} className="border border-primary/15 bg-card px-2 py-1 text-[11px] text-primary">{limitLabel(result, key, t)}</span>)}</div>
    </section>
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{result.options.map(o => <Panel key={o.option} title={t.options[o.option]} className="border-t-[3px]" subtitle={t.rates[o.option]}><div className="p-4"><dl className="space-y-2 text-xs">{[[t.planner.monthlyPay, money(o.monthlyPay)], [t.planner.allowances, money(o.monthlyAllowances)], [t.planner.oneOff, money(o.oneOff)], [t.planner.lead, countLabel(o.leadTimeMonths, "month", t)], [t.planner.bridge, countLabel(o.bridgeMonths, "month", t)]].map(([label, value]) => <div key={label} className="flex justify-between gap-3"><dt className="max-w-[155px] text-muted-foreground">{label}</dt><dd className="whitespace-nowrap text-right font-medium tabular">{value}</dd></div>)}</dl><div className="mt-4 border-t pt-3"><p className="text-[10px] text-muted-foreground">{t.planner.perSeat}</p><p className="mt-1 text-xl font-semibold tabular">{money(o.costPerSeat)}</p></div></div></Panel>)}</div>
    <div className="grid gap-4 xl:grid-cols-[1fr_310px]">
      <Panel title={t.planner.recommended} subtitle={t.planner.seniorExplain}><div className="p-4"><ResultSummary result={result} /></div></Panel>
      <Panel title={t.planner.assumptions}><div className="space-y-6 p-4">
        {([
          ["durationMonths", t.planner.duration, 6, 24, 1, inputs.durationMonths, countLabel(inputs.durationMonths, "month", t)],
          ["startsInMonths", t.planner.starts, 0, 6, 1, inputs.startsInMonths, countLabel(inputs.startsInMonths, "month", t)],
          ["inCountryMin", t.planner.country, 0, 80, 5, Math.round(inputs.inCountryMin * 100), fmtPct(inputs.inCountryMin, lang, false)],
        ] as const).map(([key, label, min, max, step, value, formatted]) => <div key={key}><div className="mb-3 flex justify-between gap-2 text-xs"><label id={`label-${key}`} className="font-medium">{label}</label><output className="font-semibold text-primary tabular">{formatted}</output></div><Slider aria-labelledby={`label-${key}`} data-testid={`slider-${key}`} min={min} max={max} step={step} value={[value]} disabled={!gate.allowed} onValueChange={([v]) => { actions.setInputs(id, { ...inputs, [key]: key === "inCountryMin" ? v / 100 : v }); setMessage(""); }} /></div>)}
        {!gate.allowed && <p className="text-[11px] text-muted-foreground">{t.reasons[gate.reasonKey!]}</p>}
        <GatedButton gate={gate} size="sm" variant="outline" onClick={() => actions.setInputs(id, defaultInputs(need))} className="w-full">{t.planner.reset}</GatedButton>
        <GatedButton gate={!result.feasible ? { allowed: false, reasonKey: "infeasible" } : canDecision(person, "edit", decision)} size="sm" onClick={() => { const r = actions.saveDecision(id, inputs); setMessage(r.ok ? t.toasts.saved : t.reasons[r.reasonKey!]); }} className="w-full"><Save />{t.planner.saveDecision}</GatedButton>
        {message && <p role="status" className="text-xs font-medium text-primary">{message}</p>}
        <p className="text-[11px] leading-relaxed text-muted-foreground">{t.planner.savedHint}</p><Link href={`/decisions?decision=${decision.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-primary">{t.decisions.open}<ArrowRight className="size-3" /></Link>
      </div></Panel>
    </div>
    <Panel title={t.planner.comparison} subtitle={t.planner.reference}>
      <div className="h-[240px] p-4" role="img" aria-label={t.planner.comparison}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={comparison} layout="vertical" margin={{ left: 5, right: 115, top: 10, bottom: 5 }}>
            <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
            <XAxis type="number" tickFormatter={n => new Intl.NumberFormat(lang, { notation: "compact", style: "currency", currency: "USD", maximumFractionDigits: 1 }).format(n)} tick={{ fontSize: 10 }} />
            <YAxis type="category" dataKey="name" width={155} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => money(v)} />
            <Bar dataKey="cost" name={t.planner.total} fill="hsl(var(--primary))" maxBarSize={35} radius={0}>
              <LabelList dataKey="cost" position="right" formatter={(value: number) => money(value)} fill="hsl(var(--foreground))" fontSize={11} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
    <Panel title={t.planner.portfolio}><div className="grid gap-4 p-4 md:grid-cols-3"><Stat label={t.planner.portfolioRecommended} value={money(combined.recommended)} /><Stat label={t.planner.portfolioContractor} value={money(combined.allContractor)} /><Stat label={t.planner.portfolioSaving} value={money(combined.saving)} detail={fmtPct(combined.savingPct, lang, false)} positive /></div></Panel>
    <div className="space-y-1 border-l-2 border-primary bg-primary-soft/50 p-3 text-[11px] leading-relaxed text-muted-foreground"><p>{t.planner.wholeSeats}</p><p>{t.planner.calculation}</p><p>{t.planner.context}</p></div>
  </div>;
}

export function Rates() {
  const { t, lang } = useT();
  const money = moneyFor(lang);
  return <div className="space-y-4"><PageHeader title={t.rates.title} subtitle={t.rates.subtitle} actions={<span className="border bg-muted px-2 py-1 text-xs text-muted-foreground">{t.common.readOnly}</span>} />
    {staffingNeeds.map(need => <Panel key={need.id} title={t.needs[need.id]}><div className="overflow-auto"><table className={tableClass}><thead><tr><th>{t.planner.choose}</th><th>{t.planner.monthlyPay}</th><th>{t.planner.allowances}</th><th>{t.planner.oneOff}</th><th>{t.planner.lead}</th><th>{t.rates.coverage}</th></tr></thead><tbody>{optionRates.filter(r => r.needId === need.id).map(r => <tr key={r.option} className="hover:bg-muted/30"><td className="font-semibold">{t.options[r.option]}</td><td className="tabular">{money(r.monthlyPay)}</td><td className="tabular">{money(r.monthlyAllowances)}</td><td className="tabular">{money(r.oneOff)}</td><td>{countLabel(r.leadTimeMonths, "month", t)}</td><td className="max-w-[330px] text-muted-foreground">{t.rates[r.option]}</td></tr>)}</tbody></table></div></Panel>)}
  </div>;
}

export function Decisions() {
  const { t, lang } = useT();
  const { data } = useAppState();
  const query = useSearch();
  const [id, setId] = useState<string | null>(() => new URLSearchParams(query).get("decision"));
  const [status, setStatus] = useState("all");
  useEffect(() => { const next = new URLSearchParams(query).get("decision"); if (next) setId(next); }, [query]);
  const money = moneyFor(lang);
  const rows = data.decisions.filter(d => status === "all" || d.status === status);
  const selected = data.decisions.find(d => d.id === id);
  return <div className="space-y-4"><PageHeader title={t.decisions.title} subtitle={t.decisions.subtitle} actions={<Select value={status} onValueChange={setStatus}><SelectTrigger className="w-[180px]" aria-label={t.decisions.status}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t.common.all}</SelectItem>{(["draft", "submitted", "approved", "rejected"] as const).map(s => <SelectItem key={s} value={s}>{t.status[s]}</SelectItem>)}</SelectContent></Select>} />
    <div className="grid gap-4">{rows.map(d => <Panel key={d.id} title={t.needs[d.needId]} actions={<StatusBadge status={d.status} />}><div className="grid items-center gap-4 p-4 lg:grid-cols-[1.5fr_1fr_1fr_auto]"><div><p className="text-sm font-medium">{mixLabel(d.result.mix, t)}</p><p className="mt-1 text-xs text-muted-foreground">{countLabel(d.inputs.durationMonths, "month", t)} · {t.planner.starts.toLowerCase()} {countLabel(d.inputs.startsInMonths, "month", t)} · {t.planner.country}: {fmtPct(d.inputs.inCountryMin, lang, false)}</p><p className="mt-1 text-[11px] text-muted-foreground">{tpl(t.decisions.maker, { name: getPerson(d.createdBy).name })}</p></div><div><p className="text-[11px] text-muted-foreground">{t.planner.total}</p><p className="mt-1 text-lg font-semibold tabular">{money(d.result.totalCost!)}</p></div><div><p className="text-[11px] text-muted-foreground">{t.planner.saving}</p><p className="mt-1 text-lg font-semibold text-success tabular">{money(d.result.saving!)}</p><p className="text-[11px] text-muted-foreground">{fmtPct(d.result.savingPct!, lang, false)}</p></div><Button size="sm" variant="outline" onClick={() => setId(d.id)} data-testid={`open-decision-${d.needId}`}>{t.decisions.open}<ArrowRight /></Button></div></Panel>)}</div>
    <Sheet open={!!selected} onOpenChange={open => !open && setId(null)}><SheetContent className="w-full overflow-y-auto sm:max-w-[800px]"><SheetHeader><SheetTitle>{selected ? t.needs[selected.needId] : t.decisions.title}</SheetTitle><SheetDescription>{t.decisions.subtitle}</SheetDescription></SheetHeader>{selected && <DecisionEditor key={selected.id} decision={selected} />}</SheetContent></Sheet>
  </div>;
}

function DecisionEditor({ decision: d }: { decision: Decision }) {
  const { t, lang } = useT();
  const person = useCurrentPerson();
  const original = d.textCode ? seedMemo(d, t, lang) : d.text;
  const [text, setText] = useState(original);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setText(original); setMessage(""); }, [d.id, original]);
  const dirty = text !== original;
  const edit = canDecision(person, "edit", d);
  const runAi = async () => {
    const currentPerson = person.id;
    setBusy(true); setError(false); setMessage("");
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/ai/leadership-summary`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang, companyName: brand.companyName, need: staffingNeeds.find(n => n.id === d.needId), rates: optionRates.filter(r => r.needId === d.needId), inputs: d.inputs }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = await response.json();
      if (typeof body.text !== "string" || !body.text.trim()) throw new Error("Empty response");
      // Do not attribute an asynchronous draft to a person selected after the request.
      if (currentPerson !== getState().prefs.personId) throw new Error("Person changed");
      const result = actions.saveDecision(d.needId, d.inputs, body.text, true);
      if (!result.ok) throw new Error("Permission changed");
      setText(body.text); setMessage(t.toasts.saved);
    } catch { setError(true); } finally { setBusy(false); }
  };
  return <div className="space-y-4 pt-5">
    <div className="flex flex-wrap items-center justify-between gap-2"><StatusBadge status={d.status} /><p className="text-[11px] text-muted-foreground">{tpl(t.decisions.editor, { name: getPerson(d.lastEditedBy).name })}</p></div>
    <Panel title={t.decisions.savedInputs}><div className="grid grid-cols-3 gap-2 p-3 text-xs">{[[t.planner.duration, countLabel(d.inputs.durationMonths, "month", t)], [t.planner.starts, countLabel(d.inputs.startsInMonths, "month", t)], [t.planner.country, fmtPct(d.inputs.inCountryMin, lang, false)]].map(([label, value]) => <div key={label}><p className="text-muted-foreground">{label}</p><p className="mt-1 font-semibold">{value}</p></div>)}</div></Panel>
    <ResultSummary result={d.result} compact />
    <p className="text-xs text-muted-foreground">{t.decisions.aiHelp}</p>
    <label className="block text-xs font-medium">{t.decisions.memo}<Textarea value={text} onChange={e => setText(e.target.value)} disabled={!edit.allowed || busy} className="mt-2 min-h-[275px] text-[13px] leading-relaxed" data-testid="decision-text" /></label>
    {error && <div role="alert" className="border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"><p>{t.decisions.aiError}</p><GatedButton gate={edit} variant="outline" size="sm" className="mt-2" disabled={busy} onClick={runAi}>{t.decisions.retry}</GatedButton></div>}
    <div className="flex flex-wrap gap-2">
      <GatedButton gate={edit} size="sm" variant="outline" disabled={busy || dirty} onClick={runAi}>{busy ? <Loader2 className="animate-spin" /> : <Sparkles />}{busy ? t.decisions.working : t.decisions.ai}</GatedButton>
      <GatedButton gate={edit} size="sm" disabled={(!dirty && d.status !== "rejected") || busy} onClick={() => { const r = actions.saveDecision(d.needId, d.inputs, text); setMessage(r.ok ? t.toasts.saved : t.reasons[r.reasonKey!]); }}><Save />{t.decisions.save}</GatedButton>
      <GatedButton gate={dirty ? { allowed: false, reasonKey: "unsaved" } : canDecision(person, "submit", d)} size="sm" disabled={busy} data-testid="submit-decision" onClick={() => { const r = actions.submitDecision(d.id); setMessage(r.ok ? t.toasts.submitted : t.reasons[r.reasonKey!]); }}>{t.decisions.submit}</GatedButton>
    </div>
    {d.status === "submitted" && <div className="space-y-3 border p-4">
      {isSodBlocked(person, d) && <p className="flex gap-2 text-xs text-destructive"><ShieldAlert className="size-4 shrink-0" />{t.reasons.sod}</p>}
      <label className="block text-xs font-medium">{t.decisions.comment}<Textarea className="mt-1 min-h-16" value={comment} onChange={e => setComment(e.target.value)} disabled={!canDecision(person, "approve", d).allowed} data-testid="decision-comment" /></label>
      <div className="flex gap-2">{(["approved", "rejected"] as const).map(status => <GatedButton key={status} gate={canDecision(person, status === "approved" ? "approve" : "reject", d)} variant={status === "approved" ? "default" : "outline"} size="sm" data-testid={`${status}-decision`} onClick={() => { const r = actions.decide(d.id, status, comment); setMessage(r.ok ? (status === "approved" ? t.toasts.approved : t.toasts.rejected) : t.reasons[r.reasonKey!]); }}>{status === "approved" ? t.decisions.approve : t.decisions.reject}</GatedButton>)}</div>
    </div>}
    {(d.status === "submitted" || d.status === "approved") && <p className="text-xs text-muted-foreground">{tpl(t.decisions.locked, { status: t.status[d.status].toLowerCase() })}</p>}
    {(d.comment || d.commentCode) && <div className="border-l-2 border-primary bg-primary-soft p-3 text-xs"><p className="font-semibold">{t.decisions.comment} · {d.decidedBy && getPerson(d.decidedBy).name}</p><p className="mt-1">{d.commentCode ? t.decisions.seedApproval : d.comment}</p></div>}
    {message && <p role="status" className="text-xs font-medium text-primary">{message}</p>}
    <p className="text-[10px] text-muted-foreground">{fmtDateTime(d.lastEditedAt, t)} · {t.planner.context}</p>
  </div>;
}

