import type { TKey } from '@/i18n/translations';

export type Lang = 'en' | 'fr';
export type PersonId = 'ines' | 'antoine' | 'camille' | 'paul';
export type RoleId = 'salesDirector' | 'solutionsEngineer' | 'productManager' | 'internalAudit';
export type ModuleId = 'energy' | 'compliance' | 'repair' | 'maintenance' | 'hvac';
export type PackStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type Region = 'Lyon' | 'Grenoble' | 'Annecy' | 'Saint-Etienne';

export interface Person {
  id: PersonId;
  firstName: string;
  lastName: string;
  role: RoleId;
}

export interface Contact {
  name: string;
  title: string;
}

export interface Prospect {
  id: string;
  name: string;
  region: Region;
  priority: string;
  meetingDate: string;
  prepDue: string;
  owner: PersonId;
  moduleId: ModuleId;
  notes: string;
  contacts: Contact[];
  source: string;
}

export interface TourStep {
  id: string;
  title?: string;
  titleKey?: TKey;
  callout?: string;
  calloutKey?: TKey;
  target: string;
}

export interface Configuration {
  moduleId: ModuleId;
  title?: string;
  titleKey?: TKey;
  accent: string;
  widgets: Record<string, boolean>;
  steps: TourStep[];
}

export interface ConfigVersion {
  id: string;
  prospectId: string;
  number: number;
  name?: string;
  nameKey?: TKey;
  createdBy: PersonId;
  createdAt: string;
  config: Configuration;
}

export interface ChecklistItem {
  id: string;
  labelKey: TKey;
  done: boolean;
}

export interface PackEvent {
  status: PackStatus;
  at: string;
  by: PersonId;
  reason?: string;
}

export interface Pack {
  id: string;
  prospectId: string;
  versionId: string;
  owner: PersonId;
  createdBy: PersonId;
  lastEditedBy: PersonId;
  status: PackStatus;
  talkTrack: string;
  talkTrackSavedAt?: string;
  checklist: ChecklistItem[];
  history: PackEvent[];
}

export type AuditAction =
  | 'create'
  | 'edit'
  | 'aiDraft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'roleSwitch'
  | 'integrationRefresh'
  | 'reset';

export type RecordType =
  | 'prospect'
  | 'configuration'
  | 'version'
  | 'pack'
  | 'module'
  | 'integration'
  | 'workspace'
  | 'person';

export type ChangeKind = 'status' | 'role' | 'module' | 'date' | 'datetime' | 'person' | 'text' | 'integrationStatus';

export type FieldKey =
  | 'status'
  | 'role'
  | 'module'
  | 'owner'
  | 'prepDue'
  | 'notes'
  | 'title'
  | 'accent'
  | 'widgets'
  | 'steps'
  | 'version'
  | 'talkTrack'
  | 'checklist'
  | 'lastSync'
  | 'reason'
  | 'records';

export interface Change {
  field: FieldKey;
  before: string;
  after: string;
  kind: ChangeKind;
}

export interface AuditEntry {
  id: string;
  at: string;
  person: PersonId;
  role: RoleId;
  action: AuditAction;
  recordType: RecordType;
  recordLabel: string;
  changes: Change[];
}

export type NotificationKey = 'prepDue' | 'meetingSynced' | 'figmaChanged' | 'packsDraft';

export interface NotificationItem {
  id: string;
  key: NotificationKey;
  params: Record<string, string>;
  read: boolean;
  href: string;
  tone: 'info' | 'warning';
  at: string;
}

export type IntegrationStatus = 'connected' | 'warning' | 'syncing';
export type IntegrationId = 'salesforce' | 'figma' | 'microsoft365' | 'replitai';

export interface Integration {
  id: IntegrationId;
  name: string;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
}

export interface AppState {
  schema: number;
  currentPerson: PersonId;
  language: Lang;
  prospects: Prospect[];
  templates: Record<ModuleId, Configuration>;
  working: Record<string, Configuration>;
  versions: ConfigVersion[];
  packs: Pack[];
  audit: AuditEntry[];
  notifications: NotificationItem[];
  integrations: Integration[];
}
