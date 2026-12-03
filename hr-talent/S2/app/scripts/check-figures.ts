import assert from 'node:assert/strict';
import { cohort, people, renewalPlans } from '../artifacts/training-tracker/src/data/seed';
import { cohortSummary, personReadiness, checkPermission, isMaker } from '../artifacts/training-tracker/src/lib/domain';

const summary = cohortSummary();
assert.deepEqual([summary.mobilization, summary.june, summary.late, summary.trainingCost, summary.gaps, summary.paths.training, summary.paths.experience, summary.paths.combined], [10, 1, 1, 48600, 45, 28, 11, 6]);
console.log(`Ready for mobilization: ${summary.mobilization} of ${summary.count}`);
console.log(`Ready by 30 Jun: ${summary.june}`);
console.log(`Not ready by 30 Jun: ${summary.late}`);
console.log(`Training spend: $${summary.trainingCost.toLocaleString('en-US')}`);
console.log(`Gaps: ${summary.gaps} = ${summary.paths.training} Training / ${summary.paths.experience} Experience / ${summary.paths.combined} Training + experience`);
const expected: [number, number, number, number, string][] = [
  [2, 1, 600, 0.5, '2027-01-27'], [13, 3, 7450, 0, '2027-01-25'],
  [18, 4, 9850, 6, '2027-08-03'], [2, 1, 600, 2, '2027-03-13'],
  [2, 1, 600, 0, '2027-01-11'], [11, 3, 6150, 1.2, '2027-03-03'],
  [14, 3, 7350, 2.4, '2027-04-08'], [5, 1, 1800, 0, '2027-01-11'],
  [14, 3, 4650, 1.875, '2027-03-23'], [4, 1, 1000, 0, '2027-01-11'],
  [11, 3, 3900, 1.25, '2027-03-04'], [14, 3, 4650, 1.875, '2027-03-23'],
];
for (const [index, person] of cohort.entries()) {
  const r = personReadiness(person);
  assert.deepEqual([r.courseDays, r.trainingWeeks, r.trainingCost, r.experienceMonths, r.readyDate], expected[index]);
  console.log(`${person.name}: ${r.courseDays} days / ${r.trainingWeeks} weeks / $${r.trainingCost.toLocaleString('en-US')} / ${r.experienceMonths} months → ${r.readyDate} [${r.status}]`);
}
for (const [id, code, jobs] of [['P03', 'RSS', 24], ['P07', 'RTQC', 12]] as const) {
  const r = personReadiness(cohort.find((p) => p.id === id)!);
  const line = r.gaps.find((g) => g.requirement.code === code)!;
  assert.equal(line.supervisedJobs, jobs);
  console.log(`${r.person.name}: ${code} ${line.current} → ${line.requirement.required}, ${line.supervisedJobs} supervised jobs; date-setting line ${r.drivingLine?.requirement.code}`);
}
const readonly = people.find((p) => p.role === 'internal_audit')!;
for (const plan of renewalPlans) {
  for (const action of ['edit_plan', 'submit_plan', 'approve_plan'] as const) assert.equal(checkPermission(readonly, action, plan).allowed, false);
}
const approver = people.find((p) => p.role === 'hr_director')!;
const own = { ...renewalPlans[0], status: 'submitted' as const, createdBy: approver.id };
assert.equal(isMaker(approver, own), true);
assert.equal(checkPermission(approver, 'approve_plan', own).allowed, false);
const lastEdited = { ...renewalPlans[0], status: 'submitted' as const, lastEditedBy: approver.id };
assert.equal(checkPermission(approver, 'approve_plan', lastEdited).allowed, false);
const majed = people.find((p) => p.role === 'field_ops_director')!;
assert.equal(checkPermission(majed, 'edit_plan', { ...renewalPlans[2], status: 'draft' }).allowed, false);
assert.equal(checkPermission(majed, 'edit_plan', renewalPlans[1]).allowed, true);
console.log('Read-only edit/submit/approve: blocked; creator and last-editor approval: blocked; Majed DD/MWD scope: passed.');
console.log('All PRD figures match exactly.');
