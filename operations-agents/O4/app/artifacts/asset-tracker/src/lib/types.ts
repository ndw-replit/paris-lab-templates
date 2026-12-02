import type { Lang } from '@/config/brand';

export type { Lang };

export type Site = 'Lyon' | 'Grenoble' | 'Annecy' | 'Saint-Etienne';
export type AssetType =
  | 'Boiler'
  | 'Chiller'
  | 'Generator'
  | 'Lift'
  | 'Fire panel'
  | 'Air handler';
/** Generators and lifts are safety-critical. */
export type Criticality = 'safety_critical' | 'high' | 'standard';
export type Zone = 'plant_room' | 'roof_deck' | 'yard' | 'lift_core' | 'reception';

export type PersonId = 'claire' | 'camille' | 'julien' | 'paul';
export type RoleId = 'director' | 'planner' | 'coordinator' | 'auditor';
export type TechnicianId = 'luc' | 'emma';

export type BookingStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type BookingOrigin = 'planner' | 'ai_draft' | 'm365_request';

export type CustodyStatus = 'checked_in' | 'checked_out';

export type IntegrationId = 'sap' | 'm365' | 'gmail' | 'replit_ai';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';

export interface Asset {
  id: string;
  type: AssetType;
  site: Site;
  /** Historical last-service date from the register. Never changed by the app. */
  lastService: string;
  /** Next service due date from the register. Never changed by the app. */
  nextServiceDue: string;
  criticality: Criticality;
  manufacturer: string;
  model: string;
  serialNumber: string;
  building: string;
  zone: Zone;
  installedYear: number;
}

export type ServiceKind = 'scheduled_service' | 'statutory_inspection';
export type ServiceSource = 'sap_import' | 'paper_archive';
export type EvidenceKind = 'service_report' | 'inspection_certificate';

export interface ServiceRecord {
  id: string;
  assetId: string;
  date: string;
  kind: ServiceKind;
  performedBy: string;
  source: ServiceSource;
  /** null = no completion evidence on file (shown explicitly in the UI). */
  evidence: { kind: EvidenceKind; reference: string } | null;
  /** True for the record that carries the register's last_service date. */
  isRegisterLastService: boolean;
}

export interface Person {
  id: PersonId;
  name: string;
  role: RoleId;
  email: string;
  initials: string;
}

export interface Technician {
  id: TechnicianId;
  name: string;
  /** Translation key suffix: tech.role.<roleKey> */
  roleKey: 'maintenance' | 'electrical';
}

export interface Booking {
  id: string;
  assetId: string;
  site: Site;
  technicianId: TechnicianId;
  /** Local date-time "YYYY-MM-DDTHH:mm" of the proposed slot start. */
  slotStart: string;
  durationHours: number;
  scope: string;
  notes: string;
  status: BookingStatus;
  origin: BookingOrigin;
  createdBy: PersonId;
  createdAt: string;
  lastEditedBy: PersonId;
  lastEditedAt: string;
  submittedBy?: PersonId;
  submittedAt?: string;
  decidedBy?: PersonId;
  decidedAt?: string;
  rejectionReason?: string;
}

export interface CustodyState {
  status: CustodyStatus;
  /** Site where the asset is registered / returned to. */
  site: Site;
  holder?: string;
  expectedReturn?: string;
  since: string;
  updatedBy?: PersonId;
}

export interface CustodyEvent {
  id: string;
  assetId: string;
  type: 'check_out' | 'check_in';
  holder?: string;
  expectedReturn?: string;
  at: string;
  by: PersonId;
}

export interface Integration {
  id: IntegrationId;
  /** Product name (data, not translated). */
  name: string;
  status: IntegrationStatus;
  lastSync: string;
  recordsSynced: number;
  /** Optional translation key suffix explaining a warning: integration.warning.<key> */
  warningKey?: 'gmail_undelivered';
}

export type NotificationKind =
  | 'overdue_alert'
  | 'booking_submitted'
  | 'booking_approved'
  | 'booking_rejected'
  | 'sync_warning'
  | 'sync_completed';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  at: string;
  read: boolean;
  /** Values interpolated into the translated message (ids, names, dates, counts). */
  params: Record<string, string | number>;
  /** Optional in-app link, relative to the app base (e.g. "/assets/AS-321"). */
  href?: string;
}

export type AuditAction =
  | 'create'
  | 'edit'
  | 'ai_draft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'role_switch'
  | 'integration_refresh'
  | 'reset'
  | 'check_out'
  | 'check_in'
  | 'print_labels'
  | 'export';

export type AuditRecordType =
  | 'booking'
  | 'asset'
  | 'integration'
  | 'workspace'
  | 'service_plan'
  | 'audit_trail'
  | 'session';

/** How a before/after value is rendered and translated. */
export type AuditValueType =
  | 'text'
  | 'date'
  | 'datetime'
  | 'status'
  | 'role'
  | 'person'
  | 'technician'
  | 'custody'
  | 'integration_status'
  | 'number'
  | 'asset_list';

export type AuditField =
  | 'status'
  | 'slot'
  | 'duration'
  | 'technician'
  | 'scope'
  | 'notes'
  | 'asset'
  | 'role'
  | 'person'
  | 'custody'
  | 'holder'
  | 'expected_return'
  | 'last_sync'
  | 'integration_status'
  | 'records_synced'
  | 'labels'
  | 'reason'
  | 'assets'
  | 'rows'
  | 'model';

export interface AuditChange {
  field: AuditField;
  type: AuditValueType;
  before: string | null;
  after: string | null;
}

export interface AuditEntry {
  id: string;
  /** Monotonic sequence number; entries are append-only. */
  seq: number;
  timestamp: string;
  personId: PersonId;
  role: RoleId;
  action: AuditAction;
  recordType: AuditRecordType;
  recordId: string;
  changes: AuditChange[];
  /** Translation key suffix for a short note: audit.note.<noteKey> */
  noteKey?: 'm365_request' | 'from_ai_draft' | 'seed_restored';
}

export interface WorkspaceData {
  bookings: Booking[];
  custody: Record<string, CustodyState>;
  custodyEvents: CustodyEvent[];
  integrations: Integration[];
  notifications: AppNotification[];
  audit: AuditEntry[];
  nextBookingNumber: number;
  aiDraftsGenerated: number;
}
