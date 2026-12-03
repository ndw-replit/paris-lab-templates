import { brand } from '../config/brand.ts';
import { translations } from '../i18n/translations.ts';
import { runMatching } from '../lib/business-rules.ts';
import type { AuditEntry, Lang, OpenRole, Permission, Person, PersonId, PlanItem, Proposal, RoleKey, Talent, Workspace } from '../lib/types.ts';

export const PEOPLE: Person[] = [
  { id: 'marcus', name: 'Marcus Webb', initials: 'MW', role: 'workforce_manager', email: `marcus.webb@${brand.emailDomain}` },
  { id: 'priya', name: 'Priya Raman', initials: 'PR', role: 'deployment_partner', email: `priya.raman@${brand.emailDomain}` },
  { id: 'faris', name: 'Faris Al-Otaibi', initials: 'FA', role: 'operations_manager', email: `faris.al-otaibi@${brand.emailDomain}` },
  { id: 'helena', name: 'Helena Berg', initials: 'HB', role: 'productivity_manager', email: `helena.berg@${brand.emailDomain}` },
];
export const DEFAULT_PERSON_ID: PersonId = 'priya';
export const PERMISSIONS: Permission[] = ['view_records', 'run_matching', 'draft_proposal', 'run_ai', 'submit_proposal', 'approve_proposal', 'reject_proposal', 'export_plan', 'export_audit', 'refresh_integration', 'reset_workspace'];
export const PERMISSION_MATRIX: Record<RoleKey, Permission[]> = {
  workforce_manager: ['view_records', 'approve_proposal', 'reject_proposal', 'export_plan', 'refresh_integration', 'reset_workspace'],
  deployment_partner: ['view_records', 'run_matching', 'draft_proposal', 'run_ai', 'submit_proposal', 'export_plan', 'refresh_integration', 'reset_workspace'],
  operations_manager: ['view_records', 'draft_proposal', 'run_ai', 'submit_proposal', 'export_plan', 'refresh_integration', 'reset_workspace'],
  productivity_manager: ['view_records', 'export_audit', 'reset_workspace'],
};
/** Typed transcription of Resourcing / Open roles.csv. */
export const OPEN_ROLES: OpenRole[] = [
  { id: 'R-01', role: 'Directional Driller', level: 3, location: 'Saudi Arabia', start: '2027-04-01', certifications: ['IWCF', 'H2S'], language: 'Arabic', rotation: '28/28' },
  { id: 'R-02', role: 'Directional Driller', level: 3, location: 'Saudi Arabia', start: '2027-05-01', certifications: ['IWCF', 'H2S'], language: 'Arabic', rotation: '28/28' },
  { id: 'R-03', role: 'MWD/LWD Engineer', level: 3, location: 'Saudi Arabia', start: '2027-04-01', certifications: ['H2S', 'RAD'], language: null, rotation: '28/28' },
  { id: 'R-04', role: 'MWD/LWD Engineer', level: 2, location: 'Saudi Arabia', start: '2027-06-01', certifications: ['H2S', 'RAD'], language: null, rotation: '28/28' },
  { id: 'R-05', role: 'Drilling Fluids Engineer', level: 3, location: 'Saudi Arabia', start: '2027-05-01', certifications: ['H2S'], language: 'Arabic', rotation: '28/28' },
  { id: 'R-06', role: 'Maintenance Technician', level: 2, location: 'Saudi Arabia', start: '2027-04-01', certifications: ['H2S'], language: null, rotation: '28/28' },
  { id: 'R-07', role: 'Directional Driller', level: 3, location: 'Argentina', start: '2027-07-01', certifications: ['IWCF'], language: 'Spanish', rotation: '14/14' },
  { id: 'R-08', role: 'Field Specialist', level: 2, location: 'Brazil', start: '2027-07-01', certifications: ['BOSIET'], language: 'Portuguese', rotation: '14/21' },
];
/** Typed transcription of HR / Talent pool.csv, with codes for translated labels. */
export const TALENT: Talent[] = [
  { id: 'P01', name: 'Jake Morrison', role: 'Directional Driller', level: 3, homeCountry: 'United States', availability: 'permanent', availableFrom: '2027-03-01', shareUntil: null, certifications: ['IWCF', 'H2S'], languages: ['English'], mobility: 'rotator', preferredRotation: 'Any' },
  { id: 'P02', name: 'Erik Nilsen', role: 'Directional Driller', level: 4, homeCountry: 'Norway', availability: 'permanent', availableFrom: '2027-07-01', shareUntil: null, certifications: ['IWCF', 'BOSIET'], languages: ['Norwegian', 'English'], mobility: 'rotator', preferredRotation: '14/28' },
  { id: 'P03', name: 'Hassan Al-Mansoori', role: 'Directional Driller', level: 4, homeCountry: 'United Arab Emirates', availability: 'permanent', availableFrom: '2027-04-15', shareUntil: null, certifications: ['IWCF', 'H2S'], languages: ['Arabic', 'English'], mobility: 'relocate', preferredRotation: '28/28' },
  { id: 'P04', name: "Liam O'Brien", role: 'Directional Driller', level: 3, homeCountry: 'Canada', availability: 'share', availableFrom: '2027-04-01', shareUntil: '2027-05-31', certifications: ['IWCF', 'H2S'], languages: ['English'], mobility: 'rotator', preferredRotation: 'Any' },
  { id: 'P05', name: 'Emily Chen', role: 'MWD/LWD Engineer', level: 3, homeCountry: 'Canada', availability: 'share', availableFrom: '2027-04-01', shareUntil: '2027-05-31', certifications: ['H2S', 'RAD'], languages: ['English', 'Mandarin'], mobility: 'rotator', preferredRotation: 'Any' },
  { id: 'P06', name: 'Carlos Ruiz', role: 'MWD/LWD Engineer', level: 2, homeCountry: 'United States', availability: 'permanent', availableFrom: '2027-03-01', shareUntil: null, certifications: ['RAD'], languages: ['English', 'Spanish'], mobility: 'rotator', preferredRotation: 'Any' },
  { id: 'P07', name: 'Nur Aisyah Rahman', role: 'MWD/LWD Engineer', level: 3, homeCountry: 'Malaysia', availability: 'permanent', availableFrom: '2027-06-01', shareUntil: null, certifications: ['H2S', 'RAD'], languages: ['Malay', 'English'], mobility: 'rotator', preferredRotation: '28/28' },
  { id: 'P08', name: 'Lars Eriksen', role: 'MWD/LWD Engineer', level: 4, homeCountry: 'Norway', availability: 'permanent', availableFrom: '2027-07-01', shareUntil: null, certifications: ['BOSIET', 'RAD'], languages: ['Norwegian', 'English'], mobility: 'rotator', preferredRotation: '14/28' },
  { id: 'P09', name: 'Ingrid Larsen', role: 'Drilling Fluids Engineer', level: 3, homeCountry: 'Norway', availability: 'permanent', availableFrom: '2027-07-01', shareUntil: null, certifications: ['BOSIET'], languages: ['Norwegian', 'English'], mobility: 'home_based', preferredRotation: '14/28' },
  { id: 'P10', name: 'Yousef Al-Amri', role: 'Drilling Fluids Engineer', level: 2, homeCountry: 'United Arab Emirates', availability: 'permanent', availableFrom: '2027-08-15', shareUntil: null, certifications: ['H2S'], languages: ['Arabic', 'English'], mobility: 'relocate', preferredRotation: '28/28' },
  { id: 'P11', name: 'Abdullah Al-Zahrani', role: 'Maintenance Technician', level: 1, homeCountry: 'Saudi Arabia', availability: 'permanent', availableFrom: '2027-03-01', shareUntil: null, certifications: ['H2S'], languages: ['Arabic'], mobility: 'home_based', preferredRotation: '28/28' },
  { id: 'P12', name: 'Mike Brennan', role: 'Maintenance Technician', level: 2, homeCountry: 'Canada', availability: 'share', availableFrom: '2027-04-01', shareUntil: '2027-05-31', certifications: ['H2S'], languages: ['English'], mobility: 'home_based', preferredRotation: '14/7' },
  { id: 'P13', name: 'Santiago Herrera', role: 'Directional Driller', level: 2, homeCountry: 'Argentina', availability: 'permanent', availableFrom: '2027-06-01', shareUntil: null, certifications: ['IWCF'], languages: ['Spanish', 'English'], mobility: 'home_based', preferredRotation: '14/14' },
  { id: 'P14', name: 'Ole Johansen', role: 'Field Specialist', level: 2, homeCountry: 'Norway', availability: 'permanent', availableFrom: '2027-07-01', shareUntil: null, certifications: ['BOSIET', 'H2S'], languages: ['Norwegian', 'English'], mobility: 'rotator', preferredRotation: 'Any' },
  { id: 'P15', name: 'João Pereira', role: 'Field Specialist', level: 1, homeCountry: 'Brazil', availability: 'permanent', availableFrom: '2027-04-01', shareUntil: null, certifications: [], languages: ['Portuguese'], mobility: 'home_based', preferredRotation: '14/21' },
  { id: 'P16', name: 'Saad Al-Shehri', role: 'Directional Driller', level: 2, homeCountry: 'Saudi Arabia', availability: 'permanent', availableFrom: '2027-03-15', shareUntil: null, certifications: ['IWCF', 'H2S'], languages: ['Arabic', 'English'], mobility: 'home_based', preferredRotation: '28/28' },
];
const seedStamp = '2026-12-03T09:00:00';
function initialText(item: PlanItem, lang: Lang): string {
  const date = (s: string | null | undefined) => s ? new Date(`${s}T00:00:00Z`).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';
  const alternatives = item.eligible.filter((check) => check !== item.selected);
  const vars: Record<string, string | number> = {
    start: date(item.role.start), score: item.selected?.score ?? '', level: item.selected?.person.level ?? '',
    required: item.role.level, available: date(item.selected?.person.availableFrom),
    until: date(item.selected?.person.shareUntil), backfill: date(item.backfillFrom),
    alternative: alternatives[0]?.score ?? '', secondAlternative: alternatives[1]?.score ?? '', thirdAlternative: alternatives[2]?.score ?? '',
    lateDays: item.excluded.find((check) => check.person.id === 'P10')?.lateDays ?? '',
  };
  let text = (translations[lang] as Record<string, string>)[`proposal.seed.${item.role.id}`];
  for (const [key, value] of Object.entries(vars)) text = text.split(`{${key}}`).join(String(value));
  return text;
}
export function buildSeedWorkspace(): Workspace {
  const proposals: Record<string, Proposal> = {};
  const audit: AuditEntry[] = [];
  for (const item of runMatching(OPEN_ROLES, TALENT)) {
    const submitted = item.role.id === 'R-02' || item.role.id === 'R-03';
    const approved = item.role.id === 'R-01';
    const by = submitted ? 'faris' : 'priya';
    const status = approved ? 'approved' : submitted ? 'submitted' : 'draft';
    proposals[item.role.id] = {
      roleId: item.role.id, status, createdBy: by, lastEditedBy: by, createdAt: seedStamp, lastEditedAt: seedStamp,
      text: { en: initialText(item, 'en'), fr: initialText(item, 'fr') },
      ...(approved ? { decidedBy: 'marcus' as const, decidedAt: '2026-12-03T10:00:00' } : {}),
    };
    audit.push({ id: `seed-${item.role.id}-create`, at: seedStamp, personId: by, role: submitted ? 'operations_manager' : 'deployment_partner', action: 'create', record: item.role.id, after: 'draft' });
    if (submitted || approved) audit.push({ id: `seed-${item.role.id}-submit`, at: '2026-12-03T09:30:00', personId: by, role: submitted ? 'operations_manager' : 'deployment_partner', action: 'submit', record: item.role.id, before: 'draft', after: 'submitted' });
    if (approved) audit.push({ id: `seed-${item.role.id}-approve`, at: '2026-12-03T10:00:00', personId: 'marcus', role: 'workforce_manager', action: 'approve', record: item.role.id, before: 'submitted', after: 'approved' });
  }
  return {
    version: 2, proposals, audit, aiDraftCount: 0,
    integrations: [
      { id: 'hr', status: 'local', lastSync: seedStamp, records: TALENT.length },
      { id: 'competency', status: 'local', lastSync: seedStamp, records: TALENT.length },
      { id: 'resourcing', status: 'local', lastSync: seedStamp, records: OPEN_ROLES.length },
      { id: 'replit_ai', status: 'connected', lastSync: seedStamp, records: 0 },
    ],
  };
}
