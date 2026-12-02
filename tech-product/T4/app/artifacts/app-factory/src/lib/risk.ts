import type { RiskBand, RiskFactor, Spreadsheet } from '@/data/types';

/** Points per factor (0–100 in total). */
export const FACTOR_POINTS: Record<RiskFactor, number> = {
  noBackup: 30,
  macros: 20,
  users: 15,
  errors: 15,
  critical: 20,
};
export const USERS_LIMIT = 10;
export const ERRORS_LIMIT = 3;
/** Medium band starts here; the high-risk threshold is editable (default 70). */
export const MEDIUM_FLOOR = 40;

type RiskInput = Pick<Spreadsheet, 'backupOwner' | 'macroKind' | 'users' | 'errors90d' | 'criticality'>;

export function factorHits(s: RiskInput): Record<RiskFactor, boolean> {
  return {
    noBackup: !s.backupOwner,
    macros: s.macroKind !== 'none',
    users: s.users > USERS_LIMIT,
    errors: s.errors90d >= ERRORS_LIMIT,
    critical: s.criticality !== null,
  };
}

export function riskScore(s: RiskInput): number {
  const hits = factorHits(s);
  return (Object.keys(FACTOR_POINTS) as RiskFactor[]).reduce((sum, f) => sum + (hits[f] ? FACTOR_POINTS[f] : 0), 0);
}

export function riskBand(score: number, threshold: number): RiskBand {
  if (score >= threshold) return 'high';
  if (score >= MEDIUM_FLOOR) return 'medium';
  return 'low';
}

export const inUse = (s: Spreadsheet) => s.status !== 'live';
