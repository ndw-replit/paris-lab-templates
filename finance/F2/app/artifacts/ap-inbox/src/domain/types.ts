import type { TranslationKey } from '@/i18n/translations';

export type PersonId = 'thomas' | 'julie' | 'hugo' | 'paul';
export type RoleCode = 'cfo' | 'ap_accountant' | 'procurement_lead' | 'internal_audit';

export interface Person {
  id: PersonId;
  name: string;
  role: RoleCode;
  email: string;
  initials: string;
}

export interface Supplier {
  name: string;
  email: string;
  category: string;
}

/** Values exactly as received from Xero / the mailbox. Never edited. */
export interface ReceivedValues {
  supplier: string;
  poNumber: string | null;
  amount: number;
  invoiceDate: string; // ISO yyyy-mm-dd
  description: string;
}

/** Editable extracted fields (start equal to the received values). */
export type ExtractedValues = ReceivedValues;
export type ExtractedField = keyof ExtractedValues;

export interface Invoice {
  /** Record key: invoice number + received date (keeps both INV-FIL-8801 entries). */
  key: string;
  invoiceNumber: string;
  receivedDate: string; // ISO yyyy-mm-dd
  site: string;
  ownerId: PersonId;
  documentName: string;
  sourceStatus: 'received';
  received: ReceivedValues;
  current: ExtractedValues;
  /** PO linked during review (separate from the PO printed on the invoice). */
  linkedPo: string | null;
  emailIds: string[];
  lastEditedBy: PersonId | null;
  lastEditedAt: string | null;
}

export interface PurchaseOrder {
  poNumber: string;
  supplier: string;
  amount: number;
  poDate: string;
  costCentre: string;
}

export interface Email {
  id: string;
  fromName: string;
  from: string;
  toName: string;
  to: string;
  date: string; // ISO datetime (local)
  subject: string;
  body: string;
  attachments: string[];
  invoiceKeys: string[];
  mailbox: 'ap' | 'internal';
}

export type EvidenceKind = 'email' | 'document' | 'note' | 'call';

export interface Evidence {
  id: string;
  invoiceKey: string;
  kind: EvidenceKind;
  title: string;
  note: string;
  addedBy: PersonId;
  addedAt: string;
}

export type ExceptionReason = 'over_tolerance' | 'missing_po' | 'duplicate' | 'po_not_found';

export interface MatchResult {
  invoiceKey: string;
  /** PO used for matching: linked PO, else the PO on the invoice. */
  effectivePo: string | null;
  poAmount: number | null;
  varianceEur: number | null;
  variancePct: number | null;
  /** Exceptions stay flagged until an approved decision, even if a re-run no longer finds them. */
  flagged: boolean;
  reason: ExceptionReason | null;
  /** What the latest run found on current values (null = within policy). */
  latestFinding: ExceptionReason | null;
  duplicateOfKey: string | null;
  overpaymentEur: number;
  missingPoEur: number;
  exposureEur: number;
}

export interface MatchingRun {
  periodId: string;
  runAt: string;
  runBy: PersonId;
  results: Record<string, MatchResult>;
}

export type ResolutionAction = 'hold' | 'request_correction' | 'confirm_po' | 'release';
export type ResolutionStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

export interface Resolution {
  id: string;
  invoiceKey: string;
  action: ResolutionAction;
  explanation: string;
  releaseJustification: string;
  status: ResolutionStatus;
  aiAssisted: boolean;
  createdBy: PersonId;
  createdAt: string;
  lastEditedBy: PersonId;
  lastEditedAt: string;
  submittedBy: PersonId | null;
  submittedAt: string | null;
  decidedBy: PersonId | null;
  decidedAt: string | null;
  decisionComment: string;
  rejectionReason: string;
}

export type ReviewStatus = 'matched' | 'open' | ResolutionStatus;
export type PaymentDecision = 'auto_cleared' | 'held' | 'awaiting_correction' | 'cleared_by_approval';

export type AuditAction =
  | 'create'
  | 'edit'
  | 'ai_draft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'role_switch'
  | 'integration_refresh'
  | 'reset'
  | 'run_matching'
  | 'export';

export type AuditValue =
  | { kind: 'text'; value: string }
  | { kind: 'key'; key: TranslationKey }
  | { kind: 'money'; value: number }
  | { kind: 'date'; value: string }
  | { kind: 'datetime'; value: string }
  | { kind: 'person'; personId: PersonId }
  | { kind: 'number'; value: number };

export type AuditRecordType =
  | 'invoice'
  | 'resolution'
  | 'evidence'
  | 'integration'
  | 'workspace'
  | 'session'
  | 'matching'
  | 'audit';

export interface AuditRecordRef {
  type: AuditRecordType;
  /** Stable id (invoice key, resolution id, integration id...). */
  id: string;
  /** Invoice the record belongs to, when relevant (for labels and links). */
  invoiceKey?: string;
  /** Plain data label (integration name, period id...). */
  label?: string;
}

/** Append-only. There is no API to edit or delete an entry. */
export interface AuditEntry {
  id: string;
  seq: number;
  ts: string;
  personId: PersonId;
  role: RoleCode;
  action: AuditAction;
  record: AuditRecordRef;
  field?: TranslationKey;
  before?: AuditValue | null;
  after?: AuditValue | null;
  note?: AuditValue | null;
}

export type IntegrationId = 'xero' | 'gmail' | 'm365' | 'replit_ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';

export interface Integration {
  id: IntegrationId;
  name: string;
  scopeKey: TranslationKey;
  /** Status when idle; "syncing" is shown only while a refresh runs. */
  baseStatus: Exclude<IntegrationStatus, 'syncing'>;
  status: IntegrationStatus;
  warningKey: TranslationKey | null;
  lastSync: string;
  recordsSynced: number;
  recordsUnitKey: TranslationKey;
}

export interface NotificationItem {
  id: string;
  ts: string;
  key: TranslationKey;
  params: {
    person?: PersonId;
    invoiceKey?: string;
    count?: number;
    system?: string;
  };
  read: boolean;
  href?: string;
}

export interface Period {
  id: string; // yyyy-mm
  labelKey: TranslationKey;
}

export interface WorkspaceData {
  seedVersion: number;
  invoices: Invoice[];
  purchaseOrders: PurchaseOrder[];
  suppliers: Supplier[];
  emails: Email[];
  evidence: Evidence[];
  resolutions: Resolution[];
  matching: MatchingRun;
  audit: AuditEntry[];
  notifications: NotificationItem[];
  integrations: Integration[];
}

export type Check =
  | { allowed: true }
  | { allowed: false; reasonKey: TranslationKey; params?: Record<string, string | number> };

export type ActionResult =
  | { ok: true; messageKey?: TranslationKey; params?: Record<string, string | number> }
  | { ok: false; reasonKey: TranslationKey; params?: Record<string, string | number> };
