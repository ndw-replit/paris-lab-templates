import type {
  AuditEntry,
  CallReason,
  MonthKey,
  Person,
  Topic,
  VisitWindow,
  WorkspaceState,
} from '@/store/types';

export const TODAY = '2026-11-27';
export const SEED_VERSION = 3;

export const PEOPLE: Person[] = [
  { id: 'nadia', name: 'Nadia Haddad', role: 'lead', site: 'Lyon' },
  { id: 'elise', name: 'Elise Bernard', role: 'agent', site: 'Lyon' },
  { id: 'camille', name: 'Camille Laurent', role: 'editor', site: 'Grenoble' },
  { id: 'paul', name: 'Paul Girard', role: 'auditor', site: 'Lyon' },
];
export const DEFAULT_PERSON_ID = 'nadia';

export const SITES = ['Lyon', 'Grenoble', 'Annecy', 'Saint-Etienne'];

export const MONTHS: MonthKey[] = ['2026-08', '2026-09', '2026-10'];
export const DEFAULT_MONTH: MonthKey = '2026-10';

export const CALL_REASONS: Record<MonthKey, CallReason[]> = {
  '2026-10': [
    { label: 'Where is my technician?', calls: 4120, aht: 4.2, inScope: true },
    { label: 'Book or move a visit', calls: 2210, aht: 6.5, inScope: true },
    { label: 'Invoice copy or question', calls: 1180, aht: 5.1, inScope: true },
    { label: 'New fault report', calls: 1650, aht: 7.8, inScope: false },
    { label: 'Contract question', calls: 420, aht: 9.4, inScope: false },
    { label: 'Complaint', calls: 470, aht: 11.2, inScope: false },
  ],
  '2026-09': [
    { label: 'Where is my technician?', calls: 3965, aht: 4.3, inScope: true },
    { label: 'Book or move a visit', calls: 2145, aht: 6.6, inScope: true },
    { label: 'Invoice copy or question', calls: 1210, aht: 5.0, inScope: true },
    { label: 'New fault report', calls: 1590, aht: 7.9, inScope: false },
    { label: 'Contract question', calls: 445, aht: 9.2, inScope: false },
    { label: 'Complaint', calls: 455, aht: 11.4, inScope: false },
  ],
  '2026-08': [
    { label: 'Where is my technician?', calls: 3610, aht: 4.4, inScope: true },
    { label: 'Book or move a visit', calls: 1870, aht: 6.8, inScope: true },
    { label: 'Invoice copy or question', calls: 1095, aht: 5.2, inScope: true },
    { label: 'New fault report', calls: 1425, aht: 8.1, inScope: false },
    { label: 'Contract question', calls: 360, aht: 9.6, inScope: false },
    { label: 'Complaint', calls: 410, aht: 11.6, inScope: false },
  ],
};

export const PHASE1_SCOPE = {
  source: 'HubSpot',
  title: 'Self-service portal - phase 1 scope',
  en: 'Phase 1 lets customers do three things without calling: see where their technician is, book or move a visit, and download invoice copies. New fault reports, contract questions and complaints stay with agents.',
  fr: "La phase 1 permet aux clients de faire trois choses sans appeler : voir où se trouve leur technicien, réserver ou déplacer une intervention, et télécharger des copies de factures. Les signalements de nouvelles pannes, les questions contractuelles et les réclamations restent traités par les agents.",
};

export const SOURCE_FACTS: Record<Topic, { en: string[]; fr: string[] }> = {
  technician_status: {
    en: [
      'Phase 1 lets customers see where their technician is without calling.',
      'For a booking reference, the portal shows the technician, the visit window and the visit status.',
      'New fault reports stay with agents.',
    ],
    fr: [
      'La phase 1 permet aux clients de voir où se trouve leur technicien sans appeler.',
      "Pour une référence de réservation, le portail affiche le technicien, le créneau d'intervention et le statut de l'intervention.",
      'Les signalements de nouvelles pannes restent traités par les agents.',
    ],
  },
  moving_a_visit: {
    en: [
      'Phase 1 lets customers book or move a visit without calling.',
      'Customers choose a preferred window from the alternatives offered; these are request preferences, not confirmed capacity.',
      'Each change request is reviewed and then processed by an agent; the booking only changes once an agent confirms it.',
    ],
    fr: [
      'La phase 1 permet aux clients de réserver ou de déplacer une intervention sans appeler.',
      "Les clients choisissent un créneau préféré parmi les alternatives proposées ; il s'agit de préférences de demande, pas de capacité confirmée.",
      "Chaque demande de modification est examinée puis traitée par un agent ; la réservation ne change qu'une fois confirmée par un agent.",
    ],
  },
  downloading_an_invoice: {
    en: [
      'Phase 1 lets customers download invoice copies without calling.',
      'Invoice copies show the invoice reference and the customer.',
      'Invoice disputes and contract questions go to an agent.',
    ],
    fr: [
      'La phase 1 permet aux clients de télécharger des copies de factures sans appeler.',
      'Les copies de factures indiquent la référence de la facture et le client.',
      'Les contestations de factures et les questions contractuelles sont transmises à un agent.',
    ],
  },
};

export const ALTERNATIVE_WINDOWS: VisitWindow[] = [
  { date: '2026-12-02', start: '09:00', end: '11:00' },
  { date: '2026-12-03', start: '14:00', end: '16:00' },
];

const seedAudit: AuditEntry[] = [
  { id: 'a-001', ts: '2026-11-20T09:12:00', person: 'Camille Laurent', role: 'editor', action: 'create', recordType: 'article', recordRef: 'HC-01', changes: [{ field: 'status', before: null, after: 'draft' }, { field: 'topic', before: null, after: 'technician_status' }] },
  { id: 'a-002', ts: '2026-11-20T09:18:00', person: 'Camille Laurent', role: 'editor', action: 'create', recordType: 'article', recordRef: 'HC-02', changes: [{ field: 'status', before: null, after: 'draft' }, { field: 'topic', before: null, after: 'moving_a_visit' }] },
  { id: 'a-003', ts: '2026-11-20T09:25:00', person: 'Camille Laurent', role: 'editor', action: 'create', recordType: 'article', recordRef: 'HC-03', changes: [{ field: 'status', before: null, after: 'draft' }, { field: 'topic', before: null, after: 'downloading_an_invoice' }] },
  { id: 'a-004', ts: '2026-11-23T10:12:00', person: 'Elise Bernard', role: 'agent', action: 'create', recordType: 'change_request', recordRef: 'VCR-0999', changes: [{ field: 'status', before: null, after: 'draft' }, { field: 'requested_window', before: '2026-11-27 13:00–15:00', after: '2026-12-03 14:00–16:00' }] },
  { id: 'a-005', ts: '2026-11-23T10:15:00', person: 'Elise Bernard', role: 'agent', action: 'submit', recordType: 'change_request', recordRef: 'VCR-0999', changes: [{ field: 'status', before: 'draft', after: 'submitted' }] },
  { id: 'a-006', ts: '2026-11-24T09:40:00', person: 'Nadia Haddad', role: 'lead', action: 'reject', recordType: 'change_request', recordRef: 'VCR-0999', changes: [{ field: 'status', before: 'submitted', after: 'rejected' }, { field: 'reject_reason', before: null, after: 'Customer confirmed the original window by phone.' }] },
  { id: 'a-007', ts: '2026-11-24T15:02:00', person: 'Elise Bernard', role: 'agent', action: 'create', recordType: 'change_request', recordRef: 'VCR-1000', changes: [{ field: 'status', before: null, after: 'draft' }, { field: 'requested_window', before: '2026-12-04 09:00–11:00', after: '2026-12-02 09:00–11:00' }] },
  { id: 'a-008', ts: '2026-11-24T15:05:00', person: 'Elise Bernard', role: 'agent', action: 'submit', recordType: 'change_request', recordRef: 'VCR-1000', changes: [{ field: 'status', before: 'draft', after: 'submitted' }] },
  { id: 'a-009', ts: '2026-11-25T11:20:00', person: 'Nadia Haddad', role: 'lead', action: 'approve', recordType: 'change_request', recordRef: 'VCR-1000', changes: [{ field: 'status', before: 'submitted', after: 'approved' }] },
  { id: 'a-010', ts: '2026-11-26T11:48:00', person: 'Elise Bernard', role: 'agent', action: 'handoff_send', recordType: 'handoff', recordRef: 'HO-300', changes: [{ field: 'reason', before: null, after: 'invoice_dispute' }, { field: 'reference', before: null, after: 'INV-4474' }] },
  { id: 'a-011', ts: '2026-11-26T16:02:00', person: 'Elise Bernard', role: 'agent', action: 'create', recordType: 'change_request', recordRef: 'VCR-1001', changes: [{ field: 'status', before: null, after: 'draft' }, { field: 'requested_window', before: '2026-12-01 14:00–16:00', after: '2026-12-03 14:00–16:00' }] },
  { id: 'a-012', ts: '2026-11-26T16:10:00', person: 'Elise Bernard', role: 'agent', action: 'submit', recordType: 'change_request', recordRef: 'VCR-1001', changes: [{ field: 'status', before: 'draft', after: 'submitted' }] },
  { id: 'a-013', ts: '2026-11-27T08:20:00', person: 'Elise Bernard', role: 'agent', action: 'handoff_send', recordType: 'handoff', recordRef: 'HO-301', changes: [{ field: 'reason', before: null, after: 'new_fault' }, { field: 'reference', before: null, after: 'BK-2604' }] },
].reverse() as AuditEntry[];

export function createSeed(): WorkspaceState {
  return {
    version: SEED_VERSION,
    bookings: [
      { ref: 'BK-2601', customer: 'Site Marchand', technician: 'Nathan Picard', window: { date: '2026-11-30', start: '09:00', end: '11:00' }, status: 'scheduled', invoiceRef: 'INV-4471' },
      { ref: 'BK-2602', customer: 'Site Berthier', technician: 'Lucas Barbier', window: { date: '2026-12-01', start: '14:00', end: '16:00' }, status: 'scheduled', invoiceRef: 'INV-4472' },
      { ref: 'BK-2603', customer: 'Site Vaugelas (Grenoble)', technician: 'Inès Morel', window: { date: '2026-11-27', start: '13:00', end: '15:00' }, status: 'en_route', invoiceRef: 'INV-4473' },
      { ref: 'BK-2604', customer: 'Site Bonlieu (Annecy)', technician: 'Hugo Fontaine', window: { date: '2026-11-27', start: '10:00', end: '12:00' }, status: 'on_site', invoiceRef: 'INV-4474' },
      { ref: 'BK-2605', customer: 'Site Fauriel (Saint-Etienne)', technician: 'Chloé Masson', window: { date: '2026-11-26', start: '08:00', end: '10:00' }, status: 'completed', invoiceRef: 'INV-4475' },
      { ref: 'BK-2606', customer: 'Site Part-Dieu (Lyon)', technician: 'Nathan Picard', window: { date: '2026-12-04', start: '09:00', end: '11:00' }, status: 'scheduled', invoiceRef: 'INV-4476' },
    ],
    invoices: [
      { ref: 'INV-4471', bookingRef: 'BK-2601', customer: 'Site Marchand', issueDate: '2026-11-16', copyAvailable: true },
      { ref: 'INV-4472', bookingRef: 'BK-2602', customer: 'Site Berthier', issueDate: '2026-11-17', copyAvailable: true },
      { ref: 'INV-4473', bookingRef: 'BK-2603', customer: 'Site Vaugelas (Grenoble)', issueDate: '2026-11-19', copyAvailable: true },
      { ref: 'INV-4474', bookingRef: 'BK-2604', customer: 'Site Bonlieu (Annecy)', issueDate: '2026-11-20', copyAvailable: true },
      { ref: 'INV-4475', bookingRef: 'BK-2605', customer: 'Site Fauriel (Saint-Etienne)', issueDate: '2026-11-26', copyAvailable: false },
      { ref: 'INV-4476', bookingRef: 'BK-2606', customer: 'Site Part-Dieu (Lyon)', issueDate: '2026-11-24', copyAvailable: true },
    ],
    articles: [
      { ref: 'HC-01', question: 'Where is my technician?', topic: 'technician_status', author: 'Camille Laurent', status: 'draft', reviewDate: TODAY, body: '', createdBy: 'Camille Laurent', lastEditedBy: 'Camille Laurent', createdAt: '2026-11-20T09:12:00' },
      { ref: 'HC-02', question: 'How do I move a visit?', topic: 'moving_a_visit', author: 'Camille Laurent', status: 'draft', reviewDate: TODAY, body: '', createdBy: 'Camille Laurent', lastEditedBy: 'Camille Laurent', createdAt: '2026-11-20T09:18:00' },
      { ref: 'HC-03', question: 'How do I download an invoice?', topic: 'downloading_an_invoice', author: 'Camille Laurent', status: 'draft', reviewDate: TODAY, body: '', createdBy: 'Camille Laurent', lastEditedBy: 'Camille Laurent', createdAt: '2026-11-20T09:25:00' },
    ],
    changeRequests: [
      { ref: 'VCR-1001', bookingRef: 'BK-2602', currentWindow: { date: '2026-12-01', start: '14:00', end: '16:00' }, requestedWindow: { date: '2026-12-03', start: '14:00', end: '16:00' }, note: 'Customer asked for a later slot in the same week.', status: 'submitted', createdBy: 'Elise Bernard', lastEditedBy: 'Elise Bernard', createdAt: '2026-11-26T16:02:00', submittedAt: '2026-11-26T16:10:00' },
      { ref: 'VCR-1000', bookingRef: 'BK-2606', currentWindow: { date: '2026-12-04', start: '09:00', end: '11:00' }, requestedWindow: { date: '2026-12-02', start: '09:00', end: '11:00' }, note: 'Site manager away on 4 December.', status: 'approved', createdBy: 'Elise Bernard', lastEditedBy: 'Elise Bernard', createdAt: '2026-11-24T15:02:00', submittedAt: '2026-11-24T15:05:00', decidedBy: 'Nadia Haddad', decidedAt: '2026-11-25T11:20:00' },
      { ref: 'VCR-0999', bookingRef: 'BK-2603', currentWindow: { date: '2026-11-27', start: '13:00', end: '15:00' }, requestedWindow: { date: '2026-12-03', start: '14:00', end: '16:00' }, note: '', status: 'rejected', createdBy: 'Elise Bernard', lastEditedBy: 'Elise Bernard', createdAt: '2026-11-23T10:12:00', submittedAt: '2026-11-23T10:15:00', decidedBy: 'Nadia Haddad', decidedAt: '2026-11-24T09:40:00', rejectReason: 'Customer confirmed the original window by phone.' },
    ],
    handoffs: [
      { ref: 'HO-301', reason: 'new_fault', reference: 'BK-2604', message: 'Technician on site reports a second boiler fault outside the booked scope.', createdBy: 'Elise Bernard', createdAt: '2026-11-27T08:20:00' },
      { ref: 'HO-300', reason: 'invoice_dispute', reference: 'INV-4474', message: 'Customer disputes the call-out line on this invoice.', createdBy: 'Elise Bernard', createdAt: '2026-11-26T11:48:00' },
    ],
    integrations: [
      { id: 'hubspot', name: 'HubSpot', status: 'connected', lastSync: '2026-11-27T08:45:00', records: 10050 },
      { id: 'm365', name: 'Microsoft 365', status: 'syncing', lastSync: '2026-11-27T08:30:00', records: 1284 },
      { id: 'xero', name: 'Xero', status: 'warning', lastSync: '2026-11-27T07:55:00', records: 3412, warningRef: 'INV-4475' },
      { id: 'replit_ai', name: 'Replit AI', status: 'connected', lastSync: '2026-11-27T09:05:00', records: 0 },
    ],
    scenarios: [],
    audit: seedAudit,
  };
}
