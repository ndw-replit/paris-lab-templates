export type Lang = "en" | "fr";
export type PersonId = "sofia" | "elise" | "julien" | "paul";
export type RoleCode = "director" | "designer" | "researcher" | "auditor";
export type Severity = "low" | "medium" | "high" | "critical";
export type GapStatus = "open" | "in_progress" | "resolved";
export type GroupId = "errors" | "cancel_move" | "tracking" | "a11y";
export type BookingStatus = "received" | "scheduled" | "on_the_way" | "on_site" | "completed" | "cancelled";
export type Category = "heating" | "electrical" | "plumbing" | "lifts" | "locks" | "ventilation";
export type Half = "am" | "pm";
export type CheckKind = "keyboard" | "labels" | "contrast";
export type CheckResult = "pass" | "fail" | "not_checked";
export type PackStatus = "draft" | "submitted" | "approved" | "rejected";
export type TaskKey = "book" | "reschedule_cancel" | "track";
export type Outcome = "success" | "partial" | "failed" | "not_run";
export type ParticipantStatus = "invited" | "confirmed" | "completed" | "no_show";
export type IntegrationId = "figma" | "jira" | "m365" | "ai";
export type IntegrationStatus = "connected" | "syncing" | "warning";

export interface Person { id: PersonId; name: string; role: RoleCode; email: string }
export interface Building { id: string; name: string; site: string; address: string }
export interface Booking {
  id: string; buildingId: string; category: Category; technician: string;
  date: string; half: Half; status: BookingStatus; description: string;
  photos: number; createdAt: string; createdBy: PersonId; cancelReason?: string;
}
export interface Screen { id: string; order: number; figmaFrame: string; copy: string; notes: string }
export interface GapGroup { id: GroupId; owner: string | null; severity: Severity; jiraKey: string }
export interface ChecklistRow {
  id: string; screenId: string; groupId: GroupId; severity: Severity; owner: string | null;
  status: GapStatus; errorCopy: string; evidence: string;
}
export interface A11yCheck { screenId: string; kind: CheckKind; result: CheckResult; note: string; by: PersonId | null; at: string | null }
export interface Participant { id: string; name: string; building: string; site: string; session: string; status: ParticipantStatus }
export interface Task { key: TaskKey; title: string; scenario: string; successCriteria: string[]; linkedGaps: string[] }
export interface Result { outcome: Outcome; notes: string; gaps: string[] }
export interface SnapshotRow { rowId: string; screenId: string; groupId: GroupId; severity: Severity; status: GapStatus }
export interface Pack {
  id: string; version: string; status: PackStatus; flowVersion: string;
  createdBy: PersonId; createdAt: string; lastEditedBy: PersonId; lastEditedAt: string;
  submittedBy?: PersonId; submittedAt?: string; decidedBy?: PersonId; decidedAt?: string; rejectReason?: string;
  snapshot: SnapshotRow[]; tasks: Task[]; participants: Participant[]; results: Record<string, Result>;
}
export interface Integration { id: IntegrationId; status: IntegrationStatus; lastSync: string; records: number }
export interface Notification { id: string; code: string; params: Record<string, string>; at: string; read: boolean; href: string }
export interface Change { field: string; kind: ValueKind; before: string | null; after: string | null }
export type ValueKind = "text" | "severity" | "gapStatus" | "bookingStatus" | "checkResult" | "packStatus" | "integrationStatus" | "person" | "slot" | "outcome" | "participantStatus" | "category" | "groups" | "datetime";
export type AuditAction =
  | "create" | "edit" | "ai_draft" | "submit" | "approve" | "reject" | "role_switch"
  | "integration_refresh" | "reset" | "cancel" | "move" | "export";
export type RecordType = "booking" | "screen" | "flow" | "gap_group" | "checklist_row" | "a11y_check" | "research_pack" | "participant" | "integration" | "workspace" | "audit" | "person";
export interface AuditEntry {
  id: string; at: string; personId: PersonId; role: RoleCode; action: AuditAction;
  recordType: RecordType; recordId: string; recordLabel: string; changes: Change[]; note?: string;
}
export interface Release { id: string; name: string; current: boolean }
