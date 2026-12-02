import { useEffect, useMemo, useState } from "react";
import { useSearch } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, EmptyState, Gate, PageHeader, Panel } from "@/components/common";
import { LandingPreview } from "@/components/landing-preview";
import { useI18n } from "@/i18n";
import { useStore } from "@/store";
import { can } from "@/lib/permissions";
import { calculate, CALC_DEFAULTS, type CalcInput } from "@/lib/calculator";
import { useToast } from "@/hooks/use-toast";
import { Calculator, Info, LayoutTemplate, Save, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";

const FIELDS = ["headline", "audience", "offer", "callToAction"] as const;
type Copy = Record<(typeof FIELDS)[number], string>;

function CopyEditor() {
  const { state, person, updateCampaign } = useStore();
  const { t } = useI18n();
  const { toast } = useToast();
  const c = state.campaigns[0];
  const saved: Copy = { headline: c.headline, audience: c.audience, offer: c.offer, callToAction: c.callToAction };
  const [copy, setCopy] = useState<Copy>(saved);
  const perm = can(person, "edit_campaign");
  const dirtyFields = FIELDS.filter((k) => copy[k] !== saved[k]);
  const invalid = FIELDS.some((k) => !copy[k].trim());
  useEffect(() => setCopy({ headline: c.headline, audience: c.audience, offer: c.offer, callToAction: c.callToAction }), [c.headline, c.audience, c.offer, c.callToAction]);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Panel title={t("campaign.copyTitle")} subtitle={perm.ok ? t("campaign.copySub") : undefined} className="self-start" bodyClassName="space-y-4 p-4">
        {!perm.ok && <p className="rounded-md border bg-muted/60 px-3 py-2 text-xs text-muted-foreground" data-testid="text-copy-readonly">{t(`deny.${perm.reason ?? "notAllowed"}`)}</p>}
        {FIELDS.map((k) => {
          const Comp = k === "offer" || k === "audience" ? Textarea : Input;
          return (
            <div key={k} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs">{t(`campaign.field.${k}`)}</Label>
                {copy[k] !== saved[k] && <span className="text-[10px] font-semibold uppercase tracking-wide text-[hsl(35_70%_35%)]">{t("campaign.modified")}</span>}
              </div>
              <Gate result={perm}>
                <Comp
                  value={copy[k]}
                  disabled={!perm.ok}
                  onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCopy({ ...copy, [k]: e.target.value })}
                  className={cn("w-full", Comp === Textarea && "min-h-[84px]", !copy[k].trim() && "border-destructive")}
                  data-testid={`input-campaign-${k}`}
                />
              </Gate>
              <p className="text-[11px] text-muted-foreground">{t(`campaign.hint.${k}`)}</p>
            </div>
          );
        })}
        <div className="flex items-center justify-between border-t pt-4">
          <span className="text-xs text-muted-foreground">{dirtyFields.length ? t("campaign.unsaved", { n: dirtyFields.length }) : t("campaign.allSaved")}</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={!dirtyFields.length} onClick={() => setCopy(saved)} data-testid="button-discard-copy"><Undo2 /> {t("common.discard")}</Button>
            <Gate result={perm}>
              <Button
                size="sm"
                disabled={!perm.ok || !dirtyFields.length || invalid}
                onClick={() => {
                  const patch: Partial<Copy> = {};
                  dirtyFields.forEach((k) => (patch[k] = copy[k].trim()));
                  updateCampaign(c.id, patch);
                  toast({ title: t("toast.copySaved"), description: t("toast.copySavedBody", { n: dirtyFields.length }) });
                }}
                data-testid="button-save-copy"
              >
                <Save /> {t("common.save")}
              </Button>
            </Gate>
          </div>
        </div>
      </Panel>
      <div className="space-y-2">
        <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />{t("campaign.livePreview")}</p>
        <LandingPreview copy={copy} />
      </div>
    </div>
  );
}

function CalculatorTab({ focusScenario }: { focusScenario: string | null }) {
  const { state, person, personById, saveScenario } = useStore();
  const { t, eur, num, dateTime } = useI18n();
  const { toast } = useToast();
  const [inp, setInp] = useState<Record<keyof CalcInput, string>>({ pupils: "600", costPerPupil: "200", savingRate: "10", improvementCost: "24000" });
  const [name, setName] = useState("");
  const perm = can(person, "save_scenario");
  const values: CalcInput = { pupils: Number(inp.pupils) || 0, costPerPupil: Number(inp.costPerPupil) || 0, savingRate: Number(inp.savingRate) || 0, improvementCost: Number(inp.improvementCost) || 0 };
  const res = useMemo(() => calculate(values), [values.pupils, values.costPerPupil, values.savingRate, values.improvementCost]); // eslint-disable-line react-hooks/exhaustive-deps
  const isDefault = (Object.keys(CALC_DEFAULTS) as (keyof CalcInput)[]).every((k) => values[k] === CALC_DEFAULTS[k]);

  useEffect(() => {
    const s = state.scenarios.find((x) => x.id === focusScenario);
    if (s) setInp({ pupils: String(s.pupils), costPerPupil: String(s.costPerPupil), savingRate: String(s.savingRate), improvementCost: String(s.improvementCost) });
  }, [focusScenario, state.scenarios]);

  const fields: { k: keyof CalcInput; label: string; unit: string }[] = [
    { k: "pupils", label: t("calc.pupils"), unit: t("calc.unitPupils") },
    { k: "costPerPupil", label: t("calc.costPerPupil"), unit: "€" },
    { k: "savingRate", label: t("calc.savingRate"), unit: "%" },
    { k: "improvementCost", label: t("calc.improvementCost"), unit: "€" },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Panel title={t("calc.title")} subtitle={t("calc.sub")} bodyClassName="p-4">
          <div className="grid grid-cols-2 gap-3">
            {fields.map((f) => (
              <div key={f.k} className="space-y-1.5">
                <Label className="text-xs">{f.label}</Label>
                <div className="relative">
                  <Input type="number" min={0} value={inp[f.k]} onChange={(e) => setInp({ ...inp, [f.k]: e.target.value })} className="pr-14 tnum" data-testid={`calc-input-${f.k}`} />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground">{f.unit}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border">
            <div className="bg-primary p-4 text-primary-foreground">
              <p className="text-[11px] uppercase tracking-wider opacity-70">{t("calc.annualSavings")}</p>
              <p className="mt-1 text-2xl font-semibold tnum" data-testid="calc-annual-savings">{eur(res.annualSavings)}</p>
              <p className="mt-0.5 text-[11px] opacity-70 tnum">{t("calc.ofEnergy", { v: eur(res.annualEnergyCost) })}</p>
            </div>
            <div className="bg-card p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("calc.payback")}</p>
              <p className="mt-1 text-2xl font-semibold tnum" data-testid="calc-payback">{res.paybackMonths === null ? "-" : t("calc.months", { n: num(res.paybackMonths) })}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{t("calc.paybackFormula")}</p>
            </div>
          </div>
          <div className="mt-4 rounded-md border border-accent/70 bg-accent/15 p-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold"><Info className="h-3.5 w-3.5" />{t("calc.assumptions")}{isDefault && <span className="font-normal text-muted-foreground">· {t("calc.defaults")}</span>}</p>
            <ul className="space-y-0.5 text-xs text-foreground/80">
              <li>{t("calc.assume1", { v: eur(CALC_DEFAULTS.costPerPupil) })}</li>
              <li>{t("calc.assume2", { v: num(CALC_DEFAULTS.savingRate) })}</li>
              <li>{t("calc.assume3", { v: eur(CALC_DEFAULTS.improvementCost) })}</li>
            </ul>
            <p className="mt-2 text-xs font-semibold" data-testid="text-calc-note">{t("calc.note")}</p>
          </div>
          <div className="mt-4 flex gap-2 border-t pt-4">
            <Input value={name} onChange={(e) => setName(e.target.value)} disabled={!perm.ok} placeholder={t("calc.scenarioName")} className="flex-1" data-testid="input-scenario-name" />
            <Gate result={perm}>
              <Button
                disabled={!perm.ok || !name.trim() || res.annualSavings <= 0}
                onClick={() => {
                  saveScenario({ name: name.trim(), ...values, annualSavings: res.annualSavings, paybackMonths: res.paybackMonths ?? 0 });
                  toast({ title: t("toast.scenarioSaved"), description: name.trim() });
                  setName("");
                }}
                data-testid="button-save-scenario"
              >
                <Save /> {t("calc.saveScenario")}
              </Button>
            </Gate>
          </div>
        </Panel>
      </div>
      <Panel title={t("calc.saved")} subtitle={t("calc.savedSub", { n: state.scenarios.length })} className="self-start">
        {state.scenarios.length ? (
          <ul className="divide-y">
            {[...state.scenarios].reverse().map((s, i) => {
              const by = personById(s.createdBy);
              return (
                <li key={s.id} className={cn("rise flex items-center gap-3 px-4 py-3 transition-colors hover:bg-secondary/40", focusScenario === s.id && "bg-accent/15")} style={{ animationDelay: `${i * 40}ms` }} data-testid={`scenario-${s.id}`}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{s.name}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground"><Avatar person={by} size="xs" />{by?.firstName} {by?.lastName} · <span className="tnum">{dateTime(s.createdAt)}</span></p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground tnum">{t("calc.scenarioInputs", { pupils: num(s.pupils, 0), cost: eur(s.costPerPupil), rate: num(s.savingRate), imp: eur(s.improvementCost) })}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold tnum">{eur(s.annualSavings)}</p>
                    <p className="text-[11px] text-muted-foreground tnum">{t("calc.months", { n: num(s.paybackMonths) })}</p>
                  </div>
                  <Button variant="ghost" size="sm" className="text-xs" onClick={() => setInp({ pupils: String(s.pupils), costPerPupil: String(s.costPerPupil), savingRate: String(s.savingRate), improvementCost: String(s.improvementCost) })} data-testid={`button-load-scenario-${s.id}`}>{t("calc.load")}</Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={Calculator} title={t("calc.emptyTitle")} body={t("calc.emptyBody")} />
        )}
      </Panel>
    </div>
  );
}

export default function CampaignPage() {
  const { t } = useI18n();
  const { state } = useStore();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const [tab, setTab] = useState(params.get("tab") === "calculator" ? "calculator" : "page");
  useEffect(() => { if (new URLSearchParams(search).get("tab") === "calculator") setTab("calculator"); }, [search]);
  const c = state.campaigns[0];
  return (
    <div>
      <PageHeader eyebrow={t("campaign.eyebrow")} title={c.name} description={t("campaign.description")} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="page" data-testid="tab-page"><LayoutTemplate className="mr-1.5 h-3.5 w-3.5" />{t("campaign.tabPage")}</TabsTrigger>
          <TabsTrigger value="calculator" data-testid="tab-calculator"><Calculator className="mr-1.5 h-3.5 w-3.5" />{t("campaign.tabCalculator")}</TabsTrigger>
        </TabsList>
        <TabsContent value="page" className="rise"><CopyEditor /></TabsContent>
        <TabsContent value="calculator" className="rise"><CalculatorTab focusScenario={params.get("scenario")} /></TabsContent>
      </Tabs>
    </div>
  );
}
