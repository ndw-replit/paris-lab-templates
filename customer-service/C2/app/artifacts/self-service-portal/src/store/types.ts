export type Role = 'lead' | 'agent' | 'editor' | 'auditor';
export type ItemStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type BookingStatus = 'scheduled' | 'en_route' | 'on_site' | 'completed';
export type Topic = 'technician_status' | 'moving_a_visit' | 'downloading_an_invoice';
export type HandoffReason = 'new_fault' | 'contract_question' | 'complaint' | 'invoice_dispute';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export type MonthKey = '2026-08' | '2026-09' | '2026-10';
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
  | 'download'
  | 'handoff_send'
  | 'scenario_save';
export type RecordType =
  | 'article'
  | 'change_request'
  | 'invoice'
  | 'handoff'
  | 'integration'
  | 'scenario'
  | 'person'
  | 'workspace';

export interface Person {
  id: string;
  name: string;
  role: Role;
  site: string;
}

export interface VisitWindow {
  date: string; // YYYY-MM-DD
  start: string; // HH:MM
  end: string;
}

export interface Booking {
  ref: string;
  customer: string;
  technician: string;
  window: VisitWindow;
  status: BookingStatus;
  invoiceRef: string;
}

export interface Invoice {
  ref: string;
  bookingRef: string;
  customer: string;
  issueDate: string;
  copyAvailable: boolean;
}

export interface CallReason {
  label: string;
  calls: number;
  aht: number;
  inScope: boolean;
}

interface Governed {
  ref: string;
  status: ItemStatus;
  createdBy: string; // person name
  lastEditedBy: string;
  createdAt: string;
  submittedAt?: string;
  decidedBy?: string;
  decidedAt?: string;
  rejectReason?: string;
}

export interface Article extends Governed {
  question: string;
  topic: Topic;
  author: string;
  reviewDate: string;
  body: string;
}

export interface ChangeRequest extends Governed {
  bookingRef: string;
  currentWindow: VisitWindow;
  requestedWindow: VisitWindow;
  note: string;
}

export interface Handoff {
  ref: string;
  reason: HandoffReason;
  reference: string;
  message: string;
  createdBy: string;
  createdAt: string;
}

export interface Integration {
  id: string;
  name: string;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
  warningRef?: string;
}

export interface Scenario {
  id: string;
  name: string;
  month: MonthKey;
  adoption: number;
  callsFreed: number;
  hoursFreed: number;
  createdBy: string;
  createdAt: string;
}

export interface Change {
  field: string;
  before?: string | null;
  after?: string | null;
}

export interface AuditEntry {
  id: string;
  ts: string; // YYYY-MM-DDTHH:MM:SS
  person: string;
  role: Role;
  action: AuditAction;
  recordType: RecordType;
  recordRef: string;
  changes: Change[];
}

export interface WorkspaceState {
  version: number;
  bookings: Booking[];
  invoices: Invoice[];
  articles: Article[];
  changeRequests: ChangeRequest[];
  handoffs: Handoff[];
  integrations: Integration[];
  scenarios: Scenario[];
  audit: AuditEntry[];
}
