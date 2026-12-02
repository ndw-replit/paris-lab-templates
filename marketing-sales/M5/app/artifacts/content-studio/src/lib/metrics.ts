import type { Checklist, CriterionKey, WebPage } from './types';

export const CRITERIA: CriterionKey[] = ['title', 'description', 'headings', 'faq', 'links'];
export const POINTS_PER_CRITERION = 20;

/** Editorial score is always derived, never stored. */
export function scoreOf(c: Checklist): number {
  return CRITERIA.filter((k) => c[k]).length * POINTS_PER_CRITERION;
}
export const deltaOf = (p: WebPage) => p.visitsOct - p.visitsSep;
export const deltaPctOf = (p: WebPage) => (p.visitsSep === 0 ? 0 : ((p.visitsOct - p.visitsSep) / p.visitsSep) * 100);
export const visitsLost = (p: WebPage) => Math.max(0, -deltaOf(p));
/** Flagged when the drop exceeds the threshold (percent). */
export const isFlagged = (p: WebPage, threshold: number) => -deltaPctOf(p) > threshold;

export function totals(pages: WebPage[]) {
  const sep = pages.reduce((s, p) => s + p.visitsSep, 0);
  const oct = pages.reduce((s, p) => s + p.visitsOct, 0);
  return { sep, oct, delta: oct - sep, deltaPct: sep ? ((oct - sep) / sep) * 100 : 0 };
}
