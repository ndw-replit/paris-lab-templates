/** All numerical and permission rules: pure functions, shared by every page and the figures check. */
import { cohort, requirements, jobRates, PLAN_START, MOBILIZATION, HORIZON_END, type CohortPerson, type Requirement, type CrewRole, type Person, type RenewalPlan, type RoleId } from '../data/seed';
export function toUtc(date: string): number { return Date.parse(`${date.slice(0, 10)}T00:00:00Z`); }
export function daysBetween(from: string, to: string): number { return Math.round((toUtc(to) - toUtc(from)) / 86400000); }
export function addDays(date: string, days: number): string { return new Date(toUtc(date) + days * 86400000).toISOString().slice(0, 10); }
export function competencyKey(requirement: Requirement): string { return `competency.${requirement.code === 'JOBS' ? `${requirement.role}.` : ''}${requirement.code}`; }
export function filterCohort(role: string, joining: string, status: string): Readiness[] {
  return cohort.map((p) => personReadiness(p)).filter((r) => (role === 'all' || r.person.role === role) && (joining === 'all' || r.person.joiningFrom === joining) && (status === 'all' || r.status === status));
}
export function joiningOptions() { return [...new Set(cohort.map((p) => p.joiningFrom))]; }
export type ClosurePath = 'training' | 'experience' | 'combined';
export type ReadinessStatus = 'mobilization' | 'june' | 'late';
export interface GapLine {
  requirement: Requirement; current: number; gap: number; path: ClosurePath | null;
  courseDays: number; courseCost: number; courseLevels: number; supervisedJobs: number; months: number;
  reason: 'met' | 'certification' | 'course' | 'supervised' | 'combined';
}
export function gapLine(person: CohortPerson, requirement: Requirement, rates = jobRates): GapLine {
  const current = person.current[requirement.code] ?? 0;
  const gap = Math.max(0, requirement.required - current);
  const hasCourse = gap > 0 && requirement.courseDays > 0;
  const courseLevels = hasCourse ? requirement.type === 'certification' ? 1 : Math.min(gap, requirement.courseClosesLevels) : 0;
  const supervisedJobs = requirement.type === 'experience' ? gap : requirement.type === 'skill' ? Math.max(0, gap - courseLevels) * requirement.supervisedJobsPerLevel : 0;
  const path = !gap ? null : hasCourse ? supervisedJobs > 0 ? 'combined' : 'training' : 'experience';
  return { requirement, current, gap, path, courseDays: hasCourse ? requirement.courseDays : 0,
    courseCost: hasCourse ? requirement.courseCost : 0, courseLevels, supervisedJobs,
    months: supervisedJobs / rates[person.role],
    reason: !gap ? 'met' : requirement.type === 'certification' ? 'certification' : path === 'combined' ? 'combined' : path === 'training' ? 'course' : 'supervised' };
}
export interface Readiness {
  person: CohortPerson; lines: GapLine[]; gaps: GapLine[]; courseDays: number; trainingWeeks: number;
  trainingCost: number; experienceMonths: number; experienceDays: number; trainingEnd: string;
  readyDate: string; status: ReadinessStatus; drivingLine: GapLine | null;
}
export function personReadiness(person: CohortPerson, policy = requirements, rates = jobRates): Readiness {
  const lines = policy.filter((r) => r.role === person.role).map((r) => gapLine(person, r, rates));
  const gaps = lines.filter((l) => l.gap > 0);
  const courseDays = gaps.reduce((s, l) => s + l.courseDays, 0);
  const trainingWeeks = Math.ceil(courseDays / 5);
  const trainingCost = gaps.reduce((s, l) => s + l.courseCost, 0);
  const experienceMonths = Math.max(0, ...gaps.map((l) => l.months));
  const experienceDays = Math.ceil(Number((experienceMonths * 30.4).toFixed(6)));
  const trainingEnd = addDays(PLAN_START, trainingWeeks * 7);
  const readyDate = addDays(trainingEnd, experienceDays);
  const status = readyDate <= MOBILIZATION ? 'mobilization' : readyDate <= HORIZON_END ? 'june' : 'late';
  const drivingLine = experienceMonths > 0 ? gaps.find((g) => g.months === experienceMonths)! : null;
  return { person, lines, gaps, courseDays, trainingWeeks, trainingCost, experienceMonths, experienceDays, trainingEnd, readyDate, status, drivingLine };
}
export function cohortSummary(people: CohortPerson[] = cohort) {
  const readiness = people.map((p) => personReadiness(p));
  return {
    readiness, count: people.length,
    mobilization: readiness.filter((r) => r.status === 'mobilization').length,
    june: readiness.filter((r) => r.status === 'june').length,
    late: readiness.filter((r) => r.status === 'late').length,
    trainingCost: readiness.reduce((s, r) => s + r.trainingCost, 0),
    gaps: readiness.reduce((s, r) => s + r.gaps.length, 0),
    paths: Object.fromEntries((['training', 'experience', 'combined'] as const).map((p) => [p, readiness.reduce((s, r) => s + r.gaps.filter((g) => g.path === p).length, 0)])) as Record<ClosurePath, number>,
  };
}
export function groupSummary(role: CrewRole) {
  const summary = cohortSummary(cohort.filter((p) => p.role === role));
  return { ...summary, readyDate: summary.readiness.reduce((max, r) => r.readyDate > max ? r.readyDate : max, PLAN_START) };
}
export function timelineGeometry(readiness: Readiness) {
  const total = Math.max(daysBetween(PLAN_START, HORIZON_END), daysBetween(PLAN_START, cohortSummary().readiness.reduce((max, r) => r.readyDate > max ? r.readyDate : max, HORIZON_END)));
  const pct = (days: number) => days / total * 100;
  return { training: pct(readiness.trainingWeeks * 7), experience: pct(readiness.experienceDays),
    mobilization: pct(daysBetween(PLAN_START, MOBILIZATION)), horizon: pct(daysBetween(PLAN_START, HORIZON_END)),
    ready: pct(daysBetween(PLAN_START, readiness.readyDate)) };
}
export type PermissionAction = 'view_register' | 'view_requirements' | 'view_planner' | 'view_audit' | 'view_admin' | 'edit_plan' | 'ai_draft' | 'submit_plan' | 'approve_plan' | 'reject_plan' | 'export_audit' | 'refresh_integration' | 'switch_role' | 'reset_workspace';
export type PermissionScope = 'all' | 'operational' | 'none';
export const PERMISSION_ACTIONS: PermissionAction[] = ['view_register', 'view_requirements', 'view_planner', 'view_audit', 'view_admin', 'edit_plan', 'ai_draft', 'submit_plan', 'approve_plan', 'reject_plan', 'export_audit', 'refresh_integration', 'switch_role', 'reset_workspace'];
export const ROLE_ORDER: RoleId[] = ['hr_director', 'training_coordinator', 'field_ops_director', 'internal_audit'];
const base = { view_register: 'all', view_requirements: 'all', view_planner: 'all', view_audit: 'all', view_admin: 'all', switch_role: 'all', reset_workspace: 'all' } as const;
export const permissionMatrix: Record<RoleId, Record<PermissionAction, PermissionScope>> = {
  hr_director: { ...base, edit_plan: 'none', ai_draft: 'none', submit_plan: 'none', approve_plan: 'all', reject_plan: 'all', export_audit: 'none', refresh_integration: 'all' },
  training_coordinator: { ...base, edit_plan: 'all', ai_draft: 'all', submit_plan: 'all', approve_plan: 'none', reject_plan: 'none', export_audit: 'none', refresh_integration: 'all' },
  field_ops_director: { ...base, edit_plan: 'operational', ai_draft: 'operational', submit_plan: 'operational', approve_plan: 'none', reject_plan: 'none', export_audit: 'none', refresh_integration: 'all' },
  internal_audit: { ...base, edit_plan: 'none', ai_draft: 'none', submit_plan: 'none', approve_plan: 'none', reject_plan: 'none', export_audit: 'all', refresh_integration: 'none' },
};
export type BlockReason = 'read_only_role' | 'role_cannot_edit' | 'role_cannot_approve' | 'role_cannot_export' | 'role_cannot_refresh' | 'operational_only' | 'locked_submitted' | 'locked_approved' | 'not_submitted' | 'not_draft' | 'sod_maker' | 'missing_reason';
export interface PermissionResult { allowed: boolean; reasons: BlockReason[] }
export function isMaker(person: Person, plan: RenewalPlan): boolean { return plan.createdBy === person.id || plan.lastEditedBy === person.id; }
export function checkPermission(person: Person, action: PermissionAction, plan?: RenewalPlan): PermissionResult {
  const reasons: BlockReason[] = [];
  const scope = permissionMatrix[person.role][action];
  if (scope === 'none') reasons.push(person.role === 'internal_audit' ? 'read_only_role' : action === 'approve_plan' || action === 'reject_plan' ? 'role_cannot_approve' : action === 'export_audit' ? 'role_cannot_export' : action === 'refresh_integration' ? 'role_cannot_refresh' : 'role_cannot_edit');
  if (scope === 'operational' && plan?.recordId === 'FS') reasons.push('operational_only');
  if (plan) {
    if (action === 'edit_plan' || action === 'ai_draft') {
      if (plan.status === 'submitted') reasons.push('locked_submitted');
      if (plan.status === 'approved') reasons.push('locked_approved');
    }
    if (action === 'submit_plan' && plan.status !== 'draft') reasons.push('not_draft');
    if (action === 'approve_plan' || action === 'reject_plan') {
      if (plan.status !== 'submitted') reasons.push('not_submitted');
      if (isMaker(person, plan)) reasons.push('sod_maker');
    }
  }
  return { allowed: reasons.length === 0, reasons };
}
