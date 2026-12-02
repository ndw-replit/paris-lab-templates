export type Lang = 'en' | 'fr';
export type RoleCode = 'it_director' | 'pm' | 'planner' | 'audit';
export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  role: RoleCode;
}

/** Text recorded in both UI languages (issue logs, structure notes). */
export interface Bi {
  en: string;
  fr: string;
}

export type Department =
  | 'field_ops'
  | 'finance'
  | 'compliance'
  | 'sales'
  | 'hr'
  | 'customer_service'
  | 'procurement'
  | 'office_admin'
  | 'hse';
export const DEPARTMENTS: Department[] = ['field_ops', 'finance', 'compliance', 'sales', 'hr', 'customer_service', 'procurement', 'office_admin', 'hse'];

export type MacroKind = 'macros' | 'linked' | 'none';
export const MACRO_KINDS: MacroKind[] = ['macros', 'linked', 'none'];

/** Critical process the spreadsheet feeds; null = not critical. */
export type Criticality =
  | 'customer_visits'
  | 'supplier_payments'
  | 'legal_inspections'
  | 'customer_contracts'
  | 'payroll'
  | 'staff_certification'
  | 'board_reporting'
  | 'site_access'
  | 'stock_replenishment'
  | 'vehicle_compliance';
export const CRITICALITIES: Criticality[] = [
  'customer_visits',
  'supplier_payments',
  'legal_inspections',
  'customer_contracts',
  'payroll',
  'staff_certification',
  'board_reporting',
  'site_access',
  'stock_replenishment',
  'vehicle_compliance',
];

export type SheetStatus = 'inventoried' | 'request_drafted' | 'submitted' | 'approved_for_build' | 'live';
export const SHEET_STATUSES: SheetStatus[] = ['inventoried', 'request_drafted', 'submitted', 'approved_for_build', 'live'];

export type RiskBand = 'high' | 'medium' | 'low';
export const RISK_BANDS: RiskBand[] = ['high', 'medium', 'low'];
export type RiskFactor = 'noBackup' | 'macros' | 'users' | 'errors' | 'critical';
export const RISK_FACTORS: RiskFactor[] = ['noBackup', 'macros', 'users', 'errors', 'critical'];

export type Frequency = 'daily' | 'weekly' | 'monthly' | 'quarterly';

export interface SheetMacro {
  name: string;
  purpose: Bi;
}
export interface SheetIssue {
  id: string;
  date: string;
  description: Bi;
  impact: Bi;
}
export interface SheetUsage {
  team: string;
  frequency: Frequency;
  users: number;
}
export interface LiveApp {
  appName: string;
  owner: string;
  liveDate: string;
  users: number;
  hoursBefore: number;
  hoursAfter: number;
  errorsBefore: number;
  errorsSince: number;
  /** Measured hours a month after go-live, by month (YYYY-MM). */
  measurements: { month: string; hours: number }[];
}

export interface Spreadsheet {
  id: string;
  name: string;
  department: Department;
  owner: string;
  backupOwner: string | null;
  users: number;
  macroKind: MacroKind;
  errors90d: number;
  criticality: Criticality | null;
  hours: number;
  status: SheetStatus;
  location: string;
  tabs: string[];
  columns: string[];
  macros: SheetMacro[];
  notes: Bi | null;
  issues: SheetIssue[];
  usage: SheetUsage[];
  liveApp: LiveApp | null;
}

export type RequestStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export const REQUEST_STATUSES: RequestStatus[] = ['draft', 'submitted', 'approved', 'rejected'];

export interface SpecItem {
  name: string;
  description: string;
}
export interface AppSpec {
  purpose: string;
  pages: SpecItem[];
  roles: SpecItem[];
  dataFields: SpecItem[];
  approvalStep: string;
  retirementChecks: string[];
  language: Lang;
  aiModel: string | null;
  aiDraftedAt: string | null;
  editedBy: string;
  editedAt: string;
}
export interface RequestHistory {
  at: string;
  by: string;
  action: AuditAction;
  from?: RequestStatus;
  to?: RequestStatus;
  note?: string;
}
export interface RebuildRequest {
  id: string;
  sheetId: string;
  appName: string;
  status: RequestStatus;
  spec: AppSpec | null;
  dataOwner: string;
  backupOwner: string | null;
  hoursBefore: number;
  hoursTarget: number;
  errorsBefore: number;
  errorsTarget: number;
  plannedLive: string | null;
  createdBy: string;
  createdAt: string;
  lastEditedBy: string;
  lastEditedAt: string;
  submittedBy: string | null;
  submittedAt: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  rejectionReason: string | null;
  liveDate: string | null;
  history: RequestHistory[];
}

export type IntegrationId = 'm365' | 'entra' | 'jira' | 'replit_ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export interface Integration {
  id: IntegrationId;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
}

export type AuditAction =
  | 'import'
  | 'create'
  | 'edit'
  | 'ai_draft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'go_live'
  | 'record_hours'
  | 'role_switch'
  | 'integration_refresh'
  | 'reset';
export const AUDIT_ACTIONS: AuditAction[] = [
  'import',
  'create',
  'edit',
  'ai_draft',
  'submit',
  'approve',
  'reject',
  'go_live',
  'record_hours',
  'role_switch',
  'integration_refresh',
  'reset',
];
export type ValueKind = 'sheetStatus' | 'requestStatus' | 'criticality' | 'integrationStatus' | 'person' | 'date' | 'number' | 'text';
export type FieldCode =
  | 'status'
  | 'backupOwner'
  | 'users'
  | 'errors90d'
  | 'hours'
  | 'criticality'
  | 'riskScore'
  | 'issue'
  | 'threshold'
  | 'appName'
  | 'appSpec'
  | 'dataOwner'
  | 'hoursTarget'
  | 'errorsTarget'
  | 'plannedLive'
  | 'liveDate'
  | 'hoursAfter'
  | 'rejectionReason'
  | 'currentPerson'
  | 'records';
export interface AuditChange {
  field: FieldCode;
  kind: ValueKind;
  before: string | null;
  after: string | null;
}
export interface AuditEntry {
  id: string;
  at: string;
  personId: string;
  role: RoleCode;
  action: AuditAction;
  recordId: string;
  recordLabel: string;
  changes: AuditChange[];
}
export type NotificationCode = 'requestSubmitted' | 'requestApproved' | 'requestRejected' | 'appLive' | 'noBackup' | 'requestCreated';
export interface AppNotification {
  id: string;
  at: string;
  code: NotificationCode;
  params: Record<string, string | number>;
  read: boolean;
}

export interface AppState {
  sheets: Spreadsheet[];
  requests: RebuildRequest[];
  threshold: number;
  integrations: Integration[];
  audit: AuditEntry[];
  notifications: AppNotification[];
  aiDrafts: number;
}
