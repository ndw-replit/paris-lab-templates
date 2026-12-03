import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { draftMoveProposal, moveProposalProblems, type DraftMessage } from '../artifacts/api-server/src/lib/move-proposal.ts';
import { OPEN_ROLES, TALENT } from '../artifacts/candidate-shortlister/src/data/seed.ts';
import { proposalBrief, runMatching } from '../artifacts/candidate-shortlister/src/lib/business-rules.ts';
import type { Lang } from '../artifacts/candidate-shortlister/src/lib/types.ts';

const plan = runMatching(OPEN_ROLES, TALENT);
const role = plan.find((item) => item.role.id === 'R-06')!;
const input = { roleId: role.role.id, language: 'en' as const, brief: proposalBrief(role, 'en') };
const acceptable = 'Propose training and redeploying Abdullah Al-Zahrani to R-06 in Saudi Arabia from 1 Apr 2027, subject to approval and manager coordination. His score is 80/100, reflecting timely permanent availability and the H2S certification held. He is available from 1 Mar 2027 and his preferred 28/28 rotation meets the requirement. No language requirement applies. He currently holds Level 1, so Level 2 sign-off must be completed before mobilisation. Releasing and receiving managers should confirm that prerequisite before proceeding.';
assert.deepEqual(moveProposalProblems(acceptable), []);
const rejected = [
  'word '.repeat(121), 'This changes salary.', 'rotationFit', 'languageFit', 'levelGap',
  'train_redeploy', 'home_based', 'shareUntil', 'backfillFrom',
  'Begin on 2027-04-01.', 'Rotation is "28/28".', 'Rotation is \'28/28\'.', 'Fit is true.', '',
  'The move is effective 1 Mar 2027.', 'The move takes effect on 1 Mar 2027.',
  'The move will take effect on 1 Mar 2027.', 'Le mouvement est effectif le 1 mars 2027.',
  'La mobilité est effective dès le 1 mars 2027.', 'Les mouvements sont effectifs.',
  'Les mobilités sont effectives.',
];
for (const text of rejected) assert.ok(moveProposalProblems(text).length > 0, `Expected a validation problem: ${text}`);
assert.deepEqual(moveProposalProblems("Liam O'Brien is available; l’affectation est proposée."), []);
for (const item of plan) {
  for (const lang of ['en', 'fr'] as const) {
    const brief = proposalBrief(item, lang);
    assert.ok(!/_|\b[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*\b|\b\d{4}-\d{2}-\d{2}\b/u.test(brief));
    assert.ok(!/\b(?:true|false|null)\b/u.test(brief));
  }
}
assert.ok(input.brief.includes('1 Mar 2027'));
assert.ok(input.brief.includes('Available from: 1 Mar 2027'));
assert.ok(input.brief.includes('Role start date: 1 Apr 2027'));
assert.ok(input.brief.includes('Mobility preference: Open to permanent moves'));
assert.ok(!input.brief.includes('Permanent move from'));
assert.ok(input.brief.includes('Train & redeploy'));
assert.ok(!input.brief.includes('Mike Brennan'));
assert.ok(proposalBrief(role, 'fr').includes('1 mars 2027'));
assert.ok(proposalBrief(role, 'fr').includes('Disponible à partir du: 1 mars 2027'));
assert.ok(proposalBrief(role, 'fr').includes('Date de début du poste: 1 avr. 2027'));
assert.ok(proposalBrief(role, 'fr').includes('Préférence de mobilité: Ouvert à une mobilité permanente'));
assert.ok(proposalBrief(role, 'fr').includes('Former et redéployer'));
const hire = plan.find((item) => item.role.id === 'R-05')!;
assert.ok(proposalBrief(hire, 'en').includes('Home-based in Norway'));
assert.ok(proposalBrief(hire, 'fr').includes('Basé dans son pays : Norvège'));

let calls = 0;
await draftMoveProposal(input, async () => { calls++; return JSON.stringify({ text: acceptable }); });
assert.equal(calls, 1);
for (const invalid of [...rejected, '{invalid JSON']) {
  calls = 0;
  let retryMessages: readonly DraftMessage[] = [];
  const result = await draftMoveProposal(input, async (messages) => {
    calls++; retryMessages = [...messages];
    return calls === 1 ? invalid === '{invalid JSON' ? invalid : JSON.stringify({ text: invalid }) : JSON.stringify({ text: acceptable });
  });
  assert.equal(calls, 2);
  assert.equal(result.text, acceptable);
  assert.equal(retryMessages.length, 4);
  assert.ok(retryMessages[3].content.includes('What failed:'));
  assert.ok(retryMessages[3].content.includes('70 to 85 words'));
}
calls = 0;
await assert.rejects(draftMoveProposal(input, async () => { calls++; return JSON.stringify({ text: 'rotationFit true' }); }), /after one retry/);
assert.equal(calls, 2);
calls = 0;
await assert.rejects(draftMoveProposal(input, async () => { calls++; throw new Error('Integration unavailable'); }), /Integration unavailable/);
assert.equal(calls, 1);
console.log('Brief, content validation and one-corrective-retry assertions passed.');

if (process.argv.includes('--live')) {
  const jobs = plan.flatMap((item) => (['en', 'fr'] as Lang[]).map((language) => ({
    roleId: item.role.id, language, brief: proposalBrief(item, language),
  })));
  const results: Awaited<ReturnType<typeof draftMoveProposal>>[] = [];
  const failures: { roleId: string; language: Lang; error: string }[] = [];
  let cursor = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (cursor < jobs.length) {
      const job = jobs[cursor++];
      try {
        const result = await draftMoveProposal(job);
        assert.deepEqual(moveProposalProblems(result.text), []);
        results.push(result);
        console.log(`${job.roleId} ${job.language.toUpperCase()}: passed (${result.text.split(/\s+/u).length} words)`);
      } catch (error) {
        failures.push({ roleId: job.roleId, language: job.language, error: error instanceof Error ? error.message : String(error) });
        console.log(`${job.roleId} ${job.language.toUpperCase()}: failed`);
      }
    }
  }));
  results.sort((a, b) => a.roleId.localeCompare(b.roleId) || a.language.localeCompare(b.language));
  const output = '/tmp/slb-move-proposals.json';
  await writeFile(output, JSON.stringify({ results, failures }, null, 2));
  console.log(`Live drafts: ${results.length}/${jobs.length} passed. Results: ${output}`);
  if (failures.length) process.exitCode = 1;
}
