import type { Language } from '@/config/brand';

export type PersonId = 'ines' | 'camille' | 'julien' | 'paul';
export type Role = 'director' | 'content_manager' | 'seo_specialist' | 'internal_audit';
export interface Person { id: PersonId; firstName: string; lastName: string; role: Role }

export type CriterionKey = 'title' | 'description' | 'headings' | 'faq' | 'links';
export type Checklist = Record<CriterionKey, boolean>;
export type PageFormat = 'article' | 'landing';

export interface WebPage {
  id: string;
  url: string;
  keyword: string;
  type: PageFormat;
  currentRank: number;
  visitsSep: number;
  visitsOct: number;
  ownerId: PersonId;
  checklist: Checklist;
  hypothesis: string;
  proposedFix: string;
  investigationNote: string;
}

export interface FaqPair { question: string; answer: string }
export interface PageContent {
  keyword: string;
  title: string;
  description: string;
  headings: string[];
  body: string;
  faq: FaqPair[];
}

export interface Version {
  number: number;
  format: PageFormat;
  content: PageContent;
  savedBy: PersonId;
  savedAt: string;
  aiAssisted: boolean;
}

export type RefreshStatus = 'backlog' | 'draft' | 'submitted' | 'approved' | 'rejected';
export interface Decision {
  kind: 'submit' | 'approve' | 'reject';
  by: PersonId;
  at: string;
  version: number;
  reason?: string;
}
export interface RefreshItem {
  id: string;
  pageId: string;
  format: PageFormat;
  ownerId: PersonId;
  dueDate: string;
  status: RefreshStatus;
  versions: Version[];
  createdBy: PersonId;
  createdAt: string;
  lastEditedBy: PersonId;
  submittedVersion: number | null;
  decisions: Decision[];
}

export type IntegrationId = 'hubspot' | 'ga' | 'gsc' | 'm365' | 'replit_ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export interface Integration {
  id: IntegrationId;
  name: string;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
}

export type NotificationKey = 'threshold' | 'due' | 'gscWarning' | 'gaImport';
export interface AppNotification { id: string; at: string; key: NotificationKey; href: string; read: boolean }

export type AuditAction =
  | 'create' | 'edit' | 'ai_draft' | 'save_version' | 'submit' | 'approve' | 'reject'
  | 'role_switch' | 'integration_refresh' | 'reset' | 'export';
export const AUDIT_ACTIONS: AuditAction[] = ['create', 'edit', 'ai_draft', 'save_version', 'submit', 'approve', 'reject', 'role_switch', 'integration_refresh', 'reset', 'export'];

export type ValueKind = 'status' | 'person' | 'date' | 'datetime' | 'bool' | 'score' | 'text' | 'number' | 'format' | 'role';
export interface Change { field: string; kind: ValueKind; before: string; after: string }
export type RecordType = 'page' | 'refresh' | 'integration' | 'workspace' | 'pack' | 'audit' | 'person';
export interface AuditEntry {
  id: string;
  at: string;
  personId: PersonId;
  role: Role;
  action: AuditAction;
  record: { type: RecordType; label: string; ref?: string };
  changes: Change[];
  detail?: string;
}

export interface WorkspaceData {
  pages: WebPage[];
  refreshes: RefreshItem[];
  integrations: Integration[];
  notifications: AppNotification[];
  audit: AuditEntry[];
  aiDrafts: number;
}
export type { Language };
