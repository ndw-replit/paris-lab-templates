import { PEOPLE } from '@/data/seed';
import type { AppState, Lang, RebuildRequest, RiskBand, Spreadsheet } from '@/data/types';
import type { Translations } from '@/i18n/translations';
import { fmtDate } from '@/lib/format';
import { inUse, riskBand, riskScore } from '@/lib/risk';

export interface SheetRow extends Spreadsheet {
  score: number;
  band: RiskBand;
  request: RebuildRequest | undefined;
}

export function sheetRows(state: AppState): SheetRow[] {
  return state.sheets.map((s) => {
    const score = riskScore(s);
    return { ...s, score, band: riskBand(score, state.threshold), request: state.requests.find((r) => r.sheetId === s.id) };
  });
}

export function inUseRows(state: AppState): SheetRow[] {
  return sheetRows(state).filter(inUse);
}

export function liveApps(state: AppState) {
  return state.sheets.filter((s) => s.status === 'live' && s.liveApp).map((s) => ({ sheet: s, app: s.liveApp! }));
}

export function hoursFreed(state: AppState): { freed: number; before: number; after: number } {
  const apps = liveApps(state);
  const before = apps.reduce((n, a) => n + a.app.hoursBefore, 0);
  const after = apps.reduce((n, a) => n + a.app.hoursAfter, 0);
  return { freed: before - after, before, after };
}

/** Extra hours a month if every submitted or approved (not yet live) request meets its target. */
export function projectedExtra(state: AppState): number {
  return state.requests
    .filter((r) => (r.status === 'submitted' || r.status === 'approved') && !r.liveDate)
    .reduce((n, r) => n + Math.max(0, r.hoursBefore - r.hoursTarget), 0);
}

const approverName = () => {
  const p = PEOPLE.find((x) => x.role === 'it_director')!;
  return `${p.firstName} ${p.lastName}`;
};
export const APPROVER_NAME = approverName();

export function nextAction(row: SheetRow, t: Translations, lang: Lang): string {
  const r = row.request;
  if (row.status === 'live') return t.nextAction.measure;
  if (!r) return t.nextAction.start_request;
  switch (r.status) {
    case 'draft':
      if (!r.spec) return t.nextAction.complete_spec;
      if (!r.backupOwner) return t.nextAction.name_backup;
      return t.nextAction.submit;
    case 'rejected':
      return t.nextAction.resubmit;
    case 'submitted':
      return t.nextAction.await(APPROVER_NAME);
    case 'approved':
      return r.plannedLive ? t.nextAction.build(fmtDate(r.plannedLive, lang)) : t.nextAction.build_unplanned;
  }
}
