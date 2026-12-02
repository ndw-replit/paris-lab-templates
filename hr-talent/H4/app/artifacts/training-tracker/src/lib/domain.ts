/**
 * Business rules for the tracker. Pure functions only — no React, no storage.
 * UI code must use these helpers instead of re-implementing date maths,
 * alerting, technician matching, requirements, clashes or permissions.
 */
import {
  courseSessions,
  publicHolidays,
  technicians,
  trainingRecords,
  type CourseName,
  type CourseSession,
  type Person,
  type PersonId,
  type RenewalPlan,
  type RoleId,
  type Skill,
  type Technician,
  type TrainingRecord,
} from '@/data/seed';

// ---------------------------------------------------------------------------
// Dates (all dates are YYYY-MM-DD strings, compared in UTC to avoid TZ drift)

export const ALERT_DAYS = 60;

export function toUtc(date: string): number {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

export function addDays(date: string, days: number): string {
  return new Date(toUtc(date) + days * 86_400_000).toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(date: string): number {
  return new Date(toUtc(date)).getUTCDay();
}

/** Monday of the week containing `date`. */
export function startOfWeek(date: string): string {
  const wd = weekday(date);
  return addDays(date, wd === 0 ? -6 : 1 - wd);
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

// ---------------------------------------------------------------------------
// Expiry and alerts

export type AlertStatus = 'expired' | 'alert' | 'clear';

export function daysRemaining(record: TrainingRecord, asOf: string): number {
  return daysBetween(asOf, record.expires);
}

/** 60-day alert: expires within 60 days of the as-of date (inclusive) and not yet expired. */
export function isAlert(record: TrainingRecord, asOf: string, alertDays = ALERT_DAYS): boolean {
  const d = daysRemaining(record, asOf);
  return d >= 0 && d <= alertDays;
}

export function alertStatus(record: TrainingRecord, asOf: string): AlertStatus {
  const d = daysRemaining(record, asOf);
  if (d < 0) return 'expired';
  if (d <= ALERT_DAYS) return 'alert';
  return 'clear';
}

/** Records expiring within `windowDays` of the as-of date (not yet expired). */
export function expiringWithin(records: TrainingRecord[], asOf: string, windowDays: number): TrainingRecord[] {
  return records.filter((r) => {
    const d = daysRemaining(r, asOf);
    return d >= 0 && d <= windowDays;
  });
}

export function expiringInMonth(records: TrainingRecord[], month: string): TrainingRecord[] {
  return records.filter((r) => monthKey(r.expires) === month);
}

export function countByCourse(records: TrainingRecord[]): { course: CourseName; count: number }[] {
  const order: CourseName[] = ['Working at height', 'F-gas renewal', 'First aid', 'Electrical clearance BR'];
  return order
    .map((course) => ({ course, count: records.filter((r) => r.course === course).length }))
    .filter((x) => x.count > 0);
}

/** Weekly (Monday-start) histogram of expiries from the as-of week through the window. */
export function weeklyExpiryHistogram(
  records: TrainingRecord[],
  asOf: string,
  windowDays: number,
): { weekStart: string; weekEnd: string; count: number; recordIds: string[] }[] {
  const first = startOfWeek(asOf);
  const last = addDays(asOf, windowDays);
  const weeks: { weekStart: string; weekEnd: string; count: number; recordIds: string[] }[] = [];
  for (let ws = first; toUtc(ws) <= toUtc(last); ws = addDays(ws, 7)) {
    const we = addDays(ws, 6);
    const inWeek = records.filter((r) => {
      const t = toUtc(r.expires);
      return t >= toUtc(ws) && t <= toUtc(we) && daysRemaining(r, asOf) >= 0;
    });
    weeks.push({ weekStart: ws, weekEnd: we, count: inWeek.length, recordIds: inWeek.map((r) => r.id) });
  }
  return weeks;
}

/** Earliest upcoming expiry date and every record sharing it (in register order). */
export function earliestExpiry(records: TrainingRecord[], asOf: string): { date: string; records: TrainingRecord[] } | null {
  const upcoming = records.filter((r) => daysRemaining(r, asOf) >= 0);
  if (upcoming.length === 0) return null;
  const date = upcoming.map((r) => r.expires).sort()[0];
  return { date, records: upcoming.filter((r) => r.expires === date) };
}

// ---------------------------------------------------------------------------
// Employee ↔ technician linking
//
// Records are linked ONLY on an exact full-name match. Shared first names or
// surnames (e.g. Paul Barbier vs Lucas Barbier, Alice Brun vs Alice Lemaire)
// are NOT matches. Never infer technician coverage from unmatched records.

const normalise = (s: string) => s.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

export type TechnicianLink = { status: 'linked'; technician: Technician } | { status: 'missing' };

export function technicianLinkFor(record: TrainingRecord, techs: Technician[] = technicians): TechnicianLink {
  const match = techs.find((t) => normalise(t.name) === normalise(record.employee));
  return match ? { status: 'linked', technician: match } : { status: 'missing' };
}

export function trainingRecordsFor(tech: Technician, records: TrainingRecord[] = trainingRecords): TrainingRecord[] {
  return records.filter((r) => normalise(r.employee) === normalise(tech.name));
}

// ---------------------------------------------------------------------------
// Skills-to-course requirements policy

export type RequirementBasis =
  | 'skill_required' // HVAC → F-gas, electrical → BR
  | 'duties_not_provided' // height / first aid depend on assigned duties
  | 'not_inferred'; // plumbing: no requirement inferred

export interface CoursePolicy {
  course: CourseName;
  basis: RequirementBasis;
  requiredForSkill: Skill | null;
}

export const coursePolicies: CoursePolicy[] = [
  { course: 'F-gas renewal', basis: 'skill_required', requiredForSkill: 'HVAC' },
  { course: 'Electrical clearance BR', basis: 'skill_required', requiredForSkill: 'electrical' },
  { course: 'Working at height', basis: 'duties_not_provided', requiredForSkill: null },
  { course: 'First aid', basis: 'duties_not_provided', requiredForSkill: null },
];

export interface SkillPolicy {
  skill: Skill;
  requiredCourse: CourseName | null; // null = no requirement inferred
}

export const skillPolicies: SkillPolicy[] = [
  { skill: 'HVAC', requiredCourse: 'F-gas renewal' },
  { skill: 'electrical', requiredCourse: 'Electrical clearance BR' },
  { skill: 'plumbing', requiredCourse: null },
];

export function policyForCourse(course: CourseName): CoursePolicy {
  return coursePolicies.find((p) => p.course === course)!;
}

export function requiredCoursesForTechnician(tech: Technician): CourseName[] {
  return tech.skills
    .map((s) => skillPolicies.find((p) => p.skill === s)?.requiredCourse ?? null)
    .filter((c): c is CourseName => c !== null);
}

export type CoverageStatus = 'compliant' | 'gap' | 'unknown';

/**
 * Coverage for one technician against the retained training register.
 * With no exact-name training record, coverage is Unknown — never Compliant.
 */
export function technicianCoverage(
  tech: Technician,
  asOf: string,
  records: TrainingRecord[] = trainingRecords,
): { status: CoverageStatus; requiredCourses: CourseName[]; matchedRecords: TrainingRecord[] } {
  const requiredCourses = requiredCoursesForTechnician(tech);
  const matchedRecords = trainingRecordsFor(tech, records);
  if (matchedRecords.length === 0) return { status: 'unknown', requiredCourses, matchedRecords };
  const ok = requiredCourses.every((c) =>
    matchedRecords.some((r) => r.course === c && daysRemaining(r, asOf) >= 0),
  );
  return { status: ok ? 'compliant' : 'gap', requiredCourses, matchedRecords };
}

// ---------------------------------------------------------------------------
// Missing evidence (shown in the drawer and sent to the AI brief)

export type MissingEvidenceCode =
  | 'technician_link_missing' // no exact-name technician record in SAP
  | 'skill_requirement_unconfirmed' // F-gas/BR: cannot confirm HVAC/electrical duties without a link
  | 'assigned_duties_not_provided' // height / first aid
  | 'certificate_copy_not_in_record' // training record holds dates only
  | 'proposed_date_missing'
  | 'planning_owner_missing'
  | 'provider_missing';

export function missingEvidence(record: TrainingRecord, plan: RenewalPlan | undefined): MissingEvidenceCode[] {
  const out: MissingEvidenceCode[] = [];
  if (technicianLinkFor(record).status === 'missing') out.push('technician_link_missing');
  const policy = policyForCourse(record.course);
  if (policy.basis === 'skill_required' && technicianLinkFor(record).status === 'missing') {
    out.push('skill_requirement_unconfirmed');
  }
  if (policy.basis === 'duties_not_provided') out.push('assigned_duties_not_provided');
  out.push('certificate_copy_not_in_record');
  if (!plan?.proposedDate) out.push('proposed_date_missing');
  if (!plan?.ownerId) out.push('planning_owner_missing');
  if (!plan?.provider) out.push('provider_missing');
  return out;
}

// ---------------------------------------------------------------------------
// Planner: clashes and dates after expiry

export type PlanIssueCode =
  | 'after_expiry' // proposed course date is later than the expiry date
  | 'non_working_day' // weekend or French public holiday
  | 'session_full' // matching calendar session over capacity once these bookings are added
  | 'no_calendar_session'; // informational: no session for this course on that date

export function sessionFor(course: CourseName, date: string | null, sessions: CourseSession[] = courseSessions): CourseSession | undefined {
  if (!date) return undefined;
  return sessions.find((s) => s.course === course && s.date === date);
}

export function sessionSeatsUsed(session: CourseSession, plans: RenewalPlan[], records: TrainingRecord[] = trainingRecords): number {
  const booked = plans.filter((p) => {
    if (!p.proposedDate || p.status === 'rejected') return false;
    const r = records.find((x) => x.id === p.recordId);
    return r?.course === session.course && p.proposedDate === session.date;
  }).length;
  return session.seatsTaken + booked;
}

export function planIssues(
  plan: RenewalPlan,
  allPlans: RenewalPlan[],
  records: TrainingRecord[] = trainingRecords,
  sessions: CourseSession[] = courseSessions,
): PlanIssueCode[] {
  if (!plan.proposedDate) return [];
  const record = records.find((r) => r.id === plan.recordId);
  if (!record) return [];
  const issues: PlanIssueCode[] = [];
  if (toUtc(plan.proposedDate) > toUtc(record.expires)) issues.push('after_expiry');
  const wd = weekday(plan.proposedDate);
  if (wd === 0 || wd === 6 || publicHolidays.includes(plan.proposedDate)) issues.push('non_working_day');
  const session = sessionFor(record.course, plan.proposedDate, sessions);
  if (session) {
    if (sessionSeatsUsed(session, allPlans, records) > session.capacity) issues.push('session_full');
  } else {
    issues.push('no_calendar_session');
  }
  return issues;
}

/** Days the certificate would lapse before the proposed course (0 if none). */
export function lapseDays(plan: RenewalPlan, record: TrainingRecord): number {
  if (!plan.proposedDate) return 0;
  return Math.max(0, daysBetween(record.expires, plan.proposedDate));
}

/** Clash codes (excludes informational codes). */
export const CLASH_CODES: PlanIssueCode[] = ['non_working_day', 'session_full'];

// ---------------------------------------------------------------------------
// Permissions, workflow and segregation of duties

export type PermissionAction =
  | 'view_register'
  | 'view_evidence'
  | 'view_requirements'
  | 'view_planner'
  | 'view_audit'
  | 'view_admin'
  | 'edit_plan' // draft/edit proposed date, provider, notes
  | 'assign_owner'
  | 'ai_draft'
  | 'submit_plan'
  | 'approve_plan'
  | 'reject_plan'
  | 'export_audit'
  | 'refresh_integration'
  | 'switch_role'
  | 'reset_workspace';

/** 'all' = allowed; 'operational' = only for operational courses; 'none' = not allowed. */
export type PermissionScope = 'all' | 'operational' | 'none';

export const PERMISSION_ACTIONS: PermissionAction[] = [
  'view_register',
  'view_evidence',
  'view_requirements',
  'view_planner',
  'view_audit',
  'view_admin',
  'edit_plan',
  'assign_owner',
  'ai_draft',
  'submit_plan',
  'approve_plan',
  'reject_plan',
  'export_audit',
  'refresh_integration',
  'switch_role',
  'reset_workspace',
];

export const ROLE_ORDER: RoleId[] = ['hr_director', 'training_coordinator', 'field_ops_director', 'internal_audit'];

export const permissionMatrix: Record<RoleId, Record<PermissionAction, PermissionScope>> = {
  hr_director: {
    view_register: 'all', view_evidence: 'all', view_requirements: 'all', view_planner: 'all', view_audit: 'all', view_admin: 'all',
    edit_plan: 'none', assign_owner: 'none', ai_draft: 'none', submit_plan: 'none',
    approve_plan: 'all', reject_plan: 'all',
    export_audit: 'none', refresh_integration: 'all', switch_role: 'all', reset_workspace: 'all',
  },
  training_coordinator: {
    view_register: 'all', view_evidence: 'all', view_requirements: 'all', view_planner: 'all', view_audit: 'all', view_admin: 'all',
    edit_plan: 'all', assign_owner: 'all', ai_draft: 'all', submit_plan: 'all',
    approve_plan: 'none', reject_plan: 'none',
    export_audit: 'none', refresh_integration: 'all', switch_role: 'all', reset_workspace: 'all',
  },
  field_ops_director: {
    view_register: 'all', view_evidence: 'all', view_requirements: 'all', view_planner: 'all', view_audit: 'all', view_admin: 'all',
    edit_plan: 'operational', assign_owner: 'operational', ai_draft: 'operational', submit_plan: 'operational',
    approve_plan: 'none', reject_plan: 'none',
    export_audit: 'none', refresh_integration: 'all', switch_role: 'all', reset_workspace: 'all',
  },
  internal_audit: {
    view_register: 'all', view_evidence: 'all', view_requirements: 'all', view_planner: 'all', view_audit: 'all', view_admin: 'all',
    edit_plan: 'none', assign_owner: 'none', ai_draft: 'none', submit_plan: 'none',
    approve_plan: 'none', reject_plan: 'none',
    export_audit: 'all', refresh_integration: 'none', switch_role: 'all', reset_workspace: 'all',
  },
};

/** Operational courses (field work). First aid plans are managed by the Training Coordinator. */
export const OPERATIONAL_COURSES: CourseName[] = ['Working at height', 'F-gas renewal', 'Electrical clearance BR'];

export function isOperational(course: CourseName): boolean {
  return OPERATIONAL_COURSES.includes(course);
}

/** Reason codes — translate with key `reason.<code>` for tooltips and banners. */
export type BlockReason =
  | 'read_only_role' // Internal Audit: read-only access
  | 'role_cannot_edit'
  | 'role_cannot_approve'
  | 'role_cannot_export'
  | 'role_cannot_refresh'
  | 'operational_only' // Field Ops Director: operational plans only
  | 'locked_submitted' // awaiting approval; cannot be edited
  | 'locked_approved' // approved plans are locked
  | 'not_submitted' // only Submitted plans can be approved/rejected
  | 'not_draft' // only Draft plans can be submitted
  | 'sod_maker' // segregation of duties: creator/last editor cannot approve
  | 'missing_proposed_date'
  | 'missing_owner'
  | 'missing_reason'; // rejection needs a reason

export interface PermissionResult {
  allowed: boolean;
  reasons: BlockReason[];
}

const roleReason = (role: RoleId, fallback: BlockReason): BlockReason =>
  role === 'internal_audit' ? 'read_only_role' : fallback;

/** True if this person created or last edited the plan (segregation of duties). */
export function isMaker(person: Person, plan: RenewalPlan): boolean {
  return plan.createdBy === person.id || plan.lastEditedBy === person.id;
}

export function makerIds(plan: RenewalPlan): PersonId[] {
  return Array.from(new Set([plan.createdBy, plan.lastEditedBy].filter(Boolean) as PersonId[]));
}

/**
 * Check whether `person` may perform `action`, optionally on a specific plan.
 * Use the returned reasons for disabled-button tooltips and on-screen notices.
 */
export function checkPermission(
  person: Person,
  action: PermissionAction,
  plan?: RenewalPlan,
  record?: TrainingRecord,
): PermissionResult {
  const scope = permissionMatrix[person.role][action];
  const reasons: BlockReason[] = [];

  if (scope === 'none') {
    const fallback: BlockReason =
      action === 'approve_plan' || action === 'reject_plan'
        ? 'role_cannot_approve'
        : action === 'export_audit'
          ? 'role_cannot_export'
          : action === 'refresh_integration'
            ? 'role_cannot_refresh'
            : 'role_cannot_edit';
    reasons.push(roleReason(person.role, fallback));
  } else if (scope === 'operational' && record && !isOperational(record.course)) {
    reasons.push('operational_only');
  }

  if (plan) {
    const editing = action === 'edit_plan' || action === 'assign_owner' || action === 'ai_draft';
    if (editing) {
      if (plan.status === 'submitted') reasons.push('locked_submitted');
      if (plan.status === 'approved') reasons.push('locked_approved');
    }
    if (action === 'submit_plan') {
      if (plan.status !== 'draft') reasons.push(plan.status === 'approved' ? 'locked_approved' : plan.status === 'submitted' ? 'locked_submitted' : 'not_draft');
      if (!plan.proposedDate) reasons.push('missing_proposed_date');
      if (!plan.ownerId) reasons.push('missing_owner');
    }
    if (action === 'approve_plan' || action === 'reject_plan') {
      if (plan.status !== 'submitted') reasons.push('not_submitted');
      // Segregation of duties applies to everyone, and is shown even when the role also blocks.
      if (isMaker(person, plan)) reasons.push('sod_maker');
    }
  }

  return { allowed: reasons.length === 0, reasons };
}

// ---------------------------------------------------------------------------
// Lookups

export function recordById(id: string, records: TrainingRecord[] = trainingRecords): TrainingRecord | undefined {
  return records.find((r) => r.id === id);
}

export function planForRecord(recordId: string, plans: RenewalPlan[]): RenewalPlan | undefined {
  return plans.find((p) => p.recordId === recordId);
}
