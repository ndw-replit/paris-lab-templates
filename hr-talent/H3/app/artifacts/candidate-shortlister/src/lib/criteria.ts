import type { CriterionKey } from '@workspace/api-client-react';
import type { Application, Outcome, Stage } from '@/lib/types';

/** Published criteria for "HVAC technician, Lyon". Pure and deterministic. */
export const MIN_YEARS_HVAC = 3;
export const MUST_HAVES: CriterionKey[] = ['years_hvac', 'f_gas_cat1', 'licence_b'];
export const NICE_TO_HAVES: CriterionKey[] = ['br_clearance', 'english'];
export const CONTEXT_ONLY: CriterionKey[] = ['location'];
export const ALL_CRITERIA: CriterionKey[] = [...MUST_HAVES, ...NICE_TO_HAVES, ...CONTEXT_ONLY];

export function criterionKind(key: CriterionKey): 'must' | 'nice' | 'context' {
  if (MUST_HAVES.includes(key)) return 'must';
  if (NICE_TO_HAVES.includes(key)) return 'nice';
  return 'context';
}

export function evaluateCriterion(app: Application, key: CriterionKey): Outcome {
  switch (key) {
    case 'years_hvac':
      return app.yearsHvac >= MIN_YEARS_HVAC ? 'pass' : 'fail';
    case 'f_gas_cat1':
      return app.fGasCat1 ? 'pass' : 'fail';
    case 'licence_b':
      return app.licenceB ? 'pass' : 'fail';
    case 'br_clearance':
      return app.brClearance ? 'pass' : 'fail';
    case 'english':
      // Missing evidence is never treated as absent.
      return app.english == null || app.english === '' ? 'not_provided' : 'pass';
    case 'location':
      return 'info';
  }
}

export interface Evaluation {
  results: Record<CriterionKey, Outcome>;
  mustHavesMet: boolean;
  missedMustHaves: CriterionKey[];
  brMatch: boolean;
}

export function evaluate(app: Application): Evaluation {
  const results = Object.fromEntries(
    ALL_CRITERIA.map((k) => [k, evaluateCriterion(app, k)]),
  ) as Record<CriterionKey, Outcome>;
  const missedMustHaves = MUST_HAVES.filter((k) => results[k] !== 'pass');
  const mustHavesMet = missedMustHaves.length === 0;
  return { results, mustHavesMet, missedMustHaves, brMatch: mustHavesMet && app.brClearance };
}

export function inStage(app: Application, stage: Stage): boolean {
  if (stage === 'received') return true;
  const ev = evaluate(app);
  return stage === 'must_have' ? ev.mustHavesMet : ev.brMatch;
}
