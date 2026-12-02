import type { CriterionKey } from '@workspace/api-client-react';

export type Lang = 'en' | 'fr';
export type PersonId = 'lea' | 'amelie' | 'claire' | 'paul';
export type RoleKey = 'hr_director' | 'recruiter' | 'hiring_manager' | 'internal_audit';
export type Permission =
  | 'view_records'
  | 'add_evidence_note'
  | 'run_ai_assessment'
  | 'edit_assessment'
  | 'draft_recommendation'
  | 'submit_decision'
  | 'revise_rejected'
  | 'approve_decision'
  | 'reject_decision'
  | 'compare_candidates'
  | 'export_shortlist'
  | 'export_audit'
  | 'refresh_integration'
  | 'reset_workspace';

export type DecisionStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type Recommendation = 'include' | 'hold' | 'exclude';
export type ActionKey =
  | 'create'
  | 'edit'
  | 'ai_draft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'revise'
  | 'role_switch'
  | 'evidence_note'
  | 'recommendation_change'
  | 'integration_refresh'
  | 'export'
  | 'reset';
export type ChangeField = 'status' | 'recommendation' | 'person' | 'integration_status' | 'records';
export type Outcome = 'pass' | 'fail' | 'not_provided' | 'info';
export type Stage = 'received' | 'must_have' | 'br';

export interface Person {
  id: PersonId;
  name: string;
  initials: string;
  role: RoleKey;
  email: string;
}

export interface Application {
  id: string;
  candidate: string;
  yearsHvac: number;
  fGasCat1: boolean;
  licenceB: boolean;
  brClearance: boolean;
  english: string | null;
  location: string;
  receivedDate: string;
  source: 'Workday';
  requisitionId: string;
}

export interface Requisition {
  id: string;
  title: string;
  site: string;
  state: 'open' | 'planned';
  openedOn: string;
  description: string;
}

export interface Assessment {
  criteria: Partial<Record<CriterionKey, string>>;
  summary: string;
  aiModel?: string;
  aiGeneratedAt?: string;
}

export interface HistoryItem {
  at: string;
  by: PersonId;
  action: ActionKey;
  from?: string;
  to?: string;
  note?: string;
}

export interface Decision {
  appId: string;
  recommendation: Recommendation;
  status: DecisionStatus;
  rationale: string;
  assessment: Assessment;
  createdBy: PersonId;
  createdAt: string;
  lastEditedBy: PersonId;
  lastEditedAt: string;
  submittedBy?: PersonId;
  submittedAt?: string;
  decidedBy?: PersonId;
  decidedAt?: string;
  rejectionReason?: string;
  history: HistoryItem[];
}

export interface EvidenceNote {
  id: string;
  appId: string;
  personId: PersonId;
  at: string;
  text: string;
}

export interface AuditEntry {
  id: string;
  at: string;
  personId: PersonId;
  role: RoleKey;
  action: ActionKey;
  /** APP-xx, an integration name, or an @code translated at render */
  record: string;
  field?: ChangeField;
  before?: string;
  after?: string;
  detail?: string;
}

export type NotificationKind = 'submitted' | 'approved' | 'rejected' | 'sync' | 'note' | 'warning';
export interface AppNotification {
  id: string;
  at: string;
  kind: NotificationKind;
  appId?: string;
  personId?: PersonId;
  integration?: string;
  count?: number;
  read: boolean;
}

export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export interface Integration {
  id: 'workday' | 'm365' | 'gmail' | 'replit_ai';
  name: string;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
}

export interface Workspace {
  version: 1;
  decisions: Record<string, Decision>;
  notes: EvidenceNote[];
  audit: AuditEntry[];
  notifications: AppNotification[];
  integrations: Integration[];
  aiDraftCount: number;
}
