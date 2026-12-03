import assert from 'node:assert/strict';
import { OPEN_ROLES, TALENT, PEOPLE, PERMISSIONS, buildSeedWorkspace } from '../artifacts/candidate-shortlister/src/data/seed.ts';
import { planFigures, runMatching } from '../artifacts/candidate-shortlister/src/lib/business-rules.ts';
import { can, proposalGate } from '../artifacts/candidate-shortlister/src/lib/permissions.ts';

const plan = runMatching(OPEN_ROLES, TALENT);
const figures = planFigures(plan);
assert.deepEqual(figures, { openRoles: 8, internallyFilled: 7, redeploy: 5, share: 1, trainRedeploy: 1, externalHires: 1, hiresAvoided: 6, hiringCostAvoided: 240000, hiringCostAssumption: 40000 });
console.log(`Open roles: ${figures.openRoles}`);
console.log(`Filled internally: ${figures.internallyFilled} (Redeploy ${figures.redeploy}, Share ${figures.share}, Train & redeploy ${figures.trainRedeploy})`);
console.log(`External hires: ${figures.externalHires}`);
console.log(`Hires avoided: ${figures.hiresAvoided}`);
console.log(`Hiring cost avoided: $${figures.hiringCostAvoided.toLocaleString('en-US')} ($${figures.hiringCostAssumption.toLocaleString('en-US')} per hire assumed)`);
const expected = [
  ['R-01', 'redeploy', 'Jake Morrison', 95],
  ['R-03', 'share', 'Emily Chen', 95],
  ['R-06', 'train_redeploy', 'Abdullah Al-Zahrani', 80],
  ['R-02', 'redeploy', 'Hassan Al-Mansoori', 100],
  ['R-05', 'hire', null, null],
  ['R-04', 'redeploy', 'Nur Aisyah Rahman', 100],
  ['R-07', 'redeploy', 'Erik Nilsen', 90],
  ['R-08', 'redeploy', 'Ole Johansen', 95],
];
assert.deepEqual(plan.map((item) => [item.role.id, item.decision, item.selected?.person.name ?? null, item.selected?.score ?? null]), expected);
for (const item of plan) {
  console.log(`${item.role.id} ${item.role.role}, ${item.role.location}, ${item.role.start} -> ${item.decision}: ${item.selected?.person.name ?? 'Hire request'}${item.selected ? ` ${item.selected.score}` : ''}`);
  console.log(`  Ranked: ${item.eligible.map((check) => `${check.person.name} ${check.score}${check.qualified ? '' : ' Gap'}`).join('; ') || 'none'}`);
}
const ranked = (id: string) => plan.find((item) => item.role.id === id)!.eligible.map((c) => [c.person.name, c.score, c.qualified]);
assert.deepEqual(ranked('R-01'), [['Jake Morrison', 95, true], ["Liam O'Brien", 90, true], ['Hassan Al-Mansoori', 90, true], ['Saad Al-Shehri', 80, false]]);
assert.deepEqual(ranked('R-03'), [['Emily Chen', 95, true], ['Carlos Ruiz', 75, false]]);
assert.deepEqual(ranked('R-04'), [['Nur Aisyah Rahman', 100, true], ['Carlos Ruiz', 95, false], ['Lars Eriksen', 80, false]]);
assert.deepEqual(ranked('R-07'), [['Erik Nilsen', 90, true], ['Santiago Herrera', 80, false]]);
assert.deepEqual(ranked('R-08'), [['Ole Johansen', 95, true], ['João Pereira', 75, false]]);
const share = plan.find((item) => item.role.id === 'R-03')!;
assert.equal(share.backfillFrom, '2027-06-01');
console.log(`Share ends: ${share.selected!.person.shareUntil}; backfill needed from ${share.backfillFrom}`);
const training = plan.find((item) => item.role.id === 'R-06')!;
assert.equal(training.selected!.person.level, 1);
assert.equal(training.role.level, 2);
console.log(`R-06: Level ${training.selected!.person.level}, needs Level ${training.role.level} sign-off before ${training.role.start}`);
const hire = plan.find((item) => item.role.id === 'R-05')!;
const ingrid = hire.excluded.find((check) => check.person.id === 'P09')!;
const yousef = hire.excluded.find((check) => check.person.id === 'P10')!;
assert.ok(ingrid.exclusions.includes('home_based'));
assert.ok(yousef.exclusions.includes('late'));
assert.equal(yousef.lateDays, 106);
console.log(`R-05: Ingrid Larsen excluded (home-based in ${ingrid.person.homeCountry}); Yousef Al-Amri excluded (available ${yousef.lateDays} days after start)`);
const carlos = plan.find((item) => item.role.id === 'R-04')!.eligible.find((check) => check.person.id === 'P06')!;
assert.deepEqual(carlos.missingCertifications, ['H2S']);
console.log(`R-04 Carlos Ruiz: ${carlos.score} Gap, missing ${carlos.missingCertifications.join(', ')}`);
const proposals = buildSeedWorkspace().proposals;
assert.equal(proposals['R-01'].status, 'approved');
assert.equal(proposals['R-01'].createdBy, 'priya');
assert.equal(proposals['R-01'].decidedBy, 'marcus');
for (const id of ['R-02', 'R-03']) { assert.equal(proposals[id].status, 'submitted'); assert.equal(proposals[id].createdBy, 'faris'); }
assert.equal(Object.values(proposals).filter((p) => p.status === 'draft').length, 5);
console.log('Proposal seed: R-01 Approved (Priya -> Marcus); R-02/R-03 Submitted by Faris; remaining 5 Draft by Priya');
const [marcus, priya, faris, helena] = PEOPLE;
const saudi = OPEN_ROLES.find((r) => r.id === 'R-02')!;
const argentina = OPEN_ROLES.find((r) => r.id === 'R-07')!;
for (const permission of PERMISSIONS.filter((p) => !['view_records', 'export_audit', 'reset_workspace'].includes(p))) assert.equal(can(helena, permission), false);
assert.equal(proposalGate(marcus, 'approve_proposal', saudi, proposals['R-02']).allowed, true);
assert.equal(proposalGate(marcus, 'approve_proposal', saudi, { ...proposals['R-02'], createdBy: marcus.id }).allowed, false);
assert.equal(proposalGate(marcus, 'approve_proposal', saudi, { ...proposals['R-02'], lastEditedBy: marcus.id }).allowed, false);
assert.equal(proposalGate(faris, 'draft_proposal', argentina, proposals['R-07']).allowed, false);
assert.equal(proposalGate(faris, 'draft_proposal', saudi, { ...proposals['R-02'], status: 'draft' }).allowed, true);
assert.equal(proposalGate(priya, 'submit_proposal', argentina, proposals['R-07']).allowed, true);
assert.equal(proposalGate(priya, 'approve_proposal', saudi, proposals['R-02']).allowed, false);
console.log('Governance rules: read-only editing blocked; maker/last-editor approval blocked; Faris limited to Saudi Arabia; Priya submits; Marcus approves.');
assert.equal(new Set(plan.flatMap((item) => item.selected ? [item.selected.person.id] : [])).size, figures.internallyFilled);
console.log('All PRD figures reconcile.');
