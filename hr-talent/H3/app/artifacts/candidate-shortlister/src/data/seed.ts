/**
 * The ONE seed data file. Everything the workspace starts with lives here.
 * "Reset workspace" restores exactly this state.
 */
import { brand } from '@/config/brand';
import { evaluate } from '@/lib/criteria';
import type {
  Application,
  AppNotification,
  AuditEntry,
  Decision,
  DecisionStatus,
  EvidenceNote,
  HistoryItem,
  Integration,
  Permission,
  Person,
  PersonId,
  Recommendation,
  Requisition,
  RoleKey,
  Workspace,
} from '@/lib/types';

const email = (first: string, last: string) =>
  `${first}.${last}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase() + `@${brand.emailDomain}`;

export const PEOPLE: Person[] = [
  { id: 'lea', name: 'Lea Garnier', initials: 'LG', role: 'hr_director', email: email('Lea', 'Garnier') },
  { id: 'amelie', name: 'Amelie Laurent', initials: 'AL', role: 'recruiter', email: email('Amelie', 'Laurent') },
  { id: 'claire', name: 'Claire Fontaine', initials: 'CF', role: 'hiring_manager', email: email('Claire', 'Fontaine') },
  { id: 'paul', name: 'Paul Girard', initials: 'PG', role: 'internal_audit', email: email('Paul', 'Girard') },
];

export const DEFAULT_PERSON_ID: PersonId = 'amelie';

export const PERMISSIONS: Permission[] = [
  'view_records',
  'add_evidence_note',
  'run_ai_assessment',
  'edit_assessment',
  'draft_recommendation',
  'submit_decision',
  'revise_rejected',
  'approve_decision',
  'reject_decision',
  'compare_candidates',
  'export_shortlist',
  'export_audit',
  'refresh_integration',
  'reset_workspace',
];

/** Permission matrix: drives every check through can(person, permission). */
export const PERMISSION_MATRIX: Record<RoleKey, Permission[]> = {
  hr_director: [
    'view_records',
    'approve_decision',
    'reject_decision',
    'compare_candidates',
    'export_shortlist',
    'refresh_integration',
    'reset_workspace',
  ],
  recruiter: [
    'view_records',
    'run_ai_assessment',
    'edit_assessment',
    'draft_recommendation',
    'submit_decision',
    'revise_rejected',
    'compare_candidates',
    'refresh_integration',
    'reset_workspace',
  ],
  hiring_manager: [
    'view_records',
    'add_evidence_note',
    'draft_recommendation',
    'submit_decision',
    'revise_rejected',
    'compare_candidates',
    'refresh_integration',
    'reset_workspace',
  ],
  internal_audit: ['view_records', 'compare_candidates', 'export_audit', 'reset_workspace'],
};

export const JOB = {
  requisitionId: 'REQ-2026-041',
  title: 'HVAC technician, Lyon',
  language: 'en' as const,
  description:
    'HVAC technician, Lyon. Must have: F-gas certificate category 1, 3+ years of commercial HVAC, driving licence B. Nice to have: electrical clearance (habilitation BR), English. Based in Lyon with a call-out rota.',
};

export const REQUISITIONS: Requisition[] = [
  {
    id: JOB.requisitionId,
    title: JOB.title,
    site: 'Lyon',
    state: 'open',
    openedOn: '2026-11-09',
    description: JOB.description,
  },
  {
    id: 'REQ-2027-003',
    title: 'Electrical maintenance technician, Grenoble',
    site: 'Grenoble',
    state: 'planned',
    openedOn: '2027-01-11',
    description: '',
  },
];

const RAW = `APP-01,Candidate 01,0,no,no,yes,Lyon
APP-02,Candidate 02,1,yes,yes,no,Grenoble
APP-03,Candidate 03,2,yes,yes,no,Annecy
APP-04,Candidate 04,4,no,yes,no,Saint-Etienne
APP-05,Candidate 05,6,yes,no,no,Lyon
APP-06,Candidate 06,9,yes,yes,yes,Grenoble
APP-07,Candidate 07,0,no,yes,no,Annecy
APP-08,Candidate 08,1,yes,yes,no,Saint-Etienne
APP-09,Candidate 09,2,yes,no,no,Lyon
APP-10,Candidate 10,4,no,yes,no,Grenoble
APP-11,Candidate 11,6,yes,yes,yes,Annecy
APP-12,Candidate 12,9,yes,yes,no,Saint-Etienne
APP-13,Candidate 13,0,no,no,no,Lyon
APP-14,Candidate 14,1,yes,yes,no,Grenoble
APP-15,Candidate 15,2,yes,yes,no,Annecy
APP-16,Candidate 16,4,no,yes,yes,Saint-Etienne
APP-17,Candidate 17,6,yes,no,no,Lyon
APP-18,Candidate 18,9,yes,yes,no,Grenoble
APP-19,Candidate 19,0,no,yes,no,Annecy
APP-20,Candidate 20,1,yes,yes,no,Saint-Etienne
APP-21,Candidate 21,2,yes,no,yes,Lyon
APP-22,Candidate 22,4,no,yes,no,Grenoble
APP-23,Candidate 23,6,yes,yes,no,Annecy
APP-24,Candidate 24,9,yes,yes,no,Saint-Etienne
APP-25,Candidate 25,0,no,no,no,Lyon
APP-26,Candidate 26,1,yes,yes,yes,Grenoble
APP-27,Candidate 27,2,yes,yes,no,Annecy
APP-28,Candidate 28,4,no,yes,no,Saint-Etienne
APP-29,Candidate 29,6,yes,no,no,Lyon
APP-30,Candidate 30,9,yes,yes,no,Grenoble
APP-31,Candidate 31,0,no,yes,yes,Annecy
APP-32,Candidate 32,1,yes,yes,no,Grenoble
APP-33,Candidate 33,2,yes,no,no,Lyon
APP-34,Candidate 34,4,no,yes,no,Grenoble
APP-35,Candidate 35,6,yes,yes,no,Annecy
APP-36,Candidate 36,9,yes,yes,yes,Saint-Etienne
APP-37,Candidate 37,0,no,no,no,Lyon
APP-38,Candidate 38,1,yes,yes,no,Grenoble
APP-39,Candidate 39,2,yes,yes,no,Annecy
APP-40,Candidate 40,4,no,yes,no,Saint-Etienne`;

export const LOCATIONS = ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'];

export const APPLICATIONS: Application[] = RAW.split('\n').map((line, i) => {
  const [id, candidate, years, fgas, lic, br, location] = line.split(',');
  return {
    id,
    candidate,
    yearsHvac: Number(years),
    fGasCat1: fgas === 'yes',
    licenceB: lic === 'yes',
    brClearance: br === 'yes',
    english: null,
    location,
    receivedDate: `2026-11-${String(12 + ((i * 7) % 15)).padStart(2, '0')}`,
    source: 'Workday',
    requisitionId: JOB.requisitionId,
  };
});

/* ---------- Seeded decisions ---------- */

const MISS_TEXT: Record<string, string> = {
  years_hvac: 'under 3 years commercial HVAC',
  f_gas_cat1: 'no F-gas category 1 certificate',
  licence_b: 'no driving licence B',
};

function proposeRecommendation(app: Application): Recommendation {
  const ev = evaluate(app);
  if (ev.mustHavesMet) return 'include';
  if (ev.missedMustHaves.length === 1 && app.yearsHvac >= 4) return 'hold';
  return 'exclude';
}

function rationaleFor(app: Application): string {
  const ev = evaluate(app);
  const y = `${app.yearsHvac} year${app.yearsHvac === 1 ? '' : 's'} commercial HVAC`;
  if (ev.mustHavesMet) {
    return `Meets all three must-haves; ${y}; ${app.brClearance ? 'BR clearance held' : 'no BR clearance on file'}.`;
  }
  const missed = ev.missedMustHaves.map((k) => MISS_TEXT[k]).join(', ');
  const n = ev.missedMustHaves.length;
  const parts = [`Misses ${n} must-have${n > 1 ? 's' : ''}: ${missed}`, y];
  if (app.brClearance) parts.push('BR clearance held');
  if (n === 1 && app.yearsHvac >= 4) parts.push('experienced; hold pending the missing requirement');
  return parts.join('; ') + '.';
}

const pad = (n: number) => String(n).padStart(2, '0');
const at = (day: number, h: number, m: number) => `2026-11-${pad(day)}T${pad(h)}:${pad(m)}:00`;

const APPROVED = ['APP-06', 'APP-11', 'APP-36'];
const SUBMITTED_AMELIE = ['APP-12', 'APP-18'];

const SEEDED_ASSESSMENTS: Record<string, Decision['assessment']> = {
  'APP-06': {
    criteria: {
      years_hvac: '9 years of commercial HVAC, well above the 3-year minimum.',
      f_gas_cat1: 'F-gas category 1 certificate declared in the application.',
      licence_b: 'Driving licence B held, compatible with the call-out rota.',
      br_clearance: 'Electrical clearance BR held.',
      english: 'No English evidence in the application.',
      location: 'Applying from Grenoble; context only.',
    },
    summary: 'All must-haves met with strong experience and BR clearance. Recommended for interview.',
  },
  'APP-11': {
    criteria: {
      years_hvac: '6 years of commercial HVAC.',
      f_gas_cat1: 'F-gas category 1 certificate declared.',
      licence_b: 'Driving licence B held.',
      br_clearance: 'Electrical clearance BR held.',
      english: 'No English evidence in the application.',
      location: 'Applying from Annecy; context only.',
    },
    summary: 'Meets every must-have and holds BR clearance. Recommended for interview.',
  },
  'APP-36': {
    criteria: {
      years_hvac: '9 years of commercial HVAC.',
      f_gas_cat1: 'F-gas category 1 certificate declared.',
      licence_b: 'Driving licence B held.',
      br_clearance: 'Electrical clearance BR held.',
      english: 'No English evidence in the application.',
      location: 'Applying from Saint-Etienne; context only.',
    },
    summary: 'All must-haves met; senior profile with BR clearance. Recommended for interview.',
  },
};

function buildDecisions(): Record<string, Decision> {
  const out: Record<string, Decision> = {};
  APPLICATIONS.forEach((app, i) => {
    const rec = proposeRecommendation(app);
    let createdBy: PersonId = 'amelie';
    let createdAt = at(26, 9, 0 + i);
    let status: DecisionStatus = 'draft';
    const history: HistoryItem[] = [];
    const d: Decision = {
      appId: app.id,
      recommendation: rec,
      status,
      rationale: rationaleFor(app),
      assessment: SEEDED_ASSESSMENTS[app.id] ?? { criteria: {}, summary: '' },
      createdBy,
      createdAt,
      lastEditedBy: createdBy,
      lastEditedAt: createdAt,
      history,
    };
    if (app.id === 'APP-23' || app.id === 'APP-29') {
      createdBy = 'claire';
      createdAt = app.id === 'APP-23' ? at(26, 10, 40) : at(26, 10, 50);
      d.createdBy = createdBy;
      d.createdAt = createdAt;
      d.lastEditedBy = createdBy;
      d.lastEditedAt = createdAt;
    }
    if (APPROVED.includes(app.id)) {
      d.assessment = { ...d.assessment, aiModel: 'replit-ai', aiGeneratedAt: at(25, 9, 15) };
    }
    history.push({ at: d.createdAt, by: d.createdBy, action: 'create', to: 'draft' });

    if (APPROVED.includes(app.id)) {
      const k = APPROVED.indexOf(app.id);
      d.submittedBy = 'amelie';
      d.submittedAt = at(26, 15, 10 + k * 4);
      d.decidedBy = 'lea';
      d.decidedAt = at(27, 9, 5 + k * 6);
      d.status = 'approved';
      history.push({ at: d.submittedAt, by: 'amelie', action: 'submit', from: 'draft', to: 'submitted' });
      history.push({ at: d.decidedAt, by: 'lea', action: 'approve', from: 'submitted', to: 'approved' });
    } else if (SUBMITTED_AMELIE.includes(app.id)) {
      const k = SUBMITTED_AMELIE.indexOf(app.id);
      d.submittedBy = 'amelie';
      d.submittedAt = at(26, 16, 20 + k * 7);
      d.status = 'submitted';
      history.push({ at: d.submittedAt, by: 'amelie', action: 'submit', from: 'draft', to: 'submitted' });
    } else if (app.id === 'APP-23') {
      d.submittedBy = 'claire';
      d.submittedAt = at(26, 11, 5);
      d.status = 'submitted';
      history.push({ at: d.submittedAt, by: 'claire', action: 'submit', from: 'draft', to: 'submitted' });
    } else if (app.id === 'APP-29') {
      d.submittedBy = 'claire';
      d.submittedAt = at(26, 11, 10);
      d.decidedBy = 'lea';
      d.decidedAt = at(27, 9, 40);
      d.status = 'rejected';
      d.rejectionReason = 'Licence B is required for the call-out rota; revisit if licence is obtained.';
      history.push({ at: d.submittedAt, by: 'claire', action: 'submit', from: 'draft', to: 'submitted' });
      history.push({
        at: d.decidedAt,
        by: 'lea',
        action: 'reject',
        from: 'submitted',
        to: 'rejected',
        note: d.rejectionReason,
      });
    }
    out[app.id] = d;
  });
  return out;
}

const NOTES: EvidenceNote[] = [
  {
    id: 'note-1',
    appId: 'APP-12',
    personId: 'claire',
    at: at(24, 10, 12),
    text: 'Reference call with previous employer: led chiller and rooftop-unit maintenance on two office sites in Villeurbanne for four years. F-gas card seen in person.',
  },
  {
    id: 'note-2',
    appId: 'APP-23',
    personId: 'claire',
    at: at(24, 14, 30),
    text: 'Field reference from the Part-Dieu site supervisor: methodical leak checks, complete logbook entries, already covered a night call-out rota.',
  },
  {
    id: 'note-3',
    appId: 'APP-06',
    personId: 'claire',
    at: at(25, 8, 50),
    text: 'Former colleague confirms 18 months on a hospital call-out rota (Grenoble). Comfortable with BR-scope electrical isolation.',
  },
];

function buildAudit(decisions: Record<string, Decision>): AuditEntry[] {
  const role = (p: PersonId) => PEOPLE.find((x) => x.id === p)!.role;
  const list: Omit<AuditEntry, 'id' | 'role'>[] = [
    { at: at(23, 8, 40), personId: 'amelie', action: 'integration_refresh', record: 'Workday', field: 'records', after: '40' },
    { at: at(23, 9, 5), personId: 'amelie', action: 'integration_refresh', record: 'Microsoft 365', field: 'records', after: '1' },
    { at: at(24, 10, 12), personId: 'claire', action: 'evidence_note', record: 'APP-12', detail: NOTES[0].text },
    { at: at(24, 14, 30), personId: 'claire', action: 'evidence_note', record: 'APP-23', detail: NOTES[1].text },
    { at: at(25, 8, 50), personId: 'claire', action: 'evidence_note', record: 'APP-06', detail: NOTES[2].text },
    { at: at(25, 9, 15), personId: 'amelie', action: 'ai_draft', record: 'APP-06', detail: 'replit-ai' },
    { at: at(25, 9, 22), personId: 'amelie', action: 'ai_draft', record: 'APP-11', detail: 'replit-ai' },
    { at: at(25, 9, 30), personId: 'amelie', action: 'ai_draft', record: 'APP-36', detail: 'replit-ai' },
    { at: at(26, 9, 0), personId: 'amelie', action: 'create', record: '@all_decisions', field: 'records', after: '38' },
    { at: decisions['APP-23'].createdAt, personId: 'claire', action: 'create', record: 'APP-23', field: 'recommendation', after: 'include' },
    { at: decisions['APP-29'].createdAt, personId: 'claire', action: 'create', record: 'APP-29', field: 'recommendation', after: 'hold' },
  ];
  const submits = ['APP-23', 'APP-29', 'APP-06', 'APP-11', 'APP-36', 'APP-12', 'APP-18'];
  for (const id of submits) {
    const d = decisions[id];
    list.push({ at: d.submittedAt!, personId: d.submittedBy!, action: 'submit', record: id, field: 'status', before: 'draft', after: 'submitted' });
  }
  for (const id of APPROVED) {
    const d = decisions[id];
    list.push({ at: d.decidedAt!, personId: 'lea', action: 'approve', record: id, field: 'status', before: 'submitted', after: 'approved' });
  }
  const r = decisions['APP-29'];
  list.push({ at: r.decidedAt!, personId: 'lea', action: 'reject', record: 'APP-29', field: 'status', before: 'submitted', after: 'rejected', detail: r.rejectionReason });
  list.push({ at: at(27, 7, 45), personId: 'amelie', action: 'integration_refresh', record: 'Workday', field: 'records', after: '40' });
  return list
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((e, i) => ({ ...e, id: `seed-${i + 1}`, role: role(e.personId) }));
}

const NOTIFICATIONS: AppNotification[] = [
  { id: 'n1', at: at(26, 16, 20), kind: 'submitted', appId: 'APP-12', personId: 'amelie', read: false },
  { id: 'n2', at: at(27, 9, 17), kind: 'approved', appId: 'APP-36', personId: 'lea', read: false },
  { id: 'n3', at: at(27, 7, 45), kind: 'sync', integration: 'Workday', count: 40, read: true },
  { id: 'n4', at: at(24, 14, 30), kind: 'note', appId: 'APP-23', personId: 'claire', read: false },
  { id: 'n5', at: at(27, 7, 50), kind: 'warning', integration: 'Gmail', read: false },
];

export const SEED_AI_DRAFTS = 12;

const INTEGRATIONS: Integration[] = [
  { id: 'workday', name: 'Workday', status: 'connected', lastSync: at(27, 7, 45), records: 40 },
  { id: 'm365', name: 'Microsoft 365', status: 'connected', lastSync: at(27, 7, 46), records: 1 },
  { id: 'gmail', name: 'Gmail', status: 'warning', lastSync: at(27, 7, 50), records: 40 },
  { id: 'replit_ai', name: 'Replit AI', status: 'connected', lastSync: at(27, 8, 2), records: SEED_AI_DRAFTS },
];

export function buildSeedWorkspace(): Workspace {
  const decisions = buildDecisions();
  return {
    version: 1,
    decisions,
    notes: NOTES.map((n) => ({ ...n })),
    audit: buildAudit(decisions),
    notifications: NOTIFICATIONS.map((n) => ({ ...n })),
    integrations: INTEGRATIONS.map((x) => ({ ...x })),
    aiDraftCount: SEED_AI_DRAFTS,
  };
}
