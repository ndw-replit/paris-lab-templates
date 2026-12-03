import assert from "node:assert/strict";
import { staffingNeeds, optionRates } from "../artifacts/workforce-dashboard/src/data/seed";
import { brand } from "../artifacts/workforce-dashboard/src/config/brand";
import { countLabel, translations, tpl } from "../artifacts/workforce-dashboard/src/i18n/translations";
import { defaultInputs } from "../lib/api-zod/src/business-rules";
import { buildRecommendationBrief, draftCostRecommendation, validateRecommendation } from "../artifacts/api-server/src/lib/cost-recommendation";

const expected = {
  saudi: { total: 5249700, saving: 992700, selected: [["hire", 3, 1], ["train", 3, 0], ["redeploy", 6, 0]] },
  brazil: { total: 2767000, saving: 401000, selected: [["hire", 3, 1], ["train", 1, 1], ["redeploy", 4, 0]] },
  argentina: { total: 2701500, saving: 538500, selected: [["hire", 11, 1], ["train", 4, 0.5], ["contractor", 5, 0]] },
};
assert.equal(countLabel(1, "month", translations.en), "1 month");
assert.equal(countLabel(2, "month", translations.en), "2 months");
assert.equal(countLabel(1, "month", translations.fr), "1 mois");
assert.equal(countLabel(1, "seat", translations.en), "1 seat");
assert.equal(countLabel(1, "seat", translations.fr), "1 poste");
assert.equal(countLabel(2, "seat", translations.fr), "2 postes");
assert.equal(countLabel(1, "train", translations.en), "1 employee in training");
assert.equal(countLabel(3, "hire", translations.en), "3 local hires");
assert.equal(countLabel(1, "person", translations.en), "1 person");
assert.equal(countLabel(2, "person", translations.en), "2 people");
assert.equal(tpl(translations.en.limits.training_cap, { seats: countLabel(1, "seat", translations.en) }), "Training capacity: 1 seat");
assert.equal(tpl(translations.fr.limits.training_cap, { seats: countLabel(1, "seat", translations.fr) }), "Capacité de formation : 1 poste");

const requests = staffingNeeds.flatMap(need => (["en", "fr"] as const).map(language => ({
  language, companyName: brand.companyName, need,
  rates: optionRates.filter(r => r.needId === need.id), inputs: defaultInputs(need),
})));
for (const request of requests) {
  const brief = buildRecommendationBrief(request);
  const check = expected[request.need.id];
  assert.equal(brief.result.totalCost, check.total);
  assert.equal(brief.result.saving, check.saving);
  assert.deepEqual(brief.facts.selectedOptions.map(o => [o.option, o.seatCount, o.contractorBridgeMonths]), check.selected);
  assert.ok(brief.facts.selectedOptions.every(o => o.seatCount > 0));
  assert.ok(!brief.facts.recommendedMix.includes("0 "));
  const proof = `${brief.facts.totalAssignmentCost} ${brief.facts.saving} ${brief.facts.savingPercent}. ${brief.facts.contractorBridgingSentence} ${brief.facts.closingSentence}`;
  assert.equal(validateRecommendation(proof, brief), true);
  assert.equal(validateRecommendation(proof.replace(brief.facts.contractorBridgingSentence, "No bridging."), brief), false);
  assert.equal(validateRecommendation(proof.replace(brief.facts.closingSentence, "Reported pay/rate inputs differ from these assignment costs."), brief), false);
  if (request.need.id === "brazil") {
    assert.ok(!brief.facts.selectedOptions.some(o => o.option === "contractor"));
    assert.ok(brief.facts.contractorBridgingSentence.includes(request.language === "en" ? "1 month for 1 employee in training" : "1 mois pour 1 salarié en formation"));
    assert.ok(brief.facts.bindingLimitsAndReasons.some(label => label.includes(request.language === "en" ? "1 seat" : "1 poste")));
  }
}
console.log("Plural forms and all six computed briefs passed; only selected options are supplied, with exact seat counts and bridging months.");

async function main() {
  if (!process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || !process.env.AI_INTEGRATIONS_OPENAI_API_KEY) {
    console.log("AI integration is unavailable to this process; deterministic brief checks passed without calling AI.");
    return;
  }
  await Promise.all(requests.map(async request => {
    const draft = await draftCostRecommendation(request);
    assert.equal(validateRecommendation(draft.text, buildRecommendationBrief(request)), true);
    console.log(`\n${request.need.need} [${request.language}] (${draft.text.split(/\s+/).length} words)\n${draft.text}`);
  }));
  console.log("\nAll six live drafts agree with the computed costs, savings, selected-seat counts, bridging months and plain closing sentence.");
}
main().catch(error => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
