import type { ForecastCell, Quarter, Scope, Sliders } from "../../../../lib/api-zod/src/workforce-rules";
export type { ForecastCell, Quarter, Scope, Sliders, LocationId, JobId, Metric } from "../../../../lib/api-zod/src/workforce-rules";
export type Role = "manager" | "analyst" | "operations" | "finance";
export type PersonId = "sophie" | "arjun" | "faris" | "elena";
export type SummaryStatus = "draft" | "submitted" | "approved" | "rejected";
export type AuditAction = "create" | "edit" | "ai_draft" | "submit" | "approve" | "reject" | "role_switch" | "integration_refresh" | "reset" | "delete" | "load";
export type IntegrationId = "rigs" | "hr" | "competency" | "replit_ai";
export type IntegrationStatus = "connected" | "syncing" | "warning";
export interface Person { id: PersonId; name: string; role: Role }
export interface Scenario { id: string; name: string; nameKey?: "base" | "saudi"; sliders: Sliders; scope: Scope; createdBy: PersonId; createdAt: string }
export interface Summary {
  id: string; quarter: Quarter; scope: Scope; scenarioId: string; scenarioName: string; scenarioKey?: "base" | "saudi"; sliders: Sliders;
  cells: ForecastCell[]; text: string; textFr?: string; status: SummaryStatus;
  createdBy: PersonId; createdAt: string; lastEditedBy: PersonId; lastEditedAt: string;
  submittedAt: string | null; decidedBy: PersonId | null; decidedAt: string | null;
  rejectionReason: string | null; aiDrafted: boolean;
}
export interface AuditChange { field: "status" | "text" | "scenario" | "person" | "integration" | "fields" | "reason" | "activity"; before?: string; after?: string }
export interface AuditEntry {
  id: string; at: string; personId: PersonId; role: Role; action: AuditAction;
  record: { type: "summary" | "scenario" | "integration" | "workspace" | "person" | "activity"; id: string; label: string; quarter?: Quarter };
  changes: AuditChange[];
}
export type NotificationKind = "submitted" | "approved" | "rejected" | "ramp";
export interface AppNotification { id: string; at: string; kind: NotificationKind; read: boolean; params: { scope?: string; quarter?: string; recordId?: string } }
export interface Integration { id: IntegrationId; restingStatus: IntegrationStatus; status: IntegrationStatus; lastSync: string; records: number }
