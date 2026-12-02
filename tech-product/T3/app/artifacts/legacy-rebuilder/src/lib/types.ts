import type { Lang } from '@/config/brand';

export type Role = 'cfo' | 'controller' | 'fieldOps' | 'audit';
export type JobRole = 'technician' | 'seniorTechnician' | 'apprenticeTechnician';
export const JOB_ROLES: JobRole[] = ['technician', 'seniorTechnician', 'apprenticeTechnician'];
export type PackStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type AuditAction =
  | 'create' | 'edit' | 'save_version' | 'ai_draft' | 'submit' | 'approve' | 'reject'
  | 'rate_change' | 'mapping_saved' | 'site_added' | 'export' | 'renewal_decision'
  | 'role_switch' | 'integration_refresh' | 'reset';
export const AUDIT_ACTIONS: AuditAction[] = [
  'create', 'edit', 'save_version', 'ai_draft', 'submit', 'approve', 'reject', 'rate_change',
  'mapping_saved', 'site_added', 'export', 'renewal_decision', 'role_switch', 'integration_refresh', 'reset',
];

export interface Person { id: string; firstName: string; lastName: string; role: Role; site?: string }
export interface Site { name: string; code: string; hq?: boolean }
export interface Rate {
  id: string; role: JobRole; site: string; // '*' = all sites
  oldRate: number | null; newRate: number; effectiveDate: string; reason: string; author: string; createdAt: string;
}
export interface JobValues { hours: number; rate: number; parts: number; travel: number }
export interface JobVersion extends JobValues { version: number; savedBy: string; savedAt: string }
export interface Job {
  id: string; site: string; period: string; role: JobRole; workbookTotal: number; explanation: string;
  createdBy: string; createdAt: string; lastEditedBy: string; lastEditedAt: string; versions: JobVersion[];
}
export interface SnapshotJob extends JobValues { id: string; role: JobRole; total: number; workbookTotal: number; explanation: string; version: number }
export interface PackSnapshot {
  version: number; submittedBy: string; submittedAt: string; total: number; workbookTotal: number;
  jobs: SnapshotJob[]; rates: Rate[]; note: string;
}
export interface PackHistory { at: string; by: string; action: AuditAction; from?: PackStatus; to?: PackStatus; detail?: string }
export interface Pack {
  id: string; site: string; period: string; status: PackStatus;
  createdBy: string; createdAt: string; lastEditedBy: string; lastEditedAt: string;
  submittedBy?: string; submittedAt?: string; approvedBy?: string; approvedAt?: string;
  rejectedBy?: string; rejectedAt?: string; rejectionReason?: string;
  note: string; snapshots: PackSnapshot[]; history: PackHistory[];
}
export type AuditValue = string | number | null;
export interface AuditEntry {
  id: string; at: string; person: string; role: Role; action: AuditAction; record: string;
  before?: Record<string, AuditValue>; after?: Record<string, AuditValue>;
}
export type NotificationKind = 'packAwaiting' | 'packRejected' | 'jiraWarning' | 'renewalPending' | 'rateScheduled';
export interface AppNotification { id: string; kind: NotificationKind; at: string; read: boolean; link: string; params: Record<string, string> }
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export type IntegrationId = 'm365' | 'xero' | 'jira' | 'ai';
export interface Integration { id: IntegrationId; name: string; status: IntegrationStatus; lastSync: string; records: number }
export type RenewalDecision = 'pending' | 'cancel' | 'renew' | 'defer';
export interface Renewal {
  annualCost: number; renewalDate: string; seats: number; activeUsers90d: number; status: RenewalDecision;
  recommendation: { by: string; at: string; text: string };
  decision?: { by: string; at: string; note: string; decision: RenewalDecision };
}
export const EXPORT_FIELDS = ['job_id', 'site', 'period', 'labour_eur', 'parts_eur', 'travel_eur', 'total_eur'] as const;
export type ExportField = (typeof EXPORT_FIELDS)[number];
export type ExportMapping = Record<ExportField, string>;

export interface State {
  schema: 1; today: string; lang: Lang; currentPersonId: string; tolerance: number;
  people: Person[]; sites: Site[]; rates: Rate[]; jobs: Job[]; packs: Pack[];
  audit: AuditEntry[]; auditSeq: number; notifications: AppNotification[];
  integrations: Integration[]; mapping: ExportMapping; renewal: Renewal;
}
