export type RoleCode = 'director' | 'analyst' | 'legal' | 'auditor';
export type Rule = 'insurance' | 'safety_certificate' | 'dpa';
export type Issue = 'expired' | 'missing';
export type ApprovalStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type Column = 'open' | 'evidence_received' | 'resolved';
export type IntegrationId = 'sap' | 'docusign' | 'm365' | 'gmail' | 'ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export type AuditAction =
  | 'create' | 'edit' | 'ai_draft' | 'submit' | 'approve' | 'reject' | 'run_checks'
  | 'role_switch' | 'integration_refresh' | 'reset' | 'export';

export const RULES: Rule[] = ['insurance', 'safety_certificate', 'dpa'];

export interface Person { id: string; firstName: string; lastName: string; role: RoleCode }

export interface Supplier {
  id: string;
  name: string;
  category: string;
  site: string;
  sapVendor: string;
  annualSpend: number;
  contactEmail: string;
  ownerId: string;
  insuranceExpiry: string;
  insurer: string;
  policyNumber: string;
  safetyCertificate: boolean;
  safetyRef: string | null;
  safetyIssuer: string | null;
  safetyIssueDate: string | null;
  dpaSigned: boolean;
  docusignEnvelope: string | null;
  dpaSignedDate: string | null;
  superseded: SupersededRecord[];
}

export interface Evidence {
  documentType: Rule;
  reference: string;
  effectiveDate: string;
  expiryDate: string;
  addedBy: string;
  addedAt: string;
}

export interface OriginalRecord {
  rule: Rule;
  status: 'expired' | 'missing' | 'on_file';
  reference: string | null;
  date: string | null;
}

export interface SupersededRecord {
  gapId: string;
  rule: Rule;
  original: OriginalRecord;
  replacement: Evidence;
  approvedBy: string;
  approvedAt: string;
}

export interface Revision {
  at: string;
  by: string;
  kind: AuditAction | 'evidence';
  fields?: string[];
  note?: string;
}

export interface Packet {
  requestSubject: string;
  requestText: string;
  aiDrafted: boolean;
  evidence: Evidence | null;
  approvalStatus: ApprovalStatus;
  createdBy: string;
  createdAt: string;
  lastEditedBy: string;
  lastEditedAt: string;
  submittedBy: string | null;
  submittedAt: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  rejectionReason: string | null;
  history: Revision[];
}

export interface Gap {
  id: string;
  supplierId: string;
  rule: Rule;
  issue: Issue;
  detectedAt: string;
  ownerId: string;
  dueDate: string;
  resolvedAt: string | null;
  packet: Packet;
}

export type ValueKind =
  | 'text' | 'date' | 'datetime' | 'status' | 'role' | 'rule' | 'column' | 'language'
  | 'person' | 'number' | 'integrationStatus' | 'bool';

export interface Change {
  field: string;
  kind: ValueKind;
  before: string | number | boolean | null;
  after: string | number | boolean | null;
}

export interface AuditEntry {
  id: string;
  ts: string;
  personId: string;
  role: RoleCode;
  action: AuditAction;
  recordType: 'supplier' | 'gap' | 'packet' | 'check_run' | 'person' | 'integration' | 'workspace' | 'audit';
  recordId: string;
  recordLabel: string;
  changes: Change[];
}

export interface Integration {
  id: IntegrationId;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
}

export interface LastRun { reviewDate: string; runAt: string; runBy: string }

export interface State {
  version: 3;
  suppliers: Supplier[];
  gaps: Gap[];
  integrations: Integration[];
  lastRun: LastRun;
  currentPersonId: string;
  selectedReviewDate: string;
  audit: AuditEntry[];
  aiDrafts: number;
  readNotifications: string[];
}
