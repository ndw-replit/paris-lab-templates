export type SiteName = "Lyon" | "Grenoble" | "Annecy" | "Saint-Etienne";
export type Scope = SiteName | "All sites";
export type Month = "2026-08" | "2026-09" | "2026-10";
export type Role = "hr_director" | "workforce_analyst" | "field_ops_director" | "cfo";
export type PersonId = "lea" | "amelie" | "claire" | "thomas";
export type SummaryStatus = "draft" | "submitted" | "approved" | "rejected";
export type AuditAction = "create" | "edit" | "ai_draft" | "submit" | "approve" | "reject" | "role_switch" | "integration_refresh" | "reset";
export type IntegrationId = "workday" | "xero" | "m365" | "replit_ai";
export type IntegrationStatus = "connected" | "syncing" | "warning";

export interface Site { name: SiteName; code: string; isHq: boolean; region: string }
export interface Snapshot { site: SiteName; month: Month; planned: number; actual: number; hires: number; leavers: number }
export interface SourceSnapshot { id: string; system: "Workday" | "Xero"; month: Month; extractedAt: string; file: string; description: string }
export type DqKind = "reconciliation" | "plan_flat" | "plan_reference";
export interface DataQualityNote { id: string; site: SiteName; month: Month; kind: DqKind }
export interface Person { id: PersonId; name: string; role: Role }
export interface Scenario {
  id: string; name: string; site: SiteName; openingActual: number; openingMonth: string;
  monthlyHires: number; monthlyLeavers: number; horizonMonths: number; threshold: number;
  createdBy: PersonId; createdAt: string;
}
export interface Summary {
  id: string; month: Month; scope: Scope; text: string; scenarioId: string | null; status: SummaryStatus;
  createdBy: PersonId; createdAt: string; lastEditedBy: PersonId; lastEditedAt: string;
  submittedAt: string | null; decidedBy: PersonId | null; decidedAt: string | null;
  rejectionReason: string | null; aiDrafted: boolean;
}
export interface AuditChange { field: "status" | "text" | "scenario" | "person" | "integration" | "fields" | "reason"; before?: string; after?: string }
export interface AuditEntry {
  id: string; at: string; personId: PersonId; role: Role; action: AuditAction;
  record: { type: "summary" | "scenario" | "integration" | "workspace" | "person"; id: string; label: string; month?: string };
  changes: AuditChange[];
}
export type NotificationKind = "submitted" | "approved" | "rejected" | "leavers_rising" | "sync_warning";
export interface AppNotification {
  id: string; at: string; kind: NotificationKind; read: boolean;
  params: { scope?: string; month?: string; values?: string; system?: string; recordId?: string };
}
export interface Integration {
  id: IntegrationId; name: string; restingStatus: IntegrationStatus; status: IntegrationStatus;
  lastSync: string; records: number;
}
