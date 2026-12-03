import type { NeedId, PlannerInputs, PlanResult } from "../../../../lib/api-zod/src/business-rules";
export type { NeedId, OptionCode, OptionRate, StaffingNeed, PlannerInputs, PlanResult, SeatMix, LimitCode } from "../../../../lib/api-zod/src/business-rules";
export type Role = "compensation_manager" | "workforce_analyst" | "saudi_operations_manager" | "finance_partner";
export type PersonId = "nadia" | "arjun" | "faris" | "elena";
export type SummaryStatus = "draft" | "submitted" | "approved" | "rejected";
export interface Person { id: PersonId; name: string; role: Role }
export interface Decision {
  id: string; needId: NeedId; inputs: PlannerInputs; result: PlanResult; status: SummaryStatus;
  text: string; textCode?: "seed_recommendation"; createdBy: PersonId; lastEditedBy: PersonId;
  createdAt: string; lastEditedAt: string; submittedAt: string | null;
  decidedBy: PersonId | null; decidedAt: string | null; comment: string; commentCode?: "seed_approval"; aiDrafted: boolean;
}
export type AuditAction = "create" | "edit" | "ai_draft" | "submit" | "approve" | "reject" | "role_switch" | "integration_refresh" | "reset" | "slider_change";
export interface AuditChange { field: "status" | "text" | "person" | "integration" | "durationMonths" | "startsInMonths" | "inCountryMin" | "mix" | "totalCost" | "saving" | "comment"; before?: string; after?: string }
export interface AuditEntry {
  id: string; at: string; personId: PersonId; role: Role; action: AuditAction;
  record: { type: "decision" | "integration" | "workspace" | "person" | "planner"; id: string; label: string };
  changes: AuditChange[];
}
export type IntegrationId = "payroll" | "mobility" | "contractors" | "replit_ai";
export type IntegrationStatus = "connected" | "syncing" | "warning";
export interface Integration { id: IntegrationId; restingStatus: IntegrationStatus; status: IntegrationStatus; lastSync: string; records: number }
export interface AppNotification {
  id: string; at: string; kind: "submitted" | "approved" | "rejected"; read: boolean;
  params: { scope: NeedId; recordId: string };
}
