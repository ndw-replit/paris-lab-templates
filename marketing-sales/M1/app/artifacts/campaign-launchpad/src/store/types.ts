import type { WeekCode } from "@/lib/clock";

export type PersonId = "ines" | "camille" | "julien" | "paul";
export type RoleCode = "director" | "campaign_manager" | "sales_exec" | "audit";
export type Intent = "requested_call" | "visited_pricing" | "webinar" | "downloaded_audit_guide";
export type Outcome = "not_contacted" | "call_queued" | "meeting_booked" | "not_qualified";
export type PackStatus = "draft" | "submitted" | "approved" | "rejected";
export type CampaignStatus = "active" | "planned";
export type Region = "Lyon" | "Grenoble" | "Annecy" | "Saint-Etienne";
export type ActivityKind =
  | Intent
  | "email_opened"
  | "call_attempt"
  | "call_connected"
  | "note"
  | "meeting_booked"
  | "form_submitted";
export type IntegrationId = "hubspot" | "gmail" | "ga" | "m365" | "replit_ai";
export type IntegrationStatus = "connected" | "syncing" | "warning";

export interface Person {
  id: PersonId;
  firstName: string;
  lastName: string;
  role: RoleCode;
}

export interface Campaign {
  id: string;
  name: string;
  status: CampaignStatus;
  headline: string;
  audience: string;
  offer: string;
  callToAction: string;
  goalMeetings: number;
  goalDate: string;
  budget: number;
  startDate: string;
}

export interface Activity {
  id: string;
  at: string;
  kind: ActivityKind;
  source: "HubSpot" | "Gmail" | "Landing page" | PersonId;
  note?: string;
}

export interface Lead {
  id: string;
  campaignId: string;
  organisation: string;
  pupils: number;
  intent: Intent;
  region: Region;
  contactName: string;
  contactEmail: string;
  contactTitle: string;
  ownerId: PersonId | null;
  nextCallDate: string | null;
  outcome: Outcome;
  importedFrom: "HubSpot" | null;
  createdBy: PersonId | "hubspot";
  createdAt: string;
  activities: Activity[];
}

export interface Opener {
  leadId: string;
  text: string;
  source: "manual" | "ai";
}

export interface CopySnapshot {
  headline: string;
  audience: string;
  offer: string;
  callToAction: string;
}

export interface Pack {
  id: string;
  week: WeekCode;
  campaignId: string;
  status: PackStatus;
  createdBy: PersonId;
  createdAt: string;
  lastEditedBy: PersonId;
  lastEditedAt: string;
  submittedBy?: PersonId;
  submittedAt?: string;
  decidedBy?: PersonId;
  decidedAt?: string;
  rejectReason?: string;
  copy: CopySnapshot;
  openers: Opener[];
}

export interface Scenario {
  id: string;
  name: string;
  pupils: number;
  costPerPupil: number;
  savingRate: number;
  improvementCost: number;
  annualSavings: number;
  paybackMonths: number;
  createdBy: PersonId;
  createdAt: string;
}

export interface Integration {
  id: IntegrationId;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
}

export type NotificationKind = "call_request" | "pack_rejected" | "integration_warning";
export interface AppNotification {
  id: string;
  kind: NotificationKind;
  at: string;
  read: boolean;
  organisation?: string;
  leadId?: string;
  week?: WeekCode;
  personId?: PersonId;
}

export type AuditAction =
  | "import"
  | "create"
  | "edit"
  | "ai_draft"
  | "submit"
  | "approve"
  | "reject"
  | "role_switch"
  | "integration_refresh"
  | "reset"
  | "activity_logged"
  | "meeting_recorded"
  | "scenario_saved"
  | "owner_assigned"
  | "export";

export type AuditValueKind =
  | "text"
  | "status"
  | "outcome"
  | "role"
  | "person"
  | "date"
  | "number"
  | "integration_status"
  | "activity"
  | "intent";

export interface AuditValue {
  k: AuditValueKind;
  v: string;
}

export type RecordType = "lead" | "pack" | "campaign" | "scenario" | "integration" | "workspace" | "person" | "audit";

export interface AuditEntry {
  id: string;
  at: string;
  personId: PersonId;
  role: RoleCode;
  action: AuditAction;
  recordType: RecordType;
  recordId: string;
  recordLabel: string;
  field?: string;
  note?: string;
  before?: AuditValue | null;
  after?: AuditValue | null;
}

export interface WorkspaceState {
  campaigns: Campaign[];
  leads: Lead[];
  packs: Pack[];
  scenarios: Scenario[];
  integrations: Integration[];
  notifications: AppNotification[];
  audit: AuditEntry[];
}
