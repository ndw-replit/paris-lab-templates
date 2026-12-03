/** Typed source records from the competency requirements, job rates and HR cohort CSVs. */
export type CrewRole = 'DD' | 'MWD' | 'FS';
export type CompetencyType = 'certification' | 'skill' | 'experience';
export interface Requirement {
  role: CrewRole; code: string; competency: string; type: CompetencyType; required: number;
  courseDays: number; courseCost: number; courseClosesLevels: number; supervisedJobsPerLevel: number;
}
const row = (role: CrewRole, code: string, competency: string, type: CompetencyType, required: number, courseDays = 0, courseCost = 0, courseClosesLevels = 0, supervisedJobsPerLevel = 0): Requirement =>
  ({ role, code, competency, type, required, courseDays, courseCost, courseClosesLevels, supervisedJobsPerLevel });
export const requirements: Requirement[] = [
  row('DD', 'H2S', 'H2S safety', 'certification', 1, 1, 350),
  row('DD', 'IND', 'Saudi Arabia site induction', 'certification', 1, 2, 600),
  row('DD', 'IWCF', 'IWCF well control', 'certification', 1, 5, 2400),
  row('DD', 'DIRPLAN', 'Directional well planning', 'skill', 3, 10, 6500, 1, 8),
  row('DD', 'RSS', 'Rotary steerable operation', 'skill', 3, 0, 0, 0, 8),
  row('DD', 'RUNS', 'Runs as lead directional driller', 'experience', 6),
  row('MWD', 'H2S', 'H2S safety', 'certification', 1, 1, 350),
  row('MWD', 'IND', 'Saudi Arabia site induction', 'certification', 1, 2, 600),
  row('MWD', 'RAD', 'Radiation safety', 'certification', 1, 3, 1200),
  row('MWD', 'TOOL', 'MWD/LWD tool operation', 'skill', 3, 8, 5200, 1, 8),
  row('MWD', 'RTQC', 'Real-time data quality control', 'skill', 2, 0, 0, 0, 6),
  row('MWD', 'JOBS', 'Jobs as lead MWD/LWD engineer', 'experience', 10),
  row('FS', 'H2S', 'H2S safety', 'certification', 1, 1, 350),
  row('FS', 'IND', 'Saudi Arabia site induction', 'certification', 1, 2, 600),
  row('FS', 'DRIVE', 'Desert driving', 'certification', 1, 2, 400),
  row('FS', 'RIGUP', 'Rig-up and pressure testing', 'skill', 2, 5, 1800, 1, 10),
  row('FS', 'PUMP', 'Pumping operations', 'skill', 2, 4, 1500, 1, 10),
  row('FS', 'JOBS', 'Field jobs completed', 'experience', 15),
];
export const crewRoles: CrewRole[] = ['DD', 'MWD', 'FS'];
export const jobRates: Record<CrewRole, number> = { DD: 4, MWD: 5, FS: 8 };
export type JoiningFrom = 'uae' | 'argentina' | 'graduate' | 'experienced' | 'malaysia' | 'brazil' | 'us_permian';
export interface CohortPerson { id: string; name: string; role: CrewRole; joiningFrom: JoiningFrom; current: Record<string, number> }
export const cohort: CohortPerson[] = [
  { id: 'P01', name: 'Omar Al-Harbi', role: 'DD', joiningFrom: 'uae', current: { H2S: 1, IND: 0, IWCF: 1, DIRPLAN: 3, RSS: 3, RUNS: 4 } },
  { id: 'P02', name: 'Lucía Fernández', role: 'DD', joiningFrom: 'argentina', current: { H2S: 0, IND: 0, IWCF: 1, DIRPLAN: 2, RSS: 3, RUNS: 6 } },
  { id: 'P03', name: 'Faisal Al-Qahtani', role: 'DD', joiningFrom: 'graduate', current: { H2S: 0, IND: 0, IWCF: 0, DIRPLAN: 1, RSS: 0, RUNS: 0 } },
  { id: 'P04', name: 'Daniel Okafor', role: 'DD', joiningFrom: 'experienced', current: { H2S: 1, IND: 0, IWCF: 1, DIRPLAN: 3, RSS: 2, RUNS: 3 } },
  { id: 'P05', name: 'Aisha Rahman', role: 'MWD', joiningFrom: 'malaysia', current: { H2S: 1, IND: 0, RAD: 1, TOOL: 3, RTQC: 2, JOBS: 14 } },
  { id: 'P06', name: 'Mateus Silva', role: 'MWD', joiningFrom: 'brazil', current: { H2S: 0, IND: 0, RAD: 1, TOOL: 2, RTQC: 1, JOBS: 10 } },
  { id: 'P07', name: 'Noura Al-Dossary', role: 'MWD', joiningFrom: 'graduate', current: { H2S: 0, IND: 0, RAD: 0, TOOL: 1, RTQC: 0, JOBS: 0 } },
  { id: 'P08', name: 'Ivan Petrov', role: 'MWD', joiningFrom: 'experienced', current: { H2S: 1, IND: 0, RAD: 0, TOOL: 3, RTQC: 3, JOBS: 40 } },
  { id: 'P09', name: 'Khalid Al-Mutairi', role: 'FS', joiningFrom: 'graduate', current: { H2S: 0, IND: 0, DRIVE: 0, RIGUP: 0, PUMP: 1, JOBS: 0 } },
  { id: 'P10', name: 'Grace Mensah', role: 'FS', joiningFrom: 'us_permian', current: { H2S: 1, IND: 0, DRIVE: 0, RIGUP: 2, PUMP: 2, JOBS: 30 } },
  { id: 'P11', name: 'Tariq Hassan', role: 'FS', joiningFrom: 'experienced', current: { H2S: 1, IND: 0, DRIVE: 1, RIGUP: 1, PUMP: 0, JOBS: 5 } },
  { id: 'P12', name: 'Yusuf Al-Ghamdi', role: 'FS', joiningFrom: 'graduate', current: { H2S: 0, IND: 0, DRIVE: 0, RIGUP: 0, PUMP: 0, JOBS: 0 } },
];
export const AS_OF_DEFAULT = '2026-12-03';
export const PLAN_START = '2027-01-04';
export const MOBILIZATION = '2027-04-01';
export const HORIZON_END = '2027-06-30';
export type RoleId = 'hr_director' | 'training_coordinator' | 'field_ops_director' | 'internal_audit';
export type PersonId = 'claire-dubois' | 'hamza-qureshi' | 'majed-al-shammari' | 'helena-berg';
export interface Person { id: PersonId; name: string; role: RoleId; initials: string }
export const people: Person[] = [
  { id: 'claire-dubois', name: 'Claire Dubois', role: 'hr_director', initials: 'CD' },
  { id: 'hamza-qureshi', name: 'Hamza Qureshi', role: 'training_coordinator', initials: 'HQ' },
  { id: 'majed-al-shammari', name: 'Majed Al-Shammari', role: 'field_ops_director', initials: 'MA' },
  { id: 'helena-berg', name: 'Helena Berg', role: 'internal_audit', initials: 'HB' },
];
export const DEFAULT_PERSON_ID: PersonId = 'hamza-qureshi';
export type PlanStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export interface RenewalPlan {
  id: string; recordId: CrewRole; status: PlanStatus; notes: string; brief: string; briefGeneratedAt: string | null;
  createdBy: PersonId; createdAt: string; lastEditedBy: PersonId | null; lastEditedAt: string | null;
  submittedBy: PersonId | null; submittedAt: string | null; decidedBy: PersonId | null; decidedAt: string | null;
  rejectionReason: string | null;
}
const createdAt = '2026-12-02T09:00:00';
export const renewalPlans: RenewalPlan[] = crewRoles.map((role) => ({
  id: `RP-2027-${role}`, recordId: role, status: role === 'FS' ? 'approved' : role === 'DD' ? 'submitted' : 'draft',
  notes: '', brief: '', briefGeneratedAt: null,
  createdBy: role === 'FS' ? 'hamza-qureshi' : 'majed-al-shammari',
  createdAt, lastEditedBy: null, lastEditedAt: null,
  submittedBy: role === 'FS' ? 'hamza-qureshi' : role === 'DD' ? 'majed-al-shammari' : null,
  submittedAt: role !== 'MWD' ? '2026-12-02T10:00:00' : null,
  decidedBy: role === 'FS' ? 'claire-dubois' : null, decidedAt: role === 'FS' ? '2026-12-02T11:00:00' : null,
  rejectionReason: null,
}));
// Stored as translation codes: notes quote the approved source figures in either UI language.
export const seededNoteKeys: Record<CrewRole, string> = { DD: 'seed.note.DD', MWD: 'seed.note.MWD', FS: 'seed.note.FS' };
export type IntegrationId = 'workday' | 'm365' | 'sap' | 'replit_ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export interface Integration { id: IntegrationId; purposeKey: string; status: IntegrationStatus; lastSync: string; recordsSynced: number; warningKey: string | null }
export const integrations: Integration[] = [
  { id: 'workday', purposeKey: 'cohort', status: 'connected', lastSync: '2026-12-03T06:00:00', recordsSynced: cohort.length, warningKey: null },
  { id: 'm365', purposeKey: 'courses', status: 'connected', lastSync: '2026-12-03T06:10:00', recordsSynced: requirements.filter((r) => r.courseDays > 0).length, warningKey: null },
  { id: 'sap', purposeKey: 'competencies', status: 'connected', lastSync: '2026-12-03T06:05:00', recordsSynced: cohort.reduce((sum, p) => sum + Object.keys(p.current).length, 0), warningKey: null },
  { id: 'replit_ai', purposeKey: 'notes', status: 'connected', lastSync: '2026-12-03T07:30:00', recordsSynced: 0, warningKey: null },
];
export type AuditAction = 'create' | 'edit' | 'ai_draft' | 'submit' | 'approve' | 'reject' | 'role_switch' | 'integration_refresh' | 'reset';
export type AuditValue = { kind: 'text'; value: string } | { kind: 'status'; value: PlanStatus } | { kind: 'role'; value: RoleId }
  | { kind: 'integrationStatus'; value: IntegrationStatus } | { kind: 'code'; value: string }
  | { kind: 'date' | 'datetime'; value: string } | { kind: 'unassigned' | 'empty' };
export interface AuditChange { field: string; before: AuditValue | null; after: AuditValue | null }
export interface AuditEntry {
  id: string; timestamp: string; personId: PersonId; role: RoleId; action: AuditAction;
  recordType: 'renewal_plan' | 'integration' | 'workspace' | 'session'; recordId: string; recordLabel: string; changes: AuditChange[];
}
export const auditSeed: AuditEntry[] = renewalPlans.flatMap((p, i) => {
  const base: AuditEntry = { id: `AUD-${i + 1}-create`, timestamp: createdAt, personId: p.createdBy,
    role: p.createdBy === 'hamza-qureshi' ? 'training_coordinator' : 'field_ops_director', action: 'create',
    recordType: 'renewal_plan', recordId: p.id, recordLabel: p.recordId,
    changes: [{ field: 'status', before: null, after: { kind: 'status', value: 'draft' } }] };
  const entries = [base];
  if (p.submittedBy) entries.push({ ...base, id: `AUD-${i + 1}-submit`, timestamp: p.submittedAt!, action: 'submit', changes: [{ field: 'status', before: { kind: 'status', value: 'draft' }, after: { kind: 'status', value: 'submitted' } }] });
  if (p.decidedBy) entries.push({ ...base, id: `AUD-${i + 1}-approve`, timestamp: p.decidedAt!, personId: p.decidedBy, role: 'hr_director', action: 'approve', changes: [{ field: 'status', before: { kind: 'status', value: 'submitted' }, after: { kind: 'status', value: 'approved' } }] });
  return entries;
});
export interface NotificationItem { id: string; timestamp: string; key: 'pending'; params: Record<string, string | number>; link: string; read: boolean }
export const notificationsSeed: NotificationItem[] = [{ id: 'N1', timestamp: '2026-12-03T07:00:00', key: 'pending', params: {}, link: '/planner?plan=RP-2027-DD', read: false }];
export interface WorkspaceState {
  version: 1; currentPersonId: PersonId; language: 'en' | 'fr'; asOfDate: string;
  renewalPlans: RenewalPlan[]; integrations: Integration[]; audit: AuditEntry[]; notifications: NotificationItem[];
}
export function createSeedState(language: 'en' | 'fr'): WorkspaceState {
  return JSON.parse(JSON.stringify({ version: 1, currentPersonId: DEFAULT_PERSON_ID, language, asOfDate: AS_OF_DEFAULT, renewalPlans, integrations, audit: auditSeed, notifications: notificationsSeed }));
}
