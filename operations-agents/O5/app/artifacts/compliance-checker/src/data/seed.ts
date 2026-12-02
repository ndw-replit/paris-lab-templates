import { personEmail } from '@/config/brand';
import type { AuditEntry, Gap, Integration, Person, Rule, Issue, State, Supplier } from '@/lib/types';

export const TODAY = '2026-11-27';
export const DEFAULT_REVIEW_DATE = '2026-11-27';
export const DEFAULT_PERSON_ID = 'amelie';

export const PEOPLE: Person[] = [
  { id: 'hugo', firstName: 'Hugo', lastName: 'Lambert', role: 'director' },
  { id: 'amelie', firstName: 'Amelie', lastName: 'Roux', role: 'analyst' },
  { id: 'elise', firstName: 'Elise', lastName: 'Bernard', role: 'legal' },
  { id: 'paul', firstName: 'Paul', lastName: 'Girard', role: 'auditor' },
];
export const personName = (id: string | null | undefined) => {
  const p = PEOPLE.find((x) => x.id === id);
  return p ? p.firstName + ' ' + p.lastName : '';
};
export const emailOf = (p: Person) => personEmail(p.firstName, p.lastName);

const SUPPLIER_CSV = `SUP-01,Batorel Marchand,2027-03-01,yes,yes
SUP-02,Voltaris Berthier,2027-05-01,yes,yes
SUP-03,Calvento Roussel,2027-08-01,yes,yes
SUP-04,Securvane Delorme,2026-10-01,yes,yes
SUP-05,Logivane Vasseur,2027-03-01,yes,yes
SUP-06,Batorel Morin,2027-05-01,yes,yes
SUP-07,Voltaris Carpentier,2027-08-01,yes,yes
SUP-08,Calvento Lemaire,2027-11-01,no,yes
SUP-09,Securvane Perrin,2027-03-01,yes,yes
SUP-10,Logivane Gauthier,2027-05-01,yes,yes
SUP-11,Batorel Renard,2027-08-01,yes,yes
SUP-12,Voltaris Fleury,2026-11-15,yes,yes
SUP-13,Calvento Brun,2027-03-01,yes,yes
SUP-14,Securvane Colin,2027-05-01,yes,yes
SUP-15,Logivane Arnaud,2027-08-01,yes,yes
SUP-16,Batorel Lacroix,2027-11-01,yes,yes
SUP-17,Voltaris Barbier,2027-03-01,yes,yes
SUP-18,Calvento Leclerc,2027-05-01,yes,yes
SUP-19,Securvane Picard,2027-08-01,yes,yes
SUP-20,Logivane Hubert,2027-11-01,yes,no
SUP-21,Batorel Jacquet,2027-03-01,yes,yes
SUP-22,Voltaris Rolland,2027-05-01,yes,yes
SUP-23,Calvento Chauvin,2027-08-01,no,yes
SUP-24,Securvane Royer,2027-11-01,yes,yes
SUP-25,Logivane Masson,2027-03-01,yes,yes`;

export const CATEGORIES: Record<string, string> = {
  Batorel: 'building_maintenance',
  Voltaris: 'electrical_works',
  Calvento: 'hvac_heating',
  Securvane: 'security_services',
  Logivane: 'logistics_waste',
};
export const SITES = ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'];
const SPEND = [184320, 96750, 241880, 312470, 58940, 127300, 73215, 205610, 149980, 88460, 162740, 117390, 64820, 276530, 102905, 139470, 81260, 193840, 228115, 47390, 156870, 69540, 174260, 251390, 92610];
const INSURERS = ['AXA France IARD', 'Allianz IARD', 'Generali France', 'MMA Entreprise', 'Groupama Rhone-Alpes'];
const ISSUERS = ['MASE', 'Qualibat', 'AFNOR Certification', 'Bureau Veritas'];

function buildSuppliers(): Supplier[] {
  return SUPPLIER_CSV.split('\n').map((line, i) => {
    const [id, name, exp, safety, dpa] = line.split(',');
    const n = i + 1;
    const prefix = name.split(' ')[0];
    const domain = name.toLowerCase().replace(/ /g, '-') + '.fr';
    const hasSafety = safety === 'yes';
    const hasDpa = dpa === 'yes';
    const month = String(((n * 5) % 12) + 1).padStart(2, '0');
    const day = String(((n * 7) % 26) + 1).padStart(2, '0');
    return {
      id,
      name,
      category: CATEGORIES[prefix],
      site: SITES[i % 4],
      sapVendor: 'V' + String(400180 + n * 37),
      annualSpend: SPEND[i],
      contactEmail: 'conformite@' + domain,
      ownerId: id === 'SUP-20' ? 'elise' : 'amelie',
      insuranceExpiry: exp,
      insurer: INSURERS[i % INSURERS.length],
      policyNumber: 'RC-' + (7 + (i % 3)) + String(204517 + n * 913).slice(0, 6),
      safetyCertificate: hasSafety,
      safetyRef: hasSafety ? ISSUERS[i % 4].split(' ')[0].toUpperCase() + '-2025-' + String(3100 + n * 41) : null,
      safetyIssuer: hasSafety ? ISSUERS[i % 4] : null,
      safetyIssueDate: hasSafety ? '2025-' + month + '-' + day : null,
      dpaSigned: hasDpa,
      docusignEnvelope: hasDpa ? 'ENV-' + (0x3a7f10 + n * 2971).toString(16).toUpperCase() + '-' + String(1000 + n * 17) : null,
      dpaSignedDate: hasDpa ? '2024-' + month + '-' + day : null,
      superseded: [],
    };
  });
}

function seedGap(id: string, supplierId: string, rule: Rule, issue: Issue, ownerId: string, createdAt: string): Gap {
  return {
    id,
    supplierId,
    rule,
    issue,
    detectedAt: '2026-11-27T08:30:00',
    ownerId,
    dueDate: '2026-12-04',
    resolvedAt: null,
    packet: {
      requestSubject: '',
      requestText: '',
      aiDrafted: false,
      evidence: null,
      approvalStatus: 'draft',
      createdBy: ownerId,
      createdAt,
      lastEditedBy: ownerId,
      lastEditedAt: createdAt,
      submittedBy: null,
      submittedAt: null,
      decidedBy: null,
      decidedAt: null,
      rejectionReason: null,
      history: [{ at: createdAt, by: ownerId, kind: 'create' }],
    },
  };
}

function buildGaps(): Gap[] {
  return [
    seedGap('GAP-001', 'SUP-04', 'insurance', 'expired', 'amelie', '2026-11-27T08:32:04'),
    seedGap('GAP-002', 'SUP-08', 'safety_certificate', 'missing', 'amelie', '2026-11-27T08:32:31'),
    seedGap('GAP-003', 'SUP-12', 'insurance', 'expired', 'amelie', '2026-11-27T08:32:58'),
    seedGap('GAP-004', 'SUP-23', 'safety_certificate', 'missing', 'amelie', '2026-11-27T08:33:22'),
    seedGap('GAP-005', 'SUP-20', 'dpa', 'missing', 'elise', '2026-11-27T09:05:12'),
  ];
}

function buildIntegrations(): Integration[] {
  return [
    { id: 'sap', status: 'connected', lastSync: '2026-11-27T07:45:00', records: 25 },
    { id: 'docusign', status: 'warning', lastSync: '2026-11-27T07:52:00', records: 24 },
    { id: 'm365', status: 'connected', lastSync: '2026-11-27T08:00:00', records: 48 },
    { id: 'gmail', status: 'syncing', lastSync: '2026-11-27T08:05:00', records: 0 },
    { id: 'ai', status: 'connected', lastSync: '2026-11-27T08:10:00', records: 0 },
  ];
}

function buildAudit(gaps: Gap[], suppliers: Supplier[]): AuditEntry[] {
  const entries: AuditEntry[] = [
    {
      id: 'AUD-0001',
      ts: '2026-11-27T08:30:00',
      personId: 'amelie',
      role: 'analyst',
      action: 'run_checks',
      recordType: 'check_run',
      recordId: 'RUN-2026-11-27',
      recordLabel: '2026-11-27',
      changes: [
        { field: 'reviewDate', kind: 'date', before: null, after: '2026-11-27' },
        { field: 'checks', kind: 'number', before: null, after: 75 },
        { field: 'gapsFound', kind: 'number', before: null, after: 5 },
      ],
    },
  ];
  gaps.forEach((g, i) => {
    const s = suppliers.find((x) => x.id === g.supplierId)!;
    entries.push({
      id: 'AUD-' + String(i + 2).padStart(4, '0'),
      ts: g.packet.createdAt,
      personId: g.packet.createdBy,
      role: g.packet.createdBy === 'elise' ? 'legal' : 'analyst',
      action: 'create',
      recordType: 'packet',
      recordId: g.id,
      recordLabel: s.id + ' ' + s.name,
      changes: [
        { field: 'rule', kind: 'rule', before: null, after: g.rule },
        { field: 'approvalStatus', kind: 'status', before: null, after: 'draft' },
        { field: 'owner', kind: 'person', before: null, after: g.ownerId },
        { field: 'dueDate', kind: 'date', before: null, after: g.dueDate },
      ],
    });
  });
  entries.sort((a, b) => a.ts.localeCompare(b.ts));
  return entries;
}

/** Business data only; audit is kept separately on reset. */
export function buildBusinessSeed(): Omit<State, 'audit' | 'currentPersonId' | 'readNotifications'> {
  return {
    version: 3,
    suppliers: buildSuppliers(),
    gaps: buildGaps(),
    integrations: buildIntegrations(),
    lastRun: { reviewDate: DEFAULT_REVIEW_DATE, runAt: '2026-11-27T08:30:00', runBy: 'amelie' },
    selectedReviewDate: DEFAULT_REVIEW_DATE,
    aiDrafts: 0,
  };
}

export function buildSeedState(): State {
  const b = buildBusinessSeed();
  return {
    ...b,
    currentPersonId: DEFAULT_PERSON_ID,
    readNotifications: [],
    audit: buildAudit(b.gaps, b.suppliers),
  };
}
