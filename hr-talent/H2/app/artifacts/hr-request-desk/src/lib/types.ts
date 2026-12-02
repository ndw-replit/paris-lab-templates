export type Lang = "en" | "fr";
export type RouteId = "handbook" | "manager" | "director" | "budget";
export const ROUTES: RouteId[] = ["handbook", "manager", "director", "budget"];
export type RequestType = "leave" | "certificate" | "remote" | "training" | "payslip";
export const REQUEST_TYPES: RequestType[] = ["leave", "certificate", "remote", "training", "payslip"];
export type PacketStatus = "draft" | "submitted" | "approved" | "rejected";
export const STATUSES: PacketStatus[] = ["draft", "submitted", "approved", "rejected"];
export type Destination = "employee" | "manager" | "director" | "budget";
export const DESTINATIONS: Destination[] = ["employee", "manager", "director", "budget"];
export type PersonId = "lea" | "amelie" | "lucie" | "paul";
export type RoleId = "director" | "adviser" | "coordinator" | "audit";
export type SectionId = RequestType;
export type MissingField =
  | "receiptDate"
  | "managerName"
  | "leaveDates"
  | "employeeRole"
  | "office"
  | "trainingSpend"
  | "payslipDetails"
  | "remainingAllowance";
export type AuditAction =
  | "create"
  | "edit"
  | "ai_draft"
  | "submit"
  | "approve"
  | "reject"
  | "revise"
  | "route_change"
  | "clarification_request"
  | "allowance_evidence"
  | "confirm_director_routing"
  | "assign_handler"
  | "role_switch"
  | "integration_refresh"
  | "export"
  | "reset";
export const AUDIT_ACTIONS: AuditAction[] = [
  "create", "edit", "ai_draft", "submit", "approve", "reject", "revise", "route_change",
  "clarification_request", "allowance_evidence", "confirm_director_routing", "assign_handler",
  "role_switch", "integration_refresh", "export", "reset",
];
export type FieldKey =
  | "notes" | "text" | "destination" | "status" | "route" | "handler" | "person"
  | "allowance" | "integrationStatus" | "clarification" | "workspace" | "rows";
export type IntegrationStatus = "connected" | "syncing" | "warning";
export type IntegrationId = "workday" | "gmail" | "m365" | "ai";

export type TypedValue =
  | { kind: "status"; value: PacketStatus }
  | { kind: "route"; value: RouteId }
  | { kind: "destination"; value: Destination }
  | { kind: "role"; value: RoleId }
  | { kind: "person"; value: PersonId | null }
  | { kind: "integrationStatus"; value: IntegrationStatus }
  | { kind: "text"; value: string }
  | { kind: "amount"; value: number }
  | { kind: "missing"; value: MissingField }
  | { kind: "count"; value: number };

export interface Person { id: PersonId; name: string; roleId: RoleId }
export interface HandbookSection { id: SectionId; title: string; text: string }

export interface AllowanceEvidence { remaining: number; note: string; by: PersonId; at: string }

export interface HRRequest {
  id: string;
  employee: string;
  type: RequestType;
  sourceText: string;
  amountEur: number | null;
  route: RouteId;
  notes: string;
  handler: PersonId | null;
  directorConfirmed: { by: PersonId; at: string } | null;
  allowance: AllowanceEvidence | null;
}

export interface PacketEvent { id: string; at: string; by: PersonId; action: AuditAction; note?: string }

export interface Packet {
  requestId: string;
  status: PacketStatus;
  text: string;
  destination: Destination;
  createdBy: PersonId | null;
  lastEditedBy: PersonId | null;
  submittedBy: PersonId | null;
  submittedAt: string | null;
  decidedBy: PersonId | null;
  decidedAt: string | null;
  rejectionReason: string | null;
  aiCitation: string | null;
  missingInformation: string[];
  clarificationsRequested: MissingField[];
  events: PacketEvent[];
}

export interface AuditEntry {
  id: string;
  at: string;
  personId: PersonId;
  roleId: RoleId;
  action: AuditAction;
  record: string; // request ID, integration name, or "@workspace" / "@audit"
  field?: FieldKey;
  before?: TypedValue;
  after?: TypedValue;
  note?: string;
}

export interface Integration {
  id: IntegrationId;
  name: string;
  status: IntegrationStatus;
  baseStatus: IntegrationStatus;
  lastSync: string;
  records: number;
}

export type NotificationKey = "n1" | "n2" | "n3" | "n4";
export interface AppNotification { id: NotificationKey; at: string; read: boolean; href: string }

export interface AppState {
  requests: HRRequest[];
  packets: Record<string, Packet>;
  audit: AuditEntry[];
  integrations: Integration[];
  notifications: AppNotification[];
}
