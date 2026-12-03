import assert from "node:assert/strict";
import { staffingNeeds, optionRates, people, seedDecisions } from "../artifacts/workforce-dashboard/src/data/seed";
import { can, canDecision } from "../artifacts/workforce-dashboard/src/lib/permissions";
import { countLabel, translations } from "../artifacts/workforce-dashboard/src/i18n/translations";
import { defaultInputs, optimise, portfolio } from "../lib/api-zod/src/business-rules";
const usd = (n: number | null) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n ?? 0);
const pct = (n: number | null) => `${((n ?? 0) * 100).toFixed(1)}%`;
const expected = [
  { perSeat: [399900, 390000, 480000, 520200], mix: { hire: 3, train: 3, redeploy: 6, contractor: 0 }, total: 5249700, all: 6242400, saving: 992700 },
  { perSeat: [319000, 310000, 375000, 396000], mix: { hire: 3, train: 1, redeploy: 4, contractor: 0 }, total: 2767000, all: 3168000, saving: 401000 },
  { perSeat: [126500, 125000, 188000, 162000], mix: { hire: 11, train: 4, redeploy: 0, contractor: 5 }, total: 2701500, all: 3240000, saving: 538500 },
];
const expectedBridges = [[1, 0, 0, 0], [1, 1, 0, 0], [1, 0.5, 0, 0]];
staffingNeeds.forEach((need, i) => {
  const result = optimise(need, optionRates);
  assert.deepEqual(result.options.map(o => o.costPerSeat), expected[i].perSeat);
  assert.deepEqual(result.options.map(o => o.bridgeMonths), expectedBridges[i]);
  assert.deepEqual(result.mix, expected[i].mix);
  assert.equal(result.totalCost, expected[i].total); assert.equal(result.allContractor, expected[i].all); assert.equal(result.saving, expected[i].saving);
  console.log(need.need);
  for (const o of result.options) console.log(`  ${o.option}: ${usd(o.costPerSeat)} per seat; ${countLabel(o.bridgeMonths, "bridgedMonth", translations.en)}`);
  console.log(`  Limits: local ${result.limits.localMin}–${result.limits.localMax}; contractor ≤ ${result.limits.contractorMax}; train ≤ ${result.limits.trainMax}`);
  console.log(`  Mix: ${JSON.stringify(result.mix)}; total ${usd(result.totalCost)}; ${usd(result.costPerSeatMonth)} per seat-month`);
  console.log(`  All contractor ${usd(result.allContractor)}; saving ${usd(result.saving)} (${pct(result.savingPct)}); all redeploy ${usd(result.allRedeploy)}`);
});
const total = portfolio(staffingNeeds, optionRates);
assert.equal(total.recommended, 10718200); assert.equal(total.allContractor, 12650400); assert.equal(total.saving, 1932200);
console.log(`Portfolio: recommended ${usd(total.recommended)}; all contractor ${usd(total.allContractor)}; saving ${usd(total.saving)} (${pct(total.savingPct)})`);
const saudi = staffingNeeds[0];
const short = optimise(saudi, optionRates, { ...defaultInputs(saudi), durationMonths: 6 });
assert.deepEqual(short.mix, { hire: 1, train: 3, redeploy: 8, contractor: 0 }); assert.equal(short.totalCost, 1965900); assert.equal(short.allContractor, 2080800);
console.log(`Saudi duration 6: ${JSON.stringify(short.mix)}; total ${usd(short.totalCost)}; all contractor ${usd(short.allContractor)}`);
const immediate = optimise(saudi, optionRates, { ...defaultInputs(saudi), startsInMonths: 0 });
assert.deepEqual(immediate.options.slice(0, 3).map(o => o.costPerSeat), [429600, 416700, 484350]); assert.equal(immediate.totalCost, 5445000); assert.deepEqual(immediate.mix, expected[0].mix);
console.log(`Saudi starts in 0: Hire ${usd(immediate.options[0].costPerSeat)}; Train ${usd(immediate.options[1].costPerSeat)}; Redeploy ${usd(immediate.options[2].costPerSeat)}; same mix ${JSON.stringify(immediate.mix)}; total ${usd(immediate.totalCost)}`);
const impossible = optimise(saudi, optionRates, { ...defaultInputs(saudi), inCountryMin: 0.6 });
assert.equal(impossible.feasible, false); assert.equal(impossible.limits.localMin, 8); assert.equal(impossible.limits.localMax, 6);
console.log(`Saudi in-country 60%: No mix meets these limits; ${impossible.limits.localMin} local seats needed, senior cover allows ${impossible.limits.localMax}`);
const finance = people.find(p => p.id === "elena")!;
for (const action of ["adjust_sliders", "draft_decision", "submit_decision", "approve_decision"] as const) assert.equal(can(finance, action, { scope: "saudi" }).allowed, false);
assert.equal(can(finance, "export_audit").allowed, true);
const operations = people.find(p => p.id === "faris")!;
assert.equal(can(operations, "draft_decision", { scope: "saudi" }).allowed, true);
assert.equal(can(operations, "draft_decision", { scope: "brazil" }).allowed, false);
const approver = people.find(p => p.id === "nadia")!;
const submitted = seedDecisions.find(d => d.needId === "saudi")!;
assert.equal(canDecision(approver, "approve", submitted).allowed, true);
assert.equal(canDecision(operations, "approve", submitted).reasonKey, "sod");
assert.equal(canDecision(approver, "approve", { ...submitted, createdBy: "nadia" }).reasonKey, "sod");
assert.equal(canDecision(approver, "approve", { ...submitted, lastEditedBy: "nadia" }).reasonKey, "sod");
console.log("Role grants, Saudi-only write scope and maker/last-editor segregation checks passed.");
console.log("All exact PRD figure checks passed.");
