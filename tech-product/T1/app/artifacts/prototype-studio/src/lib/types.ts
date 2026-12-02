/** Domain types for Prototype Studio. Seed data lives in src/data/seed.ts. */

export type Lang = 'en' | 'fr';

export type PersonId = 'sofia' | 'camille' | 'nadia' | 'paul';
export type RoleKey =
  | 'itDirector'
  | 'productManager'
  | 'customerServiceLead'
  | 'internalAudit';

export interface Person {
  id: PersonId;
  name: string;
  role: RoleKey;
  email: string;
  initials: string;
}

export type SiteType = 'office' | 'station' | 'hospital' | 'school';
export type Region = 'Lyon' | 'Grenoble' | 'Annecy' | 'Saint-Etienne';

/** A client building that Kestrel maintains. Pilot sites are buildings. */
export interface Building {
  id: string;
  name: string;
  region: Region;
  siteType: SiteType;
  /** Phone bookings received per fortnight (baseline for the pilot measure). */
  phoneBookingsPerFortnight: number;
  managerName: string;
}

export type ThemeId =
  | 'arrival'
  | 'receipt'
  | 'phone'
  | 'photos'
  | 'slots'
  | 'history'
  | 'invoices';

export type Priority = 'critical' | 'high' | 'medium' | 'low';

/** Theme names are UI text (translated under themes.<id>); this record holds the editable attributes. */
export interface Theme {
  id: ThemeId;
  /** Backlog priority of the theme (mirrors the Jira backlog item). */
  priority: Priority;
  ownerId: PersonId;
  backlogItemId: string | null;
}

export interface FeedbackComment {
  id: string;
  siteType: SiteType;
  comment: string;
  satisfaction: 1 | 2 | 3 | 4 | 5;
  themeId: ThemeId;
  /** Jira backlog item the comment is linked to, or null when unlinked. */
  backlogItemId: string | null;
  source: 'HubSpot';
  receivedAt: string;
}

export type BacklogStatus = 'backlog' | 'inProgress' | 'done';

export interface BacklogItem {
  id: string;
  title: string;
  themeId: ThemeId;
  status: BacklogStatus;
}

export interface UserStory {
  id: string;
  title: string;
  story: string;
  themeId: ThemeId;
  commentIds: string[];
  acceptanceCriteria: string[];
  ownerId: PersonId;
  backlogItemId: string | null;
  createdBy: PersonId;
  createdAt: string;
  updatedBy: PersonId;
  updatedAt: string;
}

export type ApprovalStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

/**
 * A story as written into a brief. Briefs keep their own copy so each version is a
 * stable document; storyId links back to the board story (null when written in the brief).
 */
export interface BriefStoryEntry {
  storyId: string | null;
  title: string;
  story: string;
  acceptanceCriteria: string[];
}

export interface BriefVersionEvent {
  version: number;
  status: ApprovalStatus;
  at: string;
  by: PersonId;
  note?: string;
}

export interface ProductBrief {
  id: string;
  title: string;
  productName: string;
  version: number;
  status: ApprovalStatus;
  goal: string;
  problem: string;
  scope: string;
  outOfScope: string;
  /** Top-three stories, in priority order (max 3). */
  stories: BriefStoryEntry[];
  /** Themes the brief is grounded in (evidence). */
  themeIds: ThemeId[];
  /** Building ids. */
  pilotSiteIds: string[];
  durationWeeks: number;
  successMeasure: string;
  risks: string[];
  aiDrafted: boolean;
  createdBy: PersonId;
  createdAt: string;
  updatedBy: PersonId;
  updatedAt: string;
  submittedBy?: PersonId;
  submittedAt?: string;
  decidedBy?: PersonId;
  decidedAt?: string;
  rejectionReason?: string;
  history: BriefVersionEvent[];
}

export type RepairCategory =
  | 'plumbing'
  | 'electrical'
  | 'heating'
  | 'lift'
  | 'doorsAccess'
  | 'lighting'
  | 'other';

export type BookingStatus = 'received' | 'scheduled' | 'onTheWay' | 'completed';
export type SlotPeriod = 'morning' | 'afternoon';

export interface Technician {
  id: string;
  name: string;
  specialty: RepairCategory;
  region: Region;
  phone: string;
}

export interface BookingPhoto {
  name: string;
  /** Resized JPEG data URL so it fits in localStorage. */
  dataUrl: string;
  sizeKb: number;
}

export interface Booking {
  id: string;
  buildingId: string;
  category: RepairCategory;
  description: string;
  photo: BookingPhoto | null;
  slotDate: string;
  slotPeriod: SlotPeriod;
  status: BookingStatus;
  technicianId: string;
  requesterName: string;
  createdBy: PersonId;
  createdAt: string;
  updatedBy: PersonId;
  updatedAt: string;
  statusHistory: { status: BookingStatus; at: string; by: PersonId }[];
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
  | 'reset'
  | 'export';

export type AuditRecordType =
  | 'brief'
  | 'story'
  | 'comment'
  | 'theme'
  | 'booking'
  | 'integration'
  | 'workspace'
  | 'person';

/**
 * How a before/after value is rendered. Typed values are translated in the UI
 * (statuses, roles, priorities, themes...); 'text' and 'number' are shown as-is.
 */
export type AuditValueType =
  | 'text'
  | 'number'
  | 'approvalStatus'
  | 'bookingStatus'
  | 'role'
  | 'person'
  | 'priority'
  | 'theme'
  | 'siteType'
  | 'category'
  | 'slotPeriod'
  | 'integrationStatus'
  | 'list';

export interface AuditChange {
  /** Field key, translated under audit.fields.<field>. */
  field: string;
  before: string | null;
  after: string | null;
  valueType: AuditValueType;
}

export interface AuditEntry {
  id: string;
  at: string;
  personId: PersonId;
  role: RoleKey;
  action: AuditAction;
  recordType: AuditRecordType;
  recordId: string;
  /** Human label of the record (data, not translated), e.g. "Kestrel Fix pilot v2". */
  recordLabel: string;
  changes: AuditChange[];
  /** Free-text note such as a rejection reason (data, not translated). */
  note?: string;
}

export type NotificationKind =
  | 'briefSubmitted'
  | 'briefApproved'
  | 'briefRejected'
  | 'integrationSynced'
  | 'integrationWarning'
  | 'bookingStatus';

export interface AppNotification {
  id: string;
  at: string;
  kind: NotificationKind;
  /** Interpolation params for the translated template notifications.<kind>. */
  params: Record<string, string | number>;
  /** Route to open when clicked. */
  href: string;
  read: boolean;
}

export type IntegrationId = 'figma' | 'jira' | 'hubspot' | 'm365' | 'replitAi';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';

export interface Integration {
  id: IntegrationId;
  /** Product name (data, not translated). */
  name: string;
  status: IntegrationStatus;
  lastSync: string;
  recordsSynced: number;
}

export interface WorkspaceData {
  people: Person[];
  buildings: Building[];
  themes: Theme[];
  comments: FeedbackComment[];
  backlog: BacklogItem[];
  stories: UserStory[];
  briefs: ProductBrief[];
  technicians: Technician[];
  bookings: Booking[];
  audit: AuditEntry[];
  notifications: AppNotification[];
  integrations: Integration[];
}
