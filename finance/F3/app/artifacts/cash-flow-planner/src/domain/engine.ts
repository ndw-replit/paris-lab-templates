/**
 * Cash-flow calculation engine. Pure functions, no React.
 * Recalculates all 13 weekly balances for a scenario from the untouched source forecast + drivers.
 */
import {
  CASH_FLOOR,
  CHASE_COST_WEEK,
  DECISION_LEAD_WEEKS,
  OPENING_CASH,
  RHONE_METRO_MOVEMENT_ID,
  SOURCE_MOVEMENTS,
  WEEK1_START,
  WEEK_COUNT,
  baseDrivers,
} from '@/data/seed';
import type {
  Cause,
  GoalSeekResult,
  PlanAction,
  ScenarioAnalysis,
  ScenarioDrivers,
  ScenarioMovement,
  WeekResult,
} from '@/domain/types';

const EPS = 1e-6;

export const WEEKS = Array.from({ length: WEEK_COUNT }, (_, i) => i + 1);

/** ISO date (Monday) for the start of a forecast week */
export function weekStartDate(week: number): string {
  const d = new Date(`${WEEK1_START}T00:00:00`);
  d.setDate(d.getDate() + (week - 1) * 7);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const clampWeek = (w: number) => Math.min(WEEK_COUNT, Math.max(1, Math.round(w)));

/** Simple interest in euros: amount (EUR k) x rate x weeks / 52 */
export function facilityInterestEur(amountK: number, ratePct: number, drawWeek: number, repayWeek: number): number {
  if (amountK <= 0 || repayWeek <= drawWeek) return 0;
  return (amountK * 1000 * (ratePct / 100) * (repayWeek - drawWeek)) / 52;
}

/** Deep-ish clone so callers can mutate safely */
export function cloneDrivers(d: ScenarioDrivers): ScenarioDrivers {
  return {
    rhoneMetro: { ...d.rhoneMetro },
    supplierDeferral: { ...d.supplierDeferral },
    payrollAdjustments: d.payrollAdjustments.map((p) => ({ ...p })),
    facility: { ...d.facility },
    movementOverrides: Object.fromEntries(Object.entries(d.movementOverrides).map(([k, v]) => [k, { ...v }])),
  };
}

/** Build all scenario movement lines (source lines with overrides + generated lines) */
export function buildMovements(drivers: ScenarioDrivers): ScenarioMovement[] {
  const lines: ScenarioMovement[] = SOURCE_MOVEMENTS.map((m) => {
    let week = m.week;
    let amount = m.amount;
    if (m.id === RHONE_METRO_MOVEMENT_ID) {
      week = clampWeek(drivers.rhoneMetro.week);
      amount = Math.max(0, drivers.rhoneMetro.amount);
    } else {
      const o = drivers.movementOverrides[m.id];
      if (o?.week !== undefined) week = clampWeek(o.week);
      if (o?.amount !== undefined) amount = Math.max(0, o.amount);
    }
    return {
      id: m.id,
      type: m.type,
      category: m.category,
      counterparty: m.counterparty,
      site: m.site,
      week,
      amount,
      origin: 'source' as const,
      sourceWeek: m.week,
      sourceAmount: m.amount,
      contractualWeek: m.contractualWeek,
      modified: week !== m.week || Math.abs(amount - m.amount) > EPS,
      status: m.status,
      reference: m.reference,
      source: m.source,
      evidenceIds: m.evidenceIds,
    };
  });

  const gen = (partial: Omit<ScenarioMovement, 'origin' | 'sourceWeek' | 'sourceAmount' | 'modified' | 'site' | 'counterparty' | 'status' | 'source'> & { counterparty?: string | null }) =>
    lines.push({
      counterparty: null,
      site: null,
      status: 'expected',
      source: null,
      ...partial,
      origin: 'scenario',
      sourceWeek: null,
      sourceAmount: null,
      modified: true,
    } as ScenarioMovement);

  // Collection chase cost (only when chasing the receipt earlier than forecast)
  if (drivers.rhoneMetro.chaseCostEur > 0) {
    gen({ id: 'gen-collection-cost', type: 'payment', category: 'collectionCost', week: CHASE_COST_WEEK, amount: drivers.rhoneMetro.chaseCostEur / 1000, counterparty: 'Rhone Metro Authority', reference: 'SCN-CHASE', evidenceIds: ['ev-assumptions'] });
  }

  // Supplier run deferral: reduce the supplier run in fromWeek, pay it in toWeek, plus cost
  const sd = drivers.supplierDeferral;
  if (sd.amount > 0 && sd.toWeek !== sd.fromWeek) {
    const from = clampWeek(sd.fromWeek);
    const to = clampWeek(sd.toWeek);
    const run = lines.find((l) => l.type === 'payment' && l.category === 'supplierRun' && l.week === from);
    const deferred = run ? Math.min(run.amount, sd.amount) : 0;
    if (run && deferred > 0) {
      run.amount -= deferred;
      run.modified = true;
      gen({ id: 'gen-supplier-deferral', type: 'payment', category: 'supplierDeferralIn', week: to, amount: deferred, reference: `PAYRUN-W${String(from).padStart(2, '0')}-DEF`, evidenceIds: ['ev-assumptions'] });
    }
    if (sd.costEur > 0) {
      gen({ id: 'gen-supplier-cost', type: 'payment', category: 'supplierDeferralCost', week: to, amount: sd.costEur / 1000, reference: 'SCN-SUPPLIER-COST', evidenceIds: ['ev-assumptions'] });
    }
  }

  // Payroll adjustments
  for (const p of drivers.payrollAdjustments) {
    if (Math.abs(p.amount) < EPS) continue;
    gen({ id: `gen-payroll-${p.id}`, type: 'payment', category: 'payrollAdjustment', week: clampWeek(p.week), amount: p.amount, reference: p.note ?? 'SCN-PAYROLL', evidenceIds: [] });
  }

  // Facility draw, repayment and interest
  const f = drivers.facility;
  if (f.amount > 0) {
    const draw = clampWeek(f.drawWeek);
    gen({ id: 'gen-facility-draw', type: 'receipt', category: 'facilityDraw', week: draw, amount: f.amount, counterparty: 'Revolving credit facility', reference: 'RCF-DRAW', evidenceIds: ['ev-policy', 'ev-assumptions'] });
    if (f.repayWeek > draw && f.repayWeek <= WEEK_COUNT) {
      gen({ id: 'gen-facility-repay', type: 'payment', category: 'facilityRepayment', week: f.repayWeek, amount: f.amount, counterparty: 'Revolving credit facility', reference: 'RCF-REPAY', evidenceIds: ['ev-assumptions'] });
      const interest = facilityInterestEur(f.amount, f.ratePct, draw, f.repayWeek);
      if (interest > 0) {
        gen({ id: 'gen-facility-interest', type: 'payment', category: 'facilityInterest', week: f.repayWeek, amount: interest / 1000, counterparty: 'Revolving credit facility', reference: 'RCF-INTEREST', evidenceIds: ['ev-assumptions'] });
      }
    }
  }
  return lines;
}

function computeCauses(week: number, weekLines: ScenarioMovement[], all: ScenarioMovement[], prevBelow: boolean, belowFloor: boolean): Cause[] {
  const causes: Cause[] = [];
  // Receipts that were contractually (or originally) due this week but land elsewhere
  for (const l of all) {
    if (l.type !== 'receipt' || l.origin !== 'source') continue;
    const dueWeek = l.contractualWeek ?? l.sourceWeek ?? l.week;
    if (dueWeek === week && l.week !== week) {
      causes.push({ code: 'receiptSlipped', params: { counterparty: l.counterparty ?? '', amount: l.amount, fromWeek: dueWeek, toWeek: l.week } });
    }
  }
  for (const l of weekLines) {
    if (l.type === 'receipt' && l.origin === 'source') {
      const dueWeek = l.contractualWeek ?? l.sourceWeek ?? l.week;
      if (dueWeek !== week) causes.push({ code: 'receiptArrives', params: { counterparty: l.counterparty ?? '', amount: l.amount, fromWeek: dueWeek } });
    }
    if (l.category === 'supplierDeferralIn') {
      const from = all.find((x) => x.category === 'supplierRun' && x.modified && x.sourceAmount !== null && x.amount < x.sourceAmount);
      causes.push({ code: 'supplierDeferredIn', params: { amount: l.amount, fromWeek: from?.week ?? 0 } });
    }
    if (l.category === 'supplierRun' && l.sourceAmount !== null && l.amount < l.sourceAmount - EPS) {
      const toLine = all.find((x) => x.category === 'supplierDeferralIn');
      if (toLine) causes.push({ code: 'supplierDeferredOut', params: { amount: l.sourceAmount - l.amount, toWeek: toLine.week } });
    }
    if (l.category === 'payrollAdjustment') causes.push({ code: 'payrollAdjustment', params: { amount: l.amount } });
    if (l.category === 'facilityDraw') causes.push({ code: 'facilityDraw', params: { amount: l.amount } });
    if (l.category === 'facilityRepayment') {
      const interest = weekLines.find((x) => x.category === 'facilityInterest');
      causes.push({ code: 'facilityRepayment', params: { amount: l.amount, interestEur: Math.round((interest?.amount ?? 0) * 1000 * 100) / 100 } });
    }
  }
  const edited = weekLines.filter((l) => l.origin === 'source' && l.modified && l.id !== RHONE_METRO_MOVEMENT_ID && l.category !== 'supplierRun').length;
  if (edited > 0) causes.push({ code: 'movementEdited', params: { count: edited } });
  for (const l of weekLines) {
    if (l.type === 'payment' && ['bonus', 'socialCharges', 'corporateTax', 'vat'].includes(l.category) && l.amount >= 150) {
      causes.push({ code: 'largePayment', params: { category: l.category, amount: l.amount } });
    }
  }
  if (belowFloor && prevBelow && !causes.some((c) => c.code === 'receiptSlipped')) {
    causes.push({ code: 'carryOver', params: { fromWeek: week - 1 } });
  }
  if (causes.length === 0) causes.push({ code: 'routine', params: {} });
  return causes;
}

/** Recalculate all 13 weekly balances */
export function calculateWeeks(drivers: ScenarioDrivers, floor = CASH_FLOOR): WeekResult[] {
  const all = buildMovements(drivers);
  const results: WeekResult[] = [];
  let opening = OPENING_CASH;
  let prevBelow = false;
  for (const week of WEEKS) {
    const weekLines = all.filter((l) => l.week === week);
    const receipts = weekLines.filter((l) => l.type === 'receipt').reduce((s, l) => s + l.amount, 0);
    const payments = weekLines.filter((l) => l.type === 'payment').reduce((s, l) => s + l.amount, 0);
    const closing = opening + receipts - payments;
    const belowFloor = closing < floor - EPS;
    results.push({
      week,
      weekStart: weekStartDate(week),
      opening,
      receipts,
      payments,
      closing,
      headroom: closing - floor,
      belowFloor,
      movements: weekLines,
      causes: computeCauses(week, weekLines, all, prevBelow, belowFloor),
    });
    prevBelow = belowFloor;
    opening = closing;
  }
  return results;
}

/** Drivers with the facility removed */
function withoutFacility(d: ScenarioDrivers): ScenarioDrivers {
  const c = cloneDrivers(d);
  c.facility = { ...c.facility, amount: 0 };
  return c;
}

/** Drivers with every mitigation removed: facility, supplier deferral and collection chase */
export function withoutMitigations(d: ScenarioDrivers): ScenarioDrivers {
  const c = withoutFacility(d);
  c.supplierDeferral = { ...c.supplierDeferral, amount: 0, costEur: 0 };
  if (c.rhoneMetro.chaseCostEur > 0) {
    c.rhoneMetro = { ...baseDrivers().rhoneMetro, amount: c.rhoneMetro.amount };
  }
  return c;
}

/**
 * Goal seek: smallest facility draw (rounded up to EUR 1k) that keeps every week at or above the floor.
 * Draws in the first breach week and repays in the week after the last breach (interest paid on repayment).
 * The scenario's own facility is ignored, so the result is the draw this scenario needs.
 */
export function goalSeekFacility(drivers: ScenarioDrivers, floor = CASH_FLOOR): GoalSeekResult {
  const ratePct = drivers.facility.ratePct;
  const base = calculateWeeks(withoutFacility(drivers), floor);
  const breaches = base.filter((w) => w.belowFloor).map((w) => w.week);
  if (breaches.length === 0) {
    return { amount: 0, drawWeek: null, repayWeek: null, ratePct, interestEur: 0, feasible: true, residualBreachWeeks: [] };
  }
  const drawWeek = breaches[0];
  const lastBreach = breaches[breaches.length - 1];
  const repayWeek = lastBreach + 1; // may be 14 = after the horizon
  const window = base.filter((w) => w.week >= drawWeek && w.week < repayWeek);
  const maxShortfall = Math.max(...window.map((w) => floor - w.closing));
  const amount = Math.ceil(maxShortfall - EPS);
  const trial = cloneDrivers(drivers);
  trial.facility = { amount, drawWeek, repayWeek: Math.min(repayWeek, WEEK_COUNT + 1), ratePct };
  const after = calculateWeeks(trial, floor);
  const residual = after.filter((w) => w.belowFloor).map((w) => w.week);
  return {
    amount,
    drawWeek,
    repayWeek: repayWeek <= WEEK_COUNT ? repayWeek : null,
    ratePct,
    interestEur: repayWeek <= WEEK_COUNT ? facilityInterestEur(amount, ratePct, drawWeek, repayWeek) : 0,
    feasible: residual.length === 0,
    residualBreachWeeks: residual,
  };
}

/** Apply a goal-seek result to drivers (returns new drivers) */
export function applyGoalSeek(drivers: ScenarioDrivers, gs: GoalSeekResult): ScenarioDrivers {
  const c = cloneDrivers(drivers);
  if (gs.amount <= 0 || gs.drawWeek === null) {
    c.facility = { ...c.facility, amount: 0 };
  } else {
    c.facility = { amount: gs.amount, drawWeek: gs.drawWeek, repayWeek: gs.repayWeek ?? WEEK_COUNT + 1, ratePct: gs.ratePct };
  }
  return c;
}

/** Plan actions implied by the drivers, with their cost in euros */
export function planActions(d: ScenarioDrivers): PlanAction[] {
  const actions: PlanAction[] = [];
  const src = baseDrivers();
  if (d.facility.amount > 0) {
    const interest = facilityInterestEur(d.facility.amount, d.facility.ratePct, d.facility.drawWeek, d.facility.repayWeek);
    actions.push({ kind: 'facilityDraw', params: { amount: d.facility.amount, drawWeek: d.facility.drawWeek, repayWeek: d.facility.repayWeek, ratePct: d.facility.ratePct, interestEur: Math.round(interest * 100) / 100 }, costEur: interest });
  }
  if (d.supplierDeferral.amount > 0) {
    actions.push({ kind: 'supplierDeferral', params: { amount: d.supplierDeferral.amount, fromWeek: d.supplierDeferral.fromWeek, toWeek: d.supplierDeferral.toWeek, costEur: d.supplierDeferral.costEur }, costEur: d.supplierDeferral.costEur });
  }
  if (d.rhoneMetro.week !== src.rhoneMetro.week || d.rhoneMetro.amount !== src.rhoneMetro.amount) {
    if (d.rhoneMetro.chaseCostEur > 0) {
      actions.push({ kind: 'collectionChase', params: { counterparty: 'Rhone Metro Authority', amount: d.rhoneMetro.amount, fromWeek: src.rhoneMetro.week, toWeek: d.rhoneMetro.week, costEur: d.rhoneMetro.chaseCostEur }, costEur: d.rhoneMetro.chaseCostEur });
    } else {
      actions.push({ kind: 'receiptTiming', params: { counterparty: 'Rhone Metro Authority', amount: d.rhoneMetro.amount, fromWeek: src.rhoneMetro.week, toWeek: d.rhoneMetro.week }, costEur: 0 });
    }
  } else if (d.rhoneMetro.chaseCostEur > 0) {
    actions.push({ kind: 'collectionChase', params: { counterparty: 'Rhone Metro Authority', amount: d.rhoneMetro.amount, fromWeek: src.rhoneMetro.week, toWeek: d.rhoneMetro.week, costEur: d.rhoneMetro.chaseCostEur }, costEur: d.rhoneMetro.chaseCostEur });
  }
  for (const p of d.payrollAdjustments) {
    if (Math.abs(p.amount) > EPS) actions.push({ kind: 'payrollAdjustment', params: { week: p.week, amount: p.amount }, costEur: 0 });
  }
  const edits = Object.keys(d.movementOverrides).length;
  if (edits > 0) actions.push({ kind: 'movementEdit', params: { count: edits }, costEur: 0 });
  return actions;
}

function summarize(weeks: WeekResult[]) {
  let min = weeks[0];
  for (const w of weeks) if (w.closing < min.closing - EPS) min = w;
  const breachWeeks = weeks.filter((w) => w.belowFloor).map((w) => w.week);
  const maxShortfall = breachWeeks.length ? Math.max(...weeks.filter((w) => w.belowFloor).map((w) => -w.headroom)) : 0;
  return { minCash: min.closing, minCashWeek: min.week, breachWeeks, firstBreachWeek: breachWeeks[0] ?? null, maxShortfall };
}

/** Full analysis used by every page (KPIs, chart, table, review panel, AI brief input) */
export function analyzeScenario(drivers: ScenarioDrivers, floor = CASH_FLOOR): ScenarioAnalysis {
  const weeks = calculateWeeks(drivers, floor);
  const s = summarize(weeks);
  const pre = summarize(calculateWeeks(withoutMitigations(drivers), floor));
  const actions = planActions(drivers);
  const interestEur = actions.find((a) => a.kind === 'facilityDraw')?.costEur ?? 0;
  const financingCostEur = actions.reduce((sum, a) => sum + a.costEur, 0);
  return {
    weeks,
    openingCash: OPENING_CASH,
    closingWeek13: weeks[weeks.length - 1].closing,
    minCash: s.minCash,
    minCashWeek: s.minCashWeek,
    breachWeeks: s.breachWeeks,
    firstBreachWeek: s.firstBreachWeek,
    weeksBelowFloor: s.breachWeeks.length,
    maxShortfall: s.maxShortfall,
    requiredDraw: goalSeekFacility(drivers, floor),
    plannedDraw: drivers.facility.amount,
    interestEur,
    financingCostEur,
    actions,
    preMitigation: pre,
    decisionDueWeek: pre.firstBreachWeek !== null ? Math.max(1, pre.firstBreachWeek - DECISION_LEAD_WEEKS) : null,
  };
}
