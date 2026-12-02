export type Lang = "en" | "fr";
export type Site = "Lyon" | "Grenoble" | "Annecy" | "Saint-Etienne";
export type RoleKey = "hrDirector" | "coordinator" | "manager" | "audit";
export type TaskKey = "buddy" | "safety" | "handbook" | "welcome" | "equipment" | "serviceDesk";
export type TaskStatus = "notStarted" | "scheduled" | "done";
export type ApprovalStatus = "draft" | "submitted" | "approved" | "rejected";
export type IntegrationStatus = "connected" | "syncing" | "warning";
export type IntegrationKey = "workday" | "m365" | "gmail" | "replitAi";

export interface HireRecord {
  id: string; name: string; role: string; site: Site; startDate: string;
  manager: string; buddy: string; safety: "done" | "not started";
}
export interface Person { id: string; name: string; role: RoleKey; site: string }
export interface StaffMember { name: string; title: string; site: Site }
export interface TrainingRecord { employee: string; course: string; completed: string; expires: string; site: Site }
export interface HandbookSection { title: string; body: string }
export interface SafetySession { site: Site; date: string; time: string; venue: string }

export interface PlanTask { key: TaskKey; status: TaskStatus; owner: string | null; due: string | null }
export interface Plan {
  hireId: string; status: ApprovalStatus; createdBy: string; lastEditedBy: string; createdAt: string;
  dueDate: string; proposedBuddy: string | null; proposedSafetyDate: string | null; tasks: PlanTask[];
  reminder: { subject: string; body: string }; attachedAnswers: string[];
  rejectReason: string | null; decidedBy: string | null; decidedAt: string | null;
}
export interface AnswerRecord {
  id: string; hireId: string; question: string; answer: string; citations: string[]; covered: boolean;
  model: string; status: ApprovalStatus; aiDrafted: boolean; createdBy: string; lastEditedBy: string;
  createdAt: string; rejectReason: string | null; decidedBy: string | null;
}

export type ValKind = "status" | "role" | "taskStatus" | "integrationStatus" | "date" | "datetime" | "person" | "text";
export interface Val { kind: ValKind; value: string }
export type AuditAction = "create" | "edit" | "aiDraft" | "submit" | "approve" | "reject" | "attach" | "roleSwitch" | "integrationRefresh" | "export" | "reset";
export type FieldKey = "status" | "proposedBuddy" | "proposedSafetyDate" | "taskStatus" | "taskDue" | "taskOwner" | "reminder" | "answer" | "attachment" | "lastSync" | "role" | "rejectReason";
export interface AuditRecordRef { kind: "plan" | "answer" | "integration" | "workspace" | "session" | "audit"; ref: string }
export interface AuditEntry {
  id: string; ts: string; person: string; role: RoleKey; action: AuditAction; record: AuditRecordRef;
  field?: FieldKey; task?: TaskKey; before?: Val[]; after?: Val[];
}
export interface Integration { key: IntegrationKey; status: IntegrationStatus; lastSync: string | null; records: number }
export interface NotificationItem {
  id: string; type: "missingBuddy" | "safety" | "plansDue" | "workday"; params: Record<string, string>; ts: string; href: string;
}
export interface WorkspaceData {
  plans: Record<string, Plan>; answers: AnswerRecord[]; audit: AuditEntry[]; integrations: Integration[];
  notificationsRead: boolean; answerSeq: number; auditSeq: number;
}
