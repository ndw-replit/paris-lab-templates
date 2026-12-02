// Single source of seed data for the workspace. "Reset workspace" restores this.

export type RoleCode = 'cfo' | 'senior_accountant' | 'management_accountant' | 'internal_audit' | 'ap_accountant';
export type TaskStatus = 'not_started' | 'in_progress' | 'blocked' | 'done';
export type CommStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type CommType = 'reminder' | 'status_note';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';

export interface Person {
  id: string;
  name: string;
  role: RoleCode;
  site: string;
  selectable: boolean;
}

export interface Task {
  id: string;
  title: string;
  ownerId: string;
  dueDay: number;
  status: TaskStatus;
  blockerNote?: string;
  source: string;
}

export interface Evidence {
  id: string;
  taskId: string;
  name: string;
  size: number;
  addedBy: string;
  at: string;
  source: string;
}

export interface CommHistory {
  at: string;
  by: string;
  action: 'created' | 'edited' | 'ai_draft' | 'submitted' | 'approved' | 'rejected';
  note?: string;
}

export interface Communication {
  id: string;
  type: CommType;
  closeDay: number;
  linkedTaskIds: string[];
  recipientName: string;
  recipientEmail: string;
  subject: string;
  body: string;
  status: CommStatus;
  createdBy: string;
  lastEditedBy: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  decidedAt?: string;
  decidedBy?: string;
  rejectReason?: string;
  aiAssisted: boolean;
  history: CommHistory[];
}

export type AuditAction =
  | 'task_status'
  | 'task_due'
  | 'task_owner'
  | 'blocker_set'
  | 'blocker_cleared'
  | 'evidence_added'
  | 'comm_created'
  | 'comm_edited'
  | 'ai_draft'
  | 'comm_submitted'
  | 'comm_approved'
  | 'comm_rejected'
  | 'role_switch'
  | 'integration_refresh'
  | 'workspace_reset';

export type ValueKind = 'taskStatus' | 'commStatus' | 'day' | 'person' | 'role' | 'integrationStatus' | 'text';

export interface AuditEntry {
  id: string;
  at: string;
  personId: string;
  role: RoleCode;
  action: AuditAction;
  recordId: string;
  valueKind?: ValueKind;
  before?: string;
  after?: string;
  note?: string;
}

export interface Integration {
  id: 'xero' | 'gmail' | 'm365' | 'replit_ai';
  name: string;
  status: IntegrationStatus;
  lastSync: string;
}

export interface NotificationItem {
  id: string;
  at: string;
  kind: 'submitted' | 'blocked' | 'rejected' | 'warning' | 'late';
  recordId: string;
  vars: Record<string, string>;
}

export const CLOSE = {
  period: { year: 2026, month: 11 },
  currentDay: 3,
  days: [
    { day: 1, date: '2026-11-25' },
    { day: 2, date: '2026-11-26' },
    { day: 3, date: '2026-11-27' },
    { day: 4, date: '2026-11-30' },
    { day: 5, date: '2026-12-01' },
  ],
  today: '2026-11-27',
};

export const PEOPLE: Person[] = [
  { id: 'thomas', name: 'Thomas Petit', role: 'cfo', site: 'Lyon', selectable: true },
  { id: 'julie', name: 'Julie Moreau', role: 'senior_accountant', site: 'Lyon', selectable: true },
  { id: 'karim', name: 'Karim Benali', role: 'management_accountant', site: 'Grenoble', selectable: true },
  { id: 'paul', name: 'Paul Girard', role: 'internal_audit', site: 'Lyon', selectable: true },
  { id: 'anne', name: 'Anne Leroy', role: 'ap_accountant', site: 'Annecy', selectable: false },
];

export const DEFAULT_PERSON_ID = 'julie';

const SRC = 'Xero - accounting / November close checklist';
const tk = (id: string, title: string, ownerId: string, dueDay: number, status: TaskStatus, blockerNote?: string): Task => ({
  id, title, ownerId, dueDay, status, blockerNote, source: SRC,
});

export const SEED_TASKS: Task[] = [
  tk('CL-01', 'Bank reconciliation – main account', 'thomas', 1, 'done'),
  tk('CL-02', 'Bank reconciliation – fleet card', 'julie', 1, 'done'),
  tk('CL-03', 'Accruals – utilities', 'karim', 1, 'done'),
  tk('CL-04', 'Accruals – subcontractors', 'anne', 1, 'done'),
  tk('CL-05', 'Payroll journal', 'julie', 1, 'done'),
  tk('CL-06', 'Fixed asset depreciation', 'thomas', 2, 'in_progress'),
  tk('CL-07', 'Prepayments review', 'julie', 2, 'done'),
  tk('CL-08', 'Intercompany recharges', 'karim', 2, 'in_progress'),
  tk('CL-09', 'AP cut-off', 'anne', 2, 'done'),
  tk('CL-10', 'AR ageing review', 'julie', 2, 'in_progress'),
  tk('CL-11', 'VAT return prep', 'thomas', 3, 'not_started'),
  tk('CL-12', 'Inventory count – Lyon', 'julie', 3, 'not_started'),
  tk('CL-13', 'Inventory count – Grenoble', 'karim', 3, 'not_started'),
  tk('CL-14', 'Revenue recognition – contracts', 'anne', 3, 'not_started'),
  tk('CL-15', 'WIP valuation', 'julie', 3, 'not_started'),
  tk('CL-16', 'Fleet insurance claim accrual', 'thomas', 4, 'blocked', 'Waiting for the insurer to confirm the van claim amount'),
  tk('CL-17', 'Cost centre variance commentary', 'julie', 4, 'not_started'),
  tk('CL-18', 'Management pack draft', 'karim', 4, 'not_started'),
  tk('CL-19', 'Cash forecast update', 'anne', 4, 'not_started'),
  tk('CL-20', 'Credit note review', 'julie', 4, 'not_started'),
  tk('CL-21', 'Provision review', 'thomas', 5, 'not_started'),
  tk('CL-22', 'Expense claims cut-off', 'julie', 5, 'not_started'),
  tk('CL-23', 'Capex review', 'karim', 5, 'not_started'),
  tk('CL-24', 'Board pack review', 'anne', 5, 'not_started'),
  tk('CL-25', 'Close sign-off', 'julie', 5, 'not_started'),
];

const M365 = 'Microsoft 365';
export const SEED_EVIDENCE: Evidence[] = [
  { id: 'EV-001', taskId: 'CL-01', name: 'BankRec_Main_BNP_Nov26.xlsx', size: 184320, addedBy: 'thomas', at: '2026-11-25T11:42:00', source: M365 },
  { id: 'EV-002', taskId: 'CL-01', name: 'BNP_statement_30Nov26.pdf', size: 412877, addedBy: 'thomas', at: '2026-11-25T11:44:00', source: M365 },
  { id: 'EV-003', taskId: 'CL-02', name: 'FleetCard_TotalEnergies_Rec_Nov26.xlsx', size: 96512, addedBy: 'julie', at: '2026-11-25T14:08:00', source: M365 },
  { id: 'EV-004', taskId: 'CL-03', name: 'Utilities_accrual_EDF_Engie_Nov26.xlsx', size: 71680, addedBy: 'karim', at: '2026-11-25T15:21:00', source: M365 },
  { id: 'EV-005', taskId: 'CL-04', name: 'Subcontractor_accruals_by_site_Nov26.xlsx', size: 133120, addedBy: 'anne', at: '2026-11-25T16:47:00', source: M365 },
  { id: 'EV-006', taskId: 'CL-04', name: 'PO_open_list_Annecy_Grenoble.csv', size: 28934, addedBy: 'anne', at: '2026-11-25T16:49:00', source: M365 },
  { id: 'EV-007', taskId: 'CL-05', name: 'Payroll_journal_Nov26_Silae_export.pdf', size: 251904, addedBy: 'julie', at: '2026-11-25T17:30:00', source: M365 },
  { id: 'EV-008', taskId: 'CL-07', name: 'Prepayments_schedule_Nov26.xlsx', size: 64512, addedBy: 'julie', at: '2026-11-26T12:15:00', source: M365 },
  { id: 'EV-009', taskId: 'CL-09', name: 'AP_cutoff_GRNI_review_Nov26.xlsx', size: 118784, addedBy: 'anne', at: '2026-11-26T16:02:00', source: M365 },
];

const rem = (taskTitle: string) => taskTitle;
export const SEED_COMMS: Communication[] = [
  {
    id: 'COM-0141', type: 'reminder', closeDay: 2, linkedTaskIds: ['CL-09'],
    recipientName: 'Anne Leroy', recipientEmail: 'anne.leroy@kestrel-facilities.fr',
    subject: `Reminder: CL-09 ${rem('AP cut-off')} due today (Day 2)`,
    body: 'Hi Anne,\n\nA quick reminder that CL-09 AP cut-off is due today, Day 2 of the November close. Could you upload the GRNI review to the evidence folder once complete so Thomas can review it tomorrow morning?\n\nThanks,\nJulie',
    status: 'approved', createdBy: 'julie', lastEditedBy: 'julie',
    createdAt: '2026-11-26T09:12:00', updatedAt: '2026-11-26T09:20:00', submittedAt: '2026-11-26T09:21:00',
    decidedAt: '2026-11-26T09:48:00', decidedBy: 'thomas', aiAssisted: false,
    history: [
      { at: '2026-11-26T09:12:00', by: 'julie', action: 'created' },
      { at: '2026-11-26T09:21:00', by: 'julie', action: 'submitted' },
      { at: '2026-11-26T09:48:00', by: 'thomas', action: 'approved' },
    ],
  },
  {
    id: 'COM-0142', type: 'status_note', closeDay: 2, linkedTaskIds: ['CL-06', 'CL-08', 'CL-10'],
    recipientName: 'Thomas Petit', recipientEmail: 'thomas.petit@kestrel-facilities.fr',
    subject: 'November 2026 close – Day 2 status',
    body: 'Thomas,\n\nEnd of Day 2: 7 of 25 tasks are done (28%). All Day 1 tasks are closed with evidence.\n\nStill open from Day 2: CL-06 Fixed asset depreciation (Thomas Petit), CL-08 Intercompany recharges (Karim Benali) and CL-10 AR ageing review (Julie Moreau). These will roll into Day 3 as late if not closed tonight.\n\nCL-16 Fleet insurance claim accrual is now blocked: we are waiting for the insurer to confirm the van claim amount.\n\nKarim',
    status: 'approved', createdBy: 'karim', lastEditedBy: 'karim',
    createdAt: '2026-11-26T17:35:00', updatedAt: '2026-11-26T17:52:00', submittedAt: '2026-11-26T17:54:00',
    decidedAt: '2026-11-26T18:10:00', decidedBy: 'thomas', aiAssisted: true,
    history: [
      { at: '2026-11-26T17:35:00', by: 'karim', action: 'created' },
      { at: '2026-11-26T17:38:00', by: 'karim', action: 'ai_draft' },
      { at: '2026-11-26T17:54:00', by: 'karim', action: 'submitted' },
      { at: '2026-11-26T18:10:00', by: 'thomas', action: 'approved' },
    ],
  },
  {
    id: 'COM-0143', type: 'reminder', closeDay: 2, linkedTaskIds: ['CL-10'],
    recipientName: 'Julie Moreau', recipientEmail: 'julie.moreau@kestrel-facilities.fr',
    subject: 'CL-10 AR ageing review – overdue',
    body: 'Julie,\n\nCL-10 AR ageing review is overdue. Please finish it today.\n\nKarim',
    status: 'rejected', createdBy: 'karim', lastEditedBy: 'karim',
    createdAt: '2026-11-26T15:05:00', updatedAt: '2026-11-26T15:05:00', submittedAt: '2026-11-26T15:07:00',
    decidedAt: '2026-11-26T15:40:00', decidedBy: 'thomas',
    rejectReason: 'CL-10 is due today, not overdue yet. Rephrase as a Day 2 reminder and mention the Grenoble customer disputes we discussed.',
    aiAssisted: false,
    history: [
      { at: '2026-11-26T15:05:00', by: 'karim', action: 'created' },
      { at: '2026-11-26T15:07:00', by: 'karim', action: 'submitted' },
      { at: '2026-11-26T15:40:00', by: 'thomas', action: 'rejected', note: 'CL-10 is due today, not overdue yet. Rephrase as a Day 2 reminder and mention the Grenoble customer disputes we discussed.' },
    ],
  },
  {
    id: 'COM-0144', type: 'reminder', closeDay: 3, linkedTaskIds: ['CL-08'],
    recipientName: 'Karim Benali', recipientEmail: 'karim.benali@kestrel-facilities.fr',
    subject: 'CL-08 Intercompany recharges – now late (due Day 2)',
    body: 'Hi Karim,\n\nCL-08 Intercompany recharges was due on Day 2 and is still in progress. The management pack (CL-18, Day 4) depends on it. Could you confirm when the Grenoble and Annecy recharges will be posted and upload the recharge schedule as evidence?\n\nThanks,\nJulie',
    status: 'submitted', createdBy: 'julie', lastEditedBy: 'julie',
    createdAt: '2026-11-27T08:41:00', updatedAt: '2026-11-27T08:55:00', submittedAt: '2026-11-27T09:02:00',
    aiAssisted: true,
    history: [
      { at: '2026-11-27T08:41:00', by: 'julie', action: 'created' },
      { at: '2026-11-27T08:43:00', by: 'julie', action: 'ai_draft' },
      { at: '2026-11-27T08:55:00', by: 'julie', action: 'edited' },
      { at: '2026-11-27T09:02:00', by: 'julie', action: 'submitted' },
    ],
  },
  {
    id: 'COM-0145', type: 'reminder', closeDay: 3, linkedTaskIds: ['CL-16'],
    recipientName: 'Thomas Petit', recipientEmail: 'thomas.petit@kestrel-facilities.fr',
    subject: 'CL-16 Fleet insurance claim accrual – insurer confirmation',
    body: 'Thomas,\n\nCL-16 is still blocked: we are waiting for the insurer to confirm the van claim amount. Could you chase the broker today? If there is no answer by Monday morning (Day 4), we suggest accruing on the repair quote and truing up in December.\n\nKarim',
    status: 'draft', createdBy: 'karim', lastEditedBy: 'karim',
    createdAt: '2026-11-27T09:30:00', updatedAt: '2026-11-27T09:30:00', aiAssisted: false,
    history: [{ at: '2026-11-27T09:30:00', by: 'karim', action: 'created' }],
  },
  {
    id: 'COM-0146', type: 'status_note', closeDay: 3, linkedTaskIds: ['CL-06', 'CL-08', 'CL-10', 'CL-16'],
    recipientName: 'Thomas Petit', recipientEmail: 'thomas.petit@kestrel-facilities.fr',
    subject: 'November 2026 close – Day 3 status',
    body: 'Thomas,\n\nDay 3 of the November close: 7 of 25 tasks done (28% complete).\n\nLate (due Day 2, still open):\n- Thomas Petit – CL-06 Fixed asset depreciation\n- Karim Benali – CL-08 Intercompany recharges\n- Julie Moreau – CL-10 AR ageing review\n\nBlocked: CL-16 Fleet insurance claim accrual – waiting for the insurer to confirm the van claim amount.\n\nFive tasks are due today (CL-11 to CL-15), none started yet.\n\nJulie',
    status: 'draft', createdBy: 'julie', lastEditedBy: 'julie',
    createdAt: '2026-11-27T09:45:00', updatedAt: '2026-11-27T09:45:00', aiAssisted: false,
    history: [{ at: '2026-11-27T09:45:00', by: 'julie', action: 'created' }],
  },
];

let n = 0;
const role = (pid: string) => PEOPLE.find((p) => p.id === pid)!.role;
const a = (at: string, personId: string, action: AuditAction, recordId: string, valueKind?: ValueKind, before?: string, after?: string, note?: string): AuditEntry => ({
  id: `AU-${String(++n).padStart(4, '0')}`, at, personId, role: role(personId), action, recordId, valueKind, before, after, note,
});

export const SEED_AUDIT: AuditEntry[] = [
  a('2026-11-25T08:02:00', 'julie', 'integration_refresh', 'Xero', 'integrationStatus', 'syncing', 'connected'),
  a('2026-11-25T08:30:00', 'thomas', 'task_status', 'CL-01', 'taskStatus', 'not_started', 'in_progress'),
  a('2026-11-25T09:05:00', 'julie', 'task_status', 'CL-02', 'taskStatus', 'not_started', 'in_progress'),
  a('2026-11-25T09:40:00', 'karim', 'task_status', 'CL-03', 'taskStatus', 'not_started', 'in_progress'),
  a('2026-11-25T11:42:00', 'thomas', 'evidence_added', 'CL-01', 'text', undefined, 'BankRec_Main_BNP_Nov26.xlsx'),
  a('2026-11-25T11:44:00', 'thomas', 'evidence_added', 'CL-01', 'text', undefined, 'BNP_statement_30Nov26.pdf'),
  a('2026-11-25T11:46:00', 'thomas', 'task_status', 'CL-01', 'taskStatus', 'in_progress', 'done'),
  a('2026-11-25T14:08:00', 'julie', 'evidence_added', 'CL-02', 'text', undefined, 'FleetCard_TotalEnergies_Rec_Nov26.xlsx'),
  a('2026-11-25T14:10:00', 'julie', 'task_status', 'CL-02', 'taskStatus', 'in_progress', 'done'),
  a('2026-11-25T15:21:00', 'karim', 'evidence_added', 'CL-03', 'text', undefined, 'Utilities_accrual_EDF_Engie_Nov26.xlsx'),
  a('2026-11-25T15:23:00', 'karim', 'task_status', 'CL-03', 'taskStatus', 'in_progress', 'done'),
  a('2026-11-25T16:47:00', 'anne', 'evidence_added', 'CL-04', 'text', undefined, 'Subcontractor_accruals_by_site_Nov26.xlsx'),
  a('2026-11-25T16:49:00', 'anne', 'evidence_added', 'CL-04', 'text', undefined, 'PO_open_list_Annecy_Grenoble.csv'),
  a('2026-11-25T16:52:00', 'anne', 'task_status', 'CL-04', 'taskStatus', 'not_started', 'done'),
  a('2026-11-25T17:30:00', 'julie', 'evidence_added', 'CL-05', 'text', undefined, 'Payroll_journal_Nov26_Silae_export.pdf'),
  a('2026-11-25T17:33:00', 'julie', 'task_status', 'CL-05', 'taskStatus', 'not_started', 'done'),
  a('2026-11-26T08:15:00', 'thomas', 'task_status', 'CL-06', 'taskStatus', 'not_started', 'in_progress'),
  a('2026-11-26T08:50:00', 'karim', 'task_status', 'CL-08', 'taskStatus', 'not_started', 'in_progress'),
  a('2026-11-26T09:12:00', 'julie', 'comm_created', 'COM-0141', 'commStatus', undefined, 'draft'),
  a('2026-11-26T09:21:00', 'julie', 'comm_submitted', 'COM-0141', 'commStatus', 'draft', 'submitted'),
  a('2026-11-26T09:48:00', 'thomas', 'comm_approved', 'COM-0141', 'commStatus', 'submitted', 'approved'),
  a('2026-11-26T10:05:00', 'julie', 'task_status', 'CL-10', 'taskStatus', 'not_started', 'in_progress'),
  a('2026-11-26T12:15:00', 'julie', 'evidence_added', 'CL-07', 'text', undefined, 'Prepayments_schedule_Nov26.xlsx'),
  a('2026-11-26T12:17:00', 'julie', 'task_status', 'CL-07', 'taskStatus', 'not_started', 'done'),
  a('2026-11-26T14:20:00', 'thomas', 'blocker_set', 'CL-16', 'taskStatus', 'not_started', 'blocked', 'Waiting for the insurer to confirm the van claim amount'),
  a('2026-11-26T15:05:00', 'karim', 'comm_created', 'COM-0143', 'commStatus', undefined, 'draft'),
  a('2026-11-26T15:07:00', 'karim', 'comm_submitted', 'COM-0143', 'commStatus', 'draft', 'submitted'),
  a('2026-11-26T15:40:00', 'thomas', 'comm_rejected', 'COM-0143', 'commStatus', 'submitted', 'rejected', 'CL-10 is due today, not overdue yet. Rephrase as a Day 2 reminder and mention the Grenoble customer disputes we discussed.'),
  a('2026-11-26T16:02:00', 'anne', 'evidence_added', 'CL-09', 'text', undefined, 'AP_cutoff_GRNI_review_Nov26.xlsx'),
  a('2026-11-26T16:05:00', 'anne', 'task_status', 'CL-09', 'taskStatus', 'not_started', 'done'),
  a('2026-11-26T17:35:00', 'karim', 'comm_created', 'COM-0142', 'commStatus', undefined, 'draft'),
  a('2026-11-26T17:38:00', 'karim', 'ai_draft', 'COM-0142'),
  a('2026-11-26T17:54:00', 'karim', 'comm_submitted', 'COM-0142', 'commStatus', 'draft', 'submitted'),
  a('2026-11-26T18:10:00', 'thomas', 'comm_approved', 'COM-0142', 'commStatus', 'submitted', 'approved'),
  a('2026-11-27T08:05:00', 'karim', 'integration_refresh', 'Xero', 'integrationStatus', 'syncing', 'connected'),
  a('2026-11-27T08:38:00', 'julie', 'role_switch', 'Julie Moreau', 'role', 'management_accountant', 'senior_accountant'),
  a('2026-11-27T08:41:00', 'julie', 'comm_created', 'COM-0144', 'commStatus', undefined, 'draft'),
  a('2026-11-27T08:43:00', 'julie', 'ai_draft', 'COM-0144'),
  a('2026-11-27T08:55:00', 'julie', 'comm_edited', 'COM-0144', 'text', undefined, undefined, 'Body'),
  a('2026-11-27T09:02:00', 'julie', 'comm_submitted', 'COM-0144', 'commStatus', 'draft', 'submitted'),
  a('2026-11-27T09:30:00', 'karim', 'comm_created', 'COM-0145', 'commStatus', undefined, 'draft'),
  a('2026-11-27T09:45:00', 'julie', 'comm_created', 'COM-0146', 'commStatus', undefined, 'draft'),
];

export const SEED_INTEGRATIONS: Integration[] = [
  { id: 'xero', name: 'Xero', status: 'connected', lastSync: '2026-11-27T08:05:00' },
  { id: 'gmail', name: 'Gmail', status: 'syncing', lastSync: '2026-11-27T07:52:00' },
  { id: 'm365', name: 'Microsoft 365', status: 'warning', lastSync: '2026-11-26T18:20:00' },
  { id: 'replit_ai', name: 'Replit AI', status: 'connected', lastSync: '2026-11-27T08:43:00' },
];

export const SEED_NOTIFICATIONS: NotificationItem[] = [
  { id: 'N-5', at: '2026-11-27T09:02:00', kind: 'submitted', recordId: 'COM-0144', vars: { id: 'COM-0144', person: 'Julie Moreau' } },
  { id: 'N-4', at: '2026-11-27T08:00:00', kind: 'late', recordId: 'CL-06', vars: { ids: 'CL-06, CL-08, CL-10' } },
  { id: 'N-3', at: '2026-11-26T18:20:00', kind: 'warning', recordId: 'm365', vars: { name: 'Microsoft 365' } },
  { id: 'N-2', at: '2026-11-26T15:40:00', kind: 'rejected', recordId: 'COM-0143', vars: { id: 'COM-0143', person: 'Thomas Petit' } },
  { id: 'N-1', at: '2026-11-26T14:20:00', kind: 'blocked', recordId: 'CL-16', vars: { id: 'CL-16' } },
];
