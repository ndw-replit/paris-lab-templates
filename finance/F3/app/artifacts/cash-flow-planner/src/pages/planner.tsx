import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearch } from 'wouter';
import { Calculator, Plus, RotateCcw, Save, Send, Target, Trash2 } from 'lucide-react';
import { CashChart } from '@/components/cash-chart';
import { ReviewPanel } from '@/components/review-panel';
import { Gate, PageHeader, Panel, Pill, ScenarioSelect, StatusBadge, WeekSelect, report } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CASH_FLOOR } from '@/data/seed';
import { applyGoalSeek, cloneDrivers, goalSeekFacility } from '@/domain/engine';
import { canCreateScenario, canEditScenario, canSubmitPlan, canUsePlannerInputs } from '@/domain/permissions';
import { formatEur, formatEurK, formatEurM, formatSignedEurK } from '@/domain/format';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';
import { createScenario, selectScenario, submitPlan, updateScenarioDrivers, useAnalysis, useCurrentUser, useScenario, useScenarios, useWorkspace } from '@/state/workspace';
import type { Check, ScenarioAnalysis, ScenarioDrivers } from '@/domain/types';
import { toast } from '@/hooks/use-toast';

function WeekTable({ a, focus, compare }: { a: ScenarioAnalysis; focus?: number | null; compare?: ScenarioAnalysis }) {
  const { t, lang } = useT();
  return (
    <table className="num w-full text-[11.5px]">
      <thead className="text-[10px] uppercase tracking-wide text-muted-foreground">
        <tr className="border-b border-border">
          <th className="py-1 text-left font-semibold">{t('common.week')}</th>
          <th className="py-1 text-right font-semibold">{t('week.receipts')}</th>
          <th className="py-1 text-right font-semibold">{t('week.payments')}</th>
          <th className="py-1 text-right font-semibold">{t('week.closing')}</th>
          <th className="py-1 text-right font-semibold">{t('week.headroom')}</th>
        </tr>
      </thead>
      <tbody>
        {a.weeks.map((w, i) => {
          const delta = compare ? w.closing - compare.weeks[i].closing : 0;
          return (
            <tr key={w.week} className={cn('border-b border-border/50 last:border-0', w.belowFloor && 'bg-destructive/[0.05]', focus === w.week && 'outline outline-1 -outline-offset-1 outline-accent')}>
              <td className="py-[3px] font-medium text-primary">{t('common.wk', { week: w.week })}</td>
              <td className="py-[3px] text-right">{formatEurK(w.receipts, lang)}</td>
              <td className="py-[3px] text-right">{formatEurK(w.payments, lang, w.payments % 1 ? 1 : 0)}</td>
              <td className={cn('py-[3px] text-right font-semibold', w.belowFloor ? 'text-destructive' : 'text-primary')}>
                {formatEurM(w.closing, lang)}
                {compare && Math.abs(delta) > 0.0005 && <span className={cn('ml-1 text-[10px] font-normal', delta > 0 ? 'text-[hsl(var(--positive))]' : 'text-destructive')}>{formatSignedEurK(delta, lang)}</span>}
              </td>
              <td className={cn('py-[3px] text-right', w.headroom < 0 ? 'text-destructive' : 'text-muted-foreground')}>{formatSignedEurK(w.headroom, lang)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function CompareColumn({ label, id, onChange, focus }: { label: string; id: string; onChange: (id: string) => void; focus: number | null }) {
  const { t, lang } = useT();
  const scenarios = useScenarios();
  const sc = useScenario(id) ?? scenarios[0];
  const a = useAnalysis(sc.drivers)!;
  const stats: [string, string, boolean][] = [
    [t('kpi.minCash'), formatEurM(a.minCash, lang), a.minCash < CASH_FLOOR],
    [t('kpi.firstBreach'), a.firstBreachWeek ? t('common.wk', { week: a.firstBreachWeek }) : t('kpi.noBreach'), !!a.firstBreachWeek],
    [t('kpi.weeksBelow'), String(a.weeksBelowFloor), a.weeksBelowFloor > 0],
    [t('kpi.requiredDraw'), formatEurK(a.requiredDraw.amount, lang), false],
  ];
  return (
    <Panel title={<span className="flex items-center gap-2"><span className="label-caps !text-primary">{label}</span>{sc.plan && <StatusBadge status={sc.plan.status} />}</span>} action={<ScenarioSelect scenarios={scenarios} value={sc.id} onChange={onChange} className="w-[230px]" testId={`select-compare-${label}`} />} bodyClass="p-3">
      <div className="grid grid-cols-4 gap-2">
        {stats.map(([k, v, bad]) => (
          <div key={k} className="flex flex-col justify-between gap-0.5 rounded border border-border bg-secondary/40 px-2 py-1.5">
            <div className="text-[10px] uppercase leading-tight tracking-wide text-muted-foreground">{k}</div>
            <div className={cn('num text-[14px] font-semibold', bad ? 'text-destructive' : 'text-primary')}>{v}</div>
          </div>
        ))}
      </div>
      <CashChart analysis={a} height={130} compact selectedWeek={focus} />
      <WeekTable a={a} focus={focus} />
    </Panel>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-[11px] font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function Num({ value, onChange, disabled, testId, step = 1 }: { value: number; onChange: (n: number) => void; disabled: boolean; testId: string; step?: number }) {
  return <Input type="number" step={step} value={Number.isFinite(value) ? value : 0} disabled={disabled} onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))} className="num h-8 bg-card text-[12.5px]" data-testid={testId} />;
}

function Group({ title, check, children }: { title: string; check: Check; children: ReactNode }) {
  const { denial, t } = useT();
  return (
    <fieldset className="rounded-md border border-border bg-card px-3 pb-3 pt-2">
      <legend className="flex items-center gap-2 px-1 text-[12px] font-semibold text-primary">
        {title}
        {!check.allowed && <Pill tone="neutral">{t('planner.inputsLockedHint')}</Pill>}
      </legend>
      {!check.allowed && <div className="mb-2 text-[11px] text-muted-foreground">{check.reasons.map(denial).join(' ')}</div>}
      <Gate check={check} className="w-full"><div className="grid w-full grid-cols-2 gap-2">{children}</div></Gate>
    </fieldset>
  );
}

export default function Planner() {
  const { t, lang, scenarioName } = useT();
  const search = useSearch();
  const ws = useWorkspace();
  const user = useCurrentUser();
  const scenarios = useScenarios();
  const [focus, setFocus] = useState<number | null>(null);
  const [leftId, setLeftId] = useState(() => scenarios.find((s) => s.compareRole === 'base')?.id ?? 'current');
  const [rightId, setRightId] = useState(() => scenarios.find((s) => s.compareRole === 'downside')?.id ?? 'on-time');

  useEffect(() => {
    const p = new URLSearchParams(search);
    const id = p.get('scenario');
    if (id) selectScenario(id);
    const w = Number(p.get('week'));
    setFocus(w >= 1 && w <= 13 ? w : null);
  }, [search]);

  const scenario = useScenario(ws.selectedScenarioId) ?? scenarios[0];
  const savedAnalysis = useAnalysis(scenario.drivers)!;
  const [draft, setDraft] = useState<ScenarioDrivers>(() => cloneDrivers(scenario.drivers));
  const [calc, setCalc] = useState<ScenarioDrivers | null>(null);
  const initFor = useRef<string>(scenario.id);
  const savedKey = JSON.stringify(scenario.drivers);
  const lastSavedKey = useRef(savedKey);

  useEffect(() => {
    if (initFor.current !== scenario.id || lastSavedKey.current !== savedKey) {
      initFor.current = scenario.id;
      lastSavedKey.current = savedKey;
      setDraft(cloneDrivers(scenario.drivers));
      setCalc(null);
    }
  }, [scenario.id, savedKey, scenario.drivers]);

  const calcAnalysis = useAnalysis(calc ?? undefined);
  const changed = JSON.stringify(draft) !== savedKey;
  const stale = calc !== null && JSON.stringify(calc) !== JSON.stringify(draft);

  const isSaved = scenario.kind === 'saved';
  const fCheck = isSaved ? canEditScenario(user, scenario, 'forecast') : canUsePlannerInputs(user, 'forecast');
  const sCheck = isSaved ? canEditScenario(user, scenario, 'supplier') : canUsePlannerInputs(user, 'supplier');
  const saveCheck: Check = !isSaved ? { allowed: false, reasons: [{ code: 'presetReadOnly', params: {} }] } : fCheck.allowed || sCheck.allowed ? { allowed: true, reasons: [] } : fCheck;
  const createCheck = canCreateScenario(user);
  const submitCheck = canSubmitPlan(user, scenario);

  const up = (fn: (d: ScenarioDrivers) => void) => setDraft((prev) => { const c = cloneDrivers(prev); fn(c); return c; });

  const [saveAsOpen, setSaveAsOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitNote, setSubmitNote] = useState('');

  const recalc = () => { setCalc(cloneDrivers(draft)); toast({ title: t('planner.recalculated') }); };
  const goalSeek = () => {
    const gs = goalSeekFacility(draft);
    const next = applyGoalSeek(draft, gs);
    setDraft(next);
    setCalc(cloneDrivers(next));
    if (gs.amount <= 0) toast({ title: t('planner.goalSeekNone') });
    else toast({
      title: t('planner.goalSeekResult', { amount: formatEurK(gs.amount, lang), draw: gs.drawWeek ?? '', repay: gs.repayWeek ?? '—' }),
      description: gs.feasible ? `${t('kpi.financing')}: ${formatEur(gs.interestEur, lang)}` : t('planner.goalSeekInfeasible', { weeks: gs.residualBreachWeeks.join(', ') }),
    });
  };

  const draftA = useAnalysis(draft)!;

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader title={t('planner.title')} subtitle={t('planner.subtitle')}>
        {focus && <Pill tone="warn">{t('planner.focusWeek', { week: focus })}</Pill>}
      </PageHeader>

      <div className="grid gap-3 lg:grid-cols-2">
        <CompareColumn label={t('planner.left')} id={leftId} onChange={setLeftId} focus={focus} />
        <CompareColumn label={t('planner.right')} id={rightId} onChange={setRightId} focus={focus} />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel
          title={t('planner.inputs')}
          action={<ScenarioSelect scenarios={scenarios} value={scenario.id} onChange={selectScenario} className="w-[260px]" testId="select-planner-scenario" />}
          bodyClass="p-3"
        >
          <div className="mb-2 flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground">
            <span>{t('planner.inputsFor', { name: scenarioName(scenario) })}</span>
            <Pill tone={changed ? 'warn' : 'neutral'}>{changed ? t('planner.changed') : t('planner.unchanged')}</Pill>
          </div>
          <div className="space-y-3">
            <Group title={t('planner.rhone')} check={fCheck}>
              <Field label={t('planner.receiptWeek')}><WeekSelect value={draft.rhoneMetro.week} onChange={(w) => up((d) => { d.rhoneMetro.week = w; })} disabled={!fCheck.allowed} testId="select-rhone-week" /></Field>
              <Field label={t('planner.receiptAmount')}><Num value={draft.rhoneMetro.amount} onChange={(n) => up((d) => { d.rhoneMetro.amount = n; })} disabled={!fCheck.allowed} testId="input-rhone-amount" /></Field>
              <Field label={t('planner.chaseCost')}><Num value={draft.rhoneMetro.chaseCostEur} onChange={(n) => up((d) => { d.rhoneMetro.chaseCostEur = n; })} disabled={!fCheck.allowed} testId="input-chase-cost" step={50} /></Field>
            </Group>
            <Group title={t('planner.supplier')} check={sCheck}>
              <Field label={t('planner.supplierAmount')}><Num value={draft.supplierDeferral.amount} onChange={(n) => up((d) => { d.supplierDeferral.amount = n; })} disabled={!sCheck.allowed} testId="input-supplier-amount" /></Field>
              <Field label={t('planner.supplierCost')}><Num value={draft.supplierDeferral.costEur} onChange={(n) => up((d) => { d.supplierDeferral.costEur = n; })} disabled={!sCheck.allowed} testId="input-supplier-cost" step={50} /></Field>
              <Field label={t('planner.fromWeek')}><WeekSelect value={draft.supplierDeferral.fromWeek} onChange={(w) => up((d) => { d.supplierDeferral.fromWeek = w; })} disabled={!sCheck.allowed} testId="select-supplier-from" /></Field>
              <Field label={t('planner.toWeek')}><WeekSelect value={draft.supplierDeferral.toWeek} onChange={(w) => up((d) => { d.supplierDeferral.toWeek = w; })} disabled={!sCheck.allowed} testId="select-supplier-to" /></Field>
            </Group>
            <Group title={t('planner.payroll')} check={fCheck}>
              <div className="col-span-2 space-y-1.5">
                {draft.payrollAdjustments.length === 0 && <div className="text-[12px] text-muted-foreground">{t('planner.payrollEmpty')}</div>}
                {draft.payrollAdjustments.map((p, i) => (
                  <div key={p.id} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2" data-testid={`row-draft-payroll-${i}`}>
                    <WeekSelect value={p.week} onChange={(w) => up((d) => { d.payrollAdjustments[i].week = w; })} disabled={!fCheck.allowed} testId={`select-payroll-week-${i}`} />
                    <Num value={p.amount} onChange={(n) => up((d) => { d.payrollAdjustments[i].amount = n; })} disabled={!fCheck.allowed} testId={`input-payroll-amount-${i}`} />
                    <Button size="icon" variant="ghost" className="h-8 w-8" disabled={!fCheck.allowed} onClick={() => up((d) => { d.payrollAdjustments.splice(i, 1); })} aria-label={t('common.remove')} data-testid={`button-remove-draft-payroll-${i}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" disabled={!fCheck.allowed} onClick={() => up((d) => { d.payrollAdjustments.push({ id: `pa-d${Date.now()}`, week: focus ?? 7, amount: 0 }); })} data-testid="button-add-draft-payroll"><Plus className="h-3.5 w-3.5" />{t('common.add')}</Button>
              </div>
            </Group>
            <Group title={t('planner.facility')} check={fCheck}>
              <Field label={t('common.amountK')}><Num value={draft.facility.amount} onChange={(n) => up((d) => { d.facility.amount = n; })} disabled={!fCheck.allowed} testId="input-facility-amount" /></Field>
              <Field label={t('planner.rate')}><Num value={draft.facility.ratePct} onChange={(n) => up((d) => { d.facility.ratePct = n; })} disabled={!fCheck.allowed} testId="input-facility-rate" step={0.25} /></Field>
              <Field label={t('planner.drawWeek')}><WeekSelect value={draft.facility.drawWeek} onChange={(w) => up((d) => { d.facility.drawWeek = w; })} disabled={!fCheck.allowed} testId="select-facility-draw" /></Field>
              <Field label={t('planner.repayWeek')}><WeekSelect value={Math.min(draft.facility.repayWeek, 13)} onChange={(w) => up((d) => { d.facility.repayWeek = w; })} disabled={!fCheck.allowed} testId="select-facility-repay" /></Field>
            </Group>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">{t('planner.draftOnly')}</p>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
            <Button size="sm" variant="secondary" onClick={recalc} data-testid="button-recalculate"><Calculator className="h-3.5 w-3.5" />{t('planner.recalculate')}</Button>
            <Gate check={fCheck}>
              <Button size="sm" variant="secondary" disabled={!fCheck.allowed} onClick={goalSeek} data-testid="button-goal-seek"><Target className="h-3.5 w-3.5" />{t('planner.goalSeek')}</Button>
            </Gate>
            <Button size="sm" variant="ghost" disabled={!changed} onClick={() => { setDraft(cloneDrivers(scenario.drivers)); setCalc(null); }} data-testid="button-discard-draft"><RotateCcw className="h-3.5 w-3.5" />{t('planner.reset')}</Button>
            <div className="ml-auto flex flex-wrap gap-2">
              <Gate check={saveCheck}>
                <Button size="sm" disabled={!saveCheck.allowed || !changed} onClick={() => report(updateScenarioDrivers(scenario.id, draft), 'planner.savedOk')} data-testid="button-save-drivers"><Save className="h-3.5 w-3.5" />{t('planner.saveDrivers')}</Button>
              </Gate>
              <Gate check={createCheck}>
                <Button size="sm" variant="outline" disabled={!createCheck.allowed} onClick={() => { setNewName(''); setNewDesc(''); setSaveAsOpen(true); }} data-testid="button-save-as-new">{t('planner.saveAsNew')}</Button>
              </Gate>
              <Gate check={submitCheck}>
                <Button size="sm" variant="outline" disabled={!submitCheck.allowed} onClick={() => { setSubmitNote(''); setSubmitOpen(true); }} className="border-primary/40 text-primary" data-testid="button-submit-plan"><Send className="h-3.5 w-3.5" />{t('planner.submit')}</Button>
              </Gate>
            </div>
          </div>
        </Panel>

        <div className="space-y-3">
          <Panel title={t('planner.result')} action={calc && <Pill tone={stale ? 'warn' : 'good'}>{stale ? t('planner.resultStale') : t('planner.recalculated')}</Pill>} bodyClass="p-3">
            {calcAnalysis ? (
              <div className="rise" key={JSON.stringify(calc)}>
                <div className="mb-2 grid grid-cols-4 gap-2">
                  {([
                    [t('kpi.minCash'), formatEurM(calcAnalysis.minCash, lang), calcAnalysis.minCash < CASH_FLOOR],
                    [t('kpi.weeksBelow'), String(calcAnalysis.weeksBelowFloor), calcAnalysis.weeksBelowFloor > 0],
                    [t('kpi.closing13'), formatEurM(calcAnalysis.closingWeek13, lang), false],
                    [t('kpi.financing'), formatEur(calcAnalysis.financingCostEur, lang), false],
                  ] as [string, string, boolean][]).map(([k, v, bad]) => (
                    <div key={k} className="flex flex-col justify-between gap-0.5 rounded border border-border bg-secondary/40 px-2 py-1.5">
                      <div className="text-[10px] uppercase leading-tight tracking-wide text-muted-foreground">{k}</div>
                      <div className={cn('num text-[14px] font-semibold', bad ? 'text-destructive' : 'text-primary')} data-testid={`text-result-${k}`}>{v}</div>
                    </div>
                  ))}
                </div>
                <WeekTable a={calcAnalysis} focus={focus} compare={savedAnalysis} />
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <Calculator className="h-6 w-6 text-primary/40" />
                <p className="max-w-xs text-[12.5px] text-muted-foreground">{t('planner.noResult')}</p>
                <span className="num text-[11.5px] text-muted-foreground">{t('kpi.minCash')}: {formatEurM(draftA.minCash, lang)}</span>
              </div>
            )}
          </Panel>
          <ReviewPanel scenario={scenario} analysis={savedAnalysis} />
        </div>
      </div>

      <Dialog open={saveAsOpen} onOpenChange={setSaveAsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('planner.saveAsNewTitle')}</DialogTitle>
            <DialogDescription>{t('planner.inputsFor', { name: scenarioName(scenario) })}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Field label={`${t('planner.name')} *`}><Input value={newName} onChange={(e) => setNewName(e.target.value)} data-testid="input-new-scenario-name" /></Field>
            <Field label={`${t('planner.description')} (${t('common.optional')})`}><Textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} rows={3} data-testid="input-new-scenario-desc" /></Field>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSaveAsOpen(false)}>{t('common.cancel')}</Button>
            <Button disabled={!newName.trim()} onClick={() => { if (report(createScenario({ name: newName, description: newDesc, drivers: draft, basedOn: scenario.id }), 'planner.createdOk')) setSaveAsOpen(false); }} data-testid="button-confirm-save-as">{t('common.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={submitOpen} onOpenChange={setSubmitOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('planner.submitTitle')}</DialogTitle>
            <DialogDescription>{t('planner.submitBody')}</DialogDescription>
          </DialogHeader>
          <Field label={`${t('planner.submitNote')} (${t('common.optional')})`}><Textarea value={submitNote} onChange={(e) => setSubmitNote(e.target.value)} rows={4} data-testid="textarea-submit-note" /></Field>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSubmitOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={() => { if (report(submitPlan(scenario.id, submitNote), 'planner.submittedOk')) setSubmitOpen(false); }} data-testid="button-confirm-submit">{t('planner.submit')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
