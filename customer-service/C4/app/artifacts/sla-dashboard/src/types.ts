export type Lang = 'en' | 'fr';
export type RoleKey = 'cs_lead' | 'duty_manager' | 'planner' | 'auditor';
export type QueueName = 'Emergency' | 'Heating' | 'Electrical' | 'Billing' | 'Bookings';
export type Risk = 'on_track' | 'at_risk' | 'breached';
export type PlanStatus = 'draft' | 'submitted' | 'approved' | 'rejected';
export type PlanType = 'queue_action' | 'oncall_cover';
export type IntegrationStatus = 'connected' | 'syncing' | 'warning';
export type Site = 'Lyon' | 'Grenoble' | 'Annecy' | 'Saint-Etienne';

export interface QueueMetric {
  queue: QueueName;
  responseSla: number;
  avgResponse: number;
  resolutionSla: number;
  avgResolution: number;
}

export interface Ticket {
  id: string;
  queue: QueueName;
  agent: string;
  ageHours: number;
  subject: string;
  site: Site;
  proposedOwner: string | null;
}

export interface Person {
  id: string;
  name: string;
  role: RoleKey;
  site: Site;
}

export interface Technician {
  name: string;
  site: Site;
}

export interface PlannerState {
  storm: boolean;
  capacity: number;
  technician: string;
}

export interface Assumptions {
  storm: boolean;
  demand: number;
  capacity: number;
  uncovered: number;
}

export interface EvidenceTicket {
  id: string;
  agent: string;
  ageHours: number;
  hoursRemaining: number;
  risk: Risk;
}

export interface Evidence {
  facts: QueueMetric;
  tickets: EvidenceTicket[];
  capturedAt: string;
}

export interface ActionPlan {
  id: string;
  queue: QueueName;
  title: string;
  actionText: string;
  riskNote: string;
  cover: { technician: string; capacity: number };
  owner: string;
  due: string; // local ISO yyyy-mm-ddThh:mm
  assumptions: Assumptions;
  planType: PlanType;
  status: PlanStatus;
  createdBy: string;
  createdAt: string;
  lastEditedBy: string;
  lastEditedAt: string;
  submittedAt: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  rejectionReason: string | null;
  evidence: Evidence;
  aiDrafted?: boolean;
}

export type AuditAction =
  | 'create'
  | 'edit'
  | 'ai_draft'
  | 'submit'
  | 'approve'
  | 'reject'
  | 'assign_owner'
  | 'role_switch'
  | 'integration_refresh'
  | 'reset'
  | 'scenario_save';

export type AuditValue =
  | { kind: 'status'; value: PlanStatus }
  | { kind: 'role'; value: RoleKey }
  | { kind: 'integration'; value: IntegrationStatus }
  | { kind: 'text'; value: string }
  | { kind: 'none' };

export interface AuditEntry {
  id: string;
  ts: string;
  person: string;
  role: RoleKey;
  action: AuditAction;
  record: string;
  before: AuditValue;
  after: AuditValue;
}

export type NotificationKey =
  | 'breached'
  | 'remaining'
  | 'awaiting'
  | 'rota_warning'
  | 'plan_decided';

export interface AppNotification {
  id: string;
  key: NotificationKey;
  params: Record<string, string | number>;
  ts: string;
  read: boolean;
  target?: { kind: 'queue' | 'plan' | 'admin'; id: string };
}

export interface Integration {
  id: 'hubspot' | 'm365' | 'jira' | 'replit_ai';
  name: string;
  status: IntegrationStatus;
  lastSync: string;
  records: number;
}
