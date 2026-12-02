export type RoleId = "cfo" | "sales_director" | "ops_director" | "internal_audit";
export type StageCode = "negotiation" | "proposal_sent" | "qualified" | "discovery";
export type BriefStatus = "draft" | "submitted" | "approved" | "rejected";
export type IntegrationStatus = "connected" | "syncing" | "warning";
export type EvidenceKind = "meeting_note" | "clause" | "email" | "activity" | "finance" | "deal" | "internal_note";
export type SystemName = "HubSpot" | "Gmail" | "Microsoft 365" | "Xero" | "Internal";
export type SectionCode =
  | "stakeholders"
  | "stakeholderQuestions"
  | "priorities"
  | "competitorPosition"
  | "risks"
  | "talkingPoints"
  | "questions";

export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  roleId: RoleId | null;
}

export interface Account {
  id: string;
  name: string;
  city: string;
  sector: string;
  ownerId: string;
}

export interface Deal {
  id: string;
  accountId: string;
  name: string;
  amountEur: number;
  stage: StageCode;
  closeDate: string;
  ownerId: string;
  lastActivity: string;
}

export interface Stakeholder {
  id: string;
  accountId: string;
  name: string;
  role: string;
  priority: string;
  evidenceIds: string[];
}

export interface EvidenceItem {
  id: string;
  accountId: string;
  kind: EvidenceKind;
  system: SystemName;
  sourceDoc: string;
  title: string;
  date: string; // ISO date or datetime
  text: string;
  locked: boolean;
  clauseRef?: string;
  obligation?: string;
  activityType?: string;
  from?: string;
  to?: string;
  authorId?: string;
  area?: "commercial" | "operational";
  financeLabel?: string;
  financeValue?: string;
  editedBy?: string;
  editedAt?: string;
}

export interface Meeting {
  id: string;
  accountId: string;
  title: string;
  date: string;
  time: string;
  durationMin: number;
  ownerId: string;
  preparerId: string | null;
  briefDueDate: string;
  location: string;
}

export interface PrepTask {
  id: string;
  meetingId: string;
  title: string;
  ownerId: string;
  dueDate: string;
  done: boolean;
  completedAt?: string;
}

export interface BriefPoint {
  id: string;
  text: string;
  evidenceIds: string[];
  unresolved: boolean;
}

export interface BriefStakeholderEntry {
  id: string;
  name: string;
  role: string;
  priority: string;
  questions: [string, string, string];
  evidenceIds: string[];
}

export interface BriefContent {
  stakeholders: BriefStakeholderEntry[];
  priorities: BriefPoint[];
  competitorPosition: BriefPoint[];
  risks: BriefPoint[];
  talkingPoints: BriefPoint[];
  questions: BriefPoint[];
}

export type PointSection = "priorities" | "competitorPosition" | "risks" | "talkingPoints" | "questions";

export interface BriefVersion {
  version: number;
  status: BriefStatus;
  content: BriefContent;
  createdBy: string;
  createdAt: string;
  lastEditedBy: string;
  lastEditedAt: string;
  submittedBy?: string;
  submittedAt?: string;
  decidedBy?: string;
  decidedAt?: string;
  rejectReason?: string;
  aiAssisted?: boolean;
}

export interface Brief {
  id: string;
  accountId: string;
  meetingId: string;
  versions: BriefVersion[];
}

export interface Integration {
  id: string;
  name: string;
  scopeKey: string;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
  messageKey?: string;
}

export interface Notification {
  id: string;
  key: string;
  params: Record<string, string>;
  at: string;
  read: boolean;
  href: string;
}

export type AuditAction =
  | "create"
  | "edit"
  | "ai_draft"
  | "submit"
  | "approve"
  | "reject"
  | "complete"
  | "role_switch"
  | "integration_refresh"
  | "reset"
  | "export";

export type ChangeKind = "status" | "date" | "person" | "role" | "section" | "text" | "integration_status" | "number";

export interface AuditChange {
  field: string; // translation key suffix under audit.field.*
  kind: ChangeKind;
  before?: string;
  after?: string;
}

export type RecordType =
  | "brief"
  | "meeting"
  | "prep_task"
  | "note"
  | "integration"
  | "workspace"
  | "person"
  | "audit"
  | "account";

export interface AuditEntry {
  id: string;
  at: string;
  personId: string;
  roleId: RoleId | null;
  action: AuditAction;
  recordType: RecordType;
  recordLabel: string;
  changes: AuditChange[];
}

export interface WorkspaceData {
  people: Person[];
  accounts: Account[];
  deals: Deal[];
  stakeholders: Stakeholder[];
  evidence: EvidenceItem[];
  meetings: Meeting[];
  prepTasks: PrepTask[];
  briefs: Brief[];
  integrations: Integration[];
  notifications: Notification[];
  audit: AuditEntry[];
}
