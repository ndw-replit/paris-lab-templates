import type { Job, Pack, Person, Rate, Role, State } from './types';
import { isException, isLockedStatus, jobTotal, packJobs } from './costing';
import type { TKey } from '@/i18n/translations';

export type Capability =
  | 'viewAll' | 'createJobs' | 'editAnyDraft' | 'editOwnSiteDraft' | 'changeRate' | 'saveVersion'
  | 'editExplanations' | 'aiDraft' | 'submitPack' | 'approvePack' | 'editRates' | 'editMapping'
  | 'addSite' | 'exportAccounting' | 'recordRenewal' | 'exportAudit' | 'refreshIntegrations' | 'switchRole';
export type Grant = 'all' | 'own' | 'sod' | 'none';
export const ROLES: Role[] = ['cfo', 'controller', 'fieldOps', 'audit'];

const g = (cfo: Grant, controller: Grant, fieldOps: Grant, audit: Grant): Record<Role, Grant> => ({ cfo, controller, fieldOps, audit });
export const MATRIX: Record<Capability, Record<Role, Grant>> = {
  viewAll: g('all', 'all', 'all', 'all'),
  createJobs: g('none', 'all', 'none', 'none'),
  editAnyDraft: g('none', 'all', 'none', 'none'),
  editOwnSiteDraft: g('none', 'none', 'own', 'none'),
  changeRate: g('none', 'all', 'none', 'none'),
  saveVersion: g('none', 'all', 'own', 'none'),
  editExplanations: g('none', 'all', 'own', 'none'),
  aiDraft: g('none', 'all', 'own', 'none'),
  submitPack: g('none', 'all', 'own', 'none'),
  approvePack: g('sod', 'none', 'none', 'none'),
  editRates: g('none', 'all', 'none', 'none'),
  editMapping: g('none', 'all', 'none', 'none'),
  addSite: g('none', 'all', 'none', 'none'),
  exportAccounting: g('none', 'all', 'none', 'all'),
  recordRenewal: g('all', 'none', 'none', 'none'),
  exportAudit: g('none', 'none', 'none', 'all'),
  refreshIntegrations: g('none', 'all', 'none', 'none'),
  switchRole: g('all', 'all', 'all', 'all'),
};
export const CAPABILITIES = Object.keys(MATRIX) as Capability[];

export interface Check { ok: boolean; reason?: TKey }
const OK: Check = { ok: true };
const no = (reason: TKey): Check => ({ ok: false, reason });
export const fullName = (p: Person) => `${p.firstName} ${p.lastName}`;

/** Can the person edit content (inputs/explanations/notes) belonging to a site's pack? */
export function canEditSite(p: Person, site: string, status?: Pack['status']): Check {
  if (p.role === 'cfo' || p.role === 'audit') return no('reason.readOnlyRole');
  if (status === 'submitted') return no('reason.lockedSubmitted');
  if (status === 'approved') return no('reason.lockedApproved');
  if (p.role === 'fieldOps' && p.site !== site) return no('reason.ownSiteOnly');
  return OK;
}
export const canCreateJob = (p: Person): Check => (p.role === 'controller' ? OK : no('reason.createControllerOnly'));
export const canEditJob = (p: Person, job: Job, pack?: Pack) => canEditSite(p, job.site, pack?.status);
export function canChangeJobRate(p: Person, job: Job, pack?: Pack): Check {
  const base = canEditJob(p, job, pack);
  if (!base.ok) return base;
  return p.role === 'controller' ? OK : no('reason.rateControllerOnly');
}
export function canSubmitPack(p: Person, pack: Pack | undefined, state: State): Check {
  if (!pack) return no('reason.noJobs');
  const base = canEditSite(p, pack.site, pack.status);
  if (!base.ok) return base;
  const jobs = packJobs(state.jobs, pack);
  if (!jobs.length) return no('reason.noJobs');
  const missing = jobs.filter((j) => isException(jobTotal(j), j.workbookTotal, state.tolerance) && !j.explanation.trim());
  if (missing.length) return no('reason.missingExplanations');
  if (!pack.note.trim()) return no('reason.missingNote');
  return OK;
}
/** SoD is checked first so a maker always sees the SoD reason. */
export function canApprovePack(p: Person, pack: Pack): Check {
  const name = fullName(p);
  if (pack.createdBy === name || pack.lastEditedBy === name) return no('reason.sod');
  if (p.role !== 'cfo') return no('reason.approveCfoOnly');
  if (pack.status !== 'submitted') return no('reason.notSubmitted');
  return OK;
}
export const isSodBlocked = (p: Person, pack: Pack) => pack.createdBy === fullName(p) || pack.lastEditedBy === fullName(p);
export function eligibleApprovers(people: Person[], pack: Pack) {
  return people.filter((x) => x.role === 'cfo' && !isSodBlocked(x, pack));
}
export const canEditRates = (p: Person): Check => (p.role === 'controller' ? OK : no('reason.ratesControllerOnly'));
export function canEditRate(p: Person, rate: Rate, today: string): Check {
  const base = canEditRates(p);
  if (!base.ok) return base;
  return rate.effectiveDate > today ? OK : no('reason.rateNotFuture');
}
export const canEditMapping = (p: Person): Check => (p.role === 'controller' ? OK : no('reason.mappingControllerOnly'));
export const canAddSite = (p: Person): Check => (p.role === 'controller' ? OK : no('reason.siteControllerOnly'));
export function canExportAccounting(p: Person, pack?: Pack): Check {
  if (p.role !== 'controller' && p.role !== 'audit') return no('reason.exportRole');
  if (!pack || pack.status !== 'approved') return no('reason.exportApprovedOnly');
  return OK;
}
export const canRecordRenewal = (p: Person): Check => (p.role === 'cfo' ? OK : no('reason.renewalCfoOnly'));
export const canExportAudit = (p: Person): Check => (p.role === 'audit' ? OK : no('reason.auditExportOnly'));
export const canRefreshIntegrations = (p: Person): Check => (p.role === 'controller' ? OK : no('reason.refreshControllerOnly'));
export { isLockedStatus };
