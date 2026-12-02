import type { TKey } from '@/i18n/translations';

export type Lang = 'en' | 'fr';
export type RoleKey = 'lead' | 'scheduler' | 'procurement' | 'auditor';
export type DayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
export type WindowKey = 'AM' | 'PM';
export type Skill = 'HVAC' | 'lift' | 'electrical' | 'plumbing';
export type ProposalStatus = 'Draft' | 'Submitted' | 'Approved' | 'Rejected';
export type CoverType = 'lift_subcontractor' | 'annecy_electrical';
export type CoverOption = 'external' | 'crossarea';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export type ActionKey =
  | 'create'
  | 'edit'
  | 'ai_draft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'role_switch'
  | 'integration_refresh'
  | 'reset'
  | 'run_matching'
  | 'manager_review'
  | 'link_record'
  | 'prepare_reminder'
  | 'export';

export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  role: RoleKey;
}

export interface VisitRequest {
  id: string;
  site: string;
  area: string;
  skill: Skill;
  day: DayKey;
  window: WindowKey;
}

export interface Technician {
  id: string;
  name: string;
  area: string;
  skills: Skill[];
}

export interface OpsRequest {
  id: string;
  type: 'subcontractor' | 'overtime';
  amountEur: number;
  safetyRelated: boolean;
  site: string;
  status: 'open';
}

export interface Proposal {
  id: string;
  requestId: string;
  technicianId: string | null;
  manualChoice: boolean;
  proposedDate: string;
  proposedTime: string | null;
  sequence: number;
  status: ProposalStatus;
  createdBy: string;
  createdAt: string;
  lastEditedBy: string;
  lastEditedAt: string;
  submittedBy: string | null;
  submittedAt: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  rejectionReason: string | null;
  coverType: CoverType | null;
  coverOption: CoverOption | null;
  crossAreaTechId: string | null;
  coverRequestText: string;
  coverNotes: string;
  customerUpdateText: string;
  reminderDraft: string;
  reminderPreparedAt: string | null;
  reminderPreparedBy: string | null;
  linkedOpsRequestIds: string[];
  managerReview: { by: string; at: string; note: string } | null;
  aiModel: string | null;
}

export interface Integration {
  id: string;
  name: string;
  purposeKey: TKey;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
  noteKey: TKey | null;
}

export interface NotificationItem {
  id: string;
  key: TKey;
  params: Record<string, string | number>;
  time: string;
  href: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  personId: string;
  roleKey: RoleKey;
  actionKey: ActionKey;
  recordId: string;
  field?: string;
  before?: string;
  after?: string;
  note?: string;
  noteKey?: TKey;
  noteParams?: Record<string, string | number>;
}

export interface Workspace {
  version: number;
  requests: VisitRequest[];
  technicians: Technician[];
  opsRequests: OpsRequest[];
  people: Person[];
  proposals: Proposal[];
  integrations: Integration[];
  notifications: NotificationItem[];
  audit: AuditEntry[];
}
