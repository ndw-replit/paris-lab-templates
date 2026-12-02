export type PersonId = 'thomas' | 'ines' | 'julien' | 'paul';
export type RoleCode = 'cfo' | 'director' | 'sales' | 'audit';
export type UnitCode = 'sitePerYear' | 'unitPerYear' | 'building' | 'hour' | 'site';
export type PriceItemId = 'ecall' | 'hvac' | 'elec' | 'tech' | 'energy';
export type VersionStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type Authority = 'rep' | 'director' | 'cfo';
export type Band = 'low' | 'mid' | 'high';

export interface Person {
  id: PersonId;
  name: string;
  role: RoleCode;
  emailLocal: string;
}

export interface PriceItem {
  id: PriceItemId;
  service: string;
  /** Unit label exactly as held in Xero. */
  unit: string;
  unitCode: UnitCode;
  unitPrice: number;
}

export interface Customer {
  id: string;
  name: string;
  site: 'Lyon' | 'Grenoble' | 'Annecy' | 'Saint-Etienne';
  city: string;
}

export interface CustomerRequest {
  id: string;
  customerId: string;
  source: 'gmail' | 'hubspot';
  from: string;
  to: string;
  date: string;
  subject: string;
  body: string;
}

export interface QuoteLine {
  priceItemId: PriceItemId;
  quantity: number;
}

export interface Stamp {
  by: PersonId;
  at: string;
}

export interface Version {
  version: number;
  status: VersionStatus;
  lines: QuoteLine[];
  termYears: number;
  discountPercent: number;
  makerNotes: string;
  scopeSummary: string;
  discountRationale: string;
  createdBy: PersonId;
  createdAt: string;
  lastEditedBy: PersonId;
  lastEditedAt: string;
  submitted?: Stamp;
  directorAuth?: Stamp;
  cfoDiscountAuth?: Stamp & { percent: number };
  decision?: Stamp & { outcome: 'approved' | 'rejected'; reason?: string };
  previousRejection?: Stamp & { reason: string };
  ai?: { model: string; generatedAt: string };
}

export interface Quote {
  id: string; // also the quote number, e.g. Q-2026-0142
  customerId: string;
  requestId: string | null;
  ownerId: PersonId;
  createdAt: string;
  versions: Version[];
}

export type AuditAction =
  | 'create'
  | 'edit'
  | 'aiDraft'
  | 'submit'
  | 'directorAuth'
  | 'cfoDiscountAuth'
  | 'approve'
  | 'reject'
  | 'duplicate'
  | 'newVersion'
  | 'roleSwitch'
  | 'integrationRefresh'
  | 'languageChange'
  | 'exportAudit'
  | 'reset';

export type AuditField =
  | 'status'
  | 'discount'
  | 'term'
  | 'quantities'
  | 'annualList'
  | 'annualNet'
  | 'termNet'
  | 'directorAuth'
  | 'cfoDiscountAuth'
  | 'reason'
  | 'person'
  | 'role'
  | 'integrationStatus'
  | 'customer'
  | 'language'
  | 'source'
  | 'entries'
  | 'model';

export interface AuditChange {
  field: AuditField;
  before?: string | number | null;
  after?: string | number | null;
}

export interface AuditEntry {
  id: string;
  at: string;
  personId: PersonId;
  role: RoleCode;
  action: AuditAction;
  record: string;
  changes: AuditChange[];
}

export type IntegrationId = 'xero' | 'hubspot' | 'gmail' | 'docusign' | 'ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';

export interface Integration {
  id: IntegrationId;
  name: string;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
}

export type NotificationKind = 'request' | 'submitted' | 'directorAuth' | 'docusign' | 'rejected';

export interface AppNotification {
  id: string;
  at: string;
  kind: NotificationKind;
  params: Record<string, string>;
  href: string;
}
