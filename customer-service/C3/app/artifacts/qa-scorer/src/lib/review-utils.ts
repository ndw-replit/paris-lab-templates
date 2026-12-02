import { CRITERIA, type CriterionKey, type Review, type Scores } from '@/data/seed';
import type { TKey } from '@/i18n/translations';

/** Today is Friday 27 November 2026, with the real current time of day. */
export function now(): Date {
  const d = new Date();
  return new Date(2026, 10, 27, d.getHours(), d.getMinutes(), d.getSeconds());
}
export const nowIso = () => {
  const d = now();
  const p = (n: number) => String(n).padStart(2, '0');
  return `2026-11-27T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

export const totalOf = (s: Scores): number | null => {
  const vals = CRITERIA.map((c) => s[c].score);
  if (vals.every((v) => v == null)) return null;
  return vals.reduce<number>((a, v) => a + (v ?? 0), 0);
};
export const fullyScored = (s: Scores) => CRITERIA.every((c) => s[c].score != null);

export interface MissingItem {
  key: TKey;
  criterion?: CriterionKey;
}
export function missingForSubmit(s: Scores, note: string): MissingItem[] {
  const out: MissingItem[] = [];
  for (const c of CRITERIA) {
    const x = s[c];
    if (x.score == null || !Number.isInteger(x.score) || x.score < 1 || x.score > 5) out.push({ key: 'chk_score', criterion: c });
    if (!x.rationale.trim()) out.push({ key: 'chk_rationale', criterion: c });
    const hasEvidence = x.evidenceMissing ? x.missingStatement.trim().length > 0 : x.quote.trim().length > 0;
    if (!hasEvidence) out.push({ key: 'chk_evidence', criterion: c });
  }
  if (!note.trim()) out.push({ key: 'chk_note' });
  return out;
}

export const weakOn = (r: Review, c: CriterionKey) =>
  r.flags.includes(c) || (r.scores[c].score != null && (r.scores[c].score as number) <= 3);
