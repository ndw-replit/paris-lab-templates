import type {
  ActionPlan,
  AppNotification,
  AuditEntry,
  Integration,
  Person,
  PlannerState,
  QueueMetric,
  QueueName,
  Technician,
  Ticket,
} from '@/types';
import { evidenceTickets, queueOf, ticketClocks } from '@/lib/sla';

/** October 2026 SLA by queue (source: HubSpot). Averages — not live clocks. */
export const queues: QueueMetric[] = [
  { queue: 'Emergency', responseSla: 1, avgResponse: 0.9, resolutionSla: 4, avgResolution: 6.8 },
  { queue: 'Heating', responseSla: 4, avgResponse: 3.1, resolutionSla: 48, avgResolution: 41 },
  { queue: 'Electrical', responseSla: 4, avgResponse: 3.8, resolutionSla: 48, avgResolution: 52 },
  { queue: 'Billing', responseSla: 24, avgResponse: 19, resolutionSla: 72, avgResolution: 60 },
  { queue: 'Bookings', responseSla: 8, avgResponse: 5.5, resolutionSla: 24, avgResolution: 20 },
];

/** Current workload, 27 Nov 2026 at 09:00. ageHours = elapsed resolution clock. */
export const tickets: Ticket[] = [
  { id: 'SL-01', queue: 'Emergency', agent: 'Elise Bernard', ageHours: 3.5, subject: 'No power to cold room, Part-Dieu central kitchen', site: 'Lyon', proposedOwner: null },
  { id: 'SL-02', queue: 'Emergency', agent: 'Mathieu Roux', ageHours: 4.5, subject: 'Water ingress in main switch room, Gerland depot', site: 'Lyon', proposedOwner: null },
  { id: 'SL-03', queue: 'Heating', agent: 'Elise Bernard', ageHours: 30, subject: 'Boiler lockout, Europole office block B', site: 'Grenoble', proposedOwner: null },
  { id: 'SL-04', queue: 'Electrical', agent: 'Mathieu Roux', ageHours: 46, subject: 'Distribution board tripping, floor 3, Seynod campus', site: 'Annecy', proposedOwner: null },
  { id: 'SL-05', queue: 'Billing', agent: 'Sarah Perrin', ageHours: 20, subject: 'Disputed October call-out invoice, Chateaucreux', site: 'Saint-Etienne', proposedOwner: null },
  { id: 'SL-06', queue: 'Bookings', agent: 'Sarah Perrin', ageHours: 10, subject: 'Reschedule quarterly maintenance visit, Confluence', site: 'Lyon', proposedOwner: null },
];

export const people: Person[] = [
  { id: 'nadia', name: 'Nadia Haddad', role: 'cs_lead', site: 'Lyon' },
  { id: 'julien', name: 'Julien Mercier', role: 'duty_manager', site: 'Lyon' },
  { id: 'claire', name: 'Claire Fontaine', role: 'planner', site: 'Lyon' },
  { id: 'paul', name: 'Paul Girard', role: 'auditor', site: 'Lyon' },
];
export const defaultPersonId = 'julien';

export const agents = ['Elise Bernard', 'Mathieu Roux', 'Sarah Perrin'];

export const technicians: Technician[] = [
  { name: 'Nathan Picard', site: 'Lyon' },
  { name: 'Lucas Moreau', site: 'Grenoble' },
  { name: 'Camille Dubois', site: 'Annecy' },
  { name: 'Hugo Lefebvre', site: 'Saint-Etienne' },
];

export const plannerDefaults: PlannerState = {
  storm: false,
  capacity: 2,
  technician: 'Nathan Picard',
};
export const CAPACITY_MIN = 0;
export const CAPACITY_MAX = 8;

const clocks = ticketClocks(tickets, queues);
const ev = (q: QueueName, capturedAt: string) => ({
  facts: { ...queueOf(queues, q) },
  tickets: evidenceTickets(clocks, q),
  capturedAt,
});
const normal = { storm: false, demand: 2, capacity: 2, uncovered: 0 };

export const plans: ActionPlan[] = [
  {
    id: 'AP-101', queue: 'Emergency', planType: 'queue_action',
    title: 'Clear Emergency breach on SL-02 and protect SL-01',
    actionText: 'Dispatch second Lyon electrician to Gerland (SL-02) immediately; Elise Bernard stays on SL-01 cold room until power is restored. Escalate SL-02 customer update every 30 minutes until closure.',
    riskNote: 'Emergency averaged 6.8 h resolution in October against a 4 h target (+70%). SL-02 is already 0.5 h past deadline and SL-01 has 0.5 h left; both sit with two different agents, so a single delay pushes the queue to two breaches.',
    cover: { technician: 'Nathan Picard', capacity: 2 }, owner: 'Julien Mercier', due: '2026-11-27T14:00',
    assumptions: normal, status: 'submitted',
    createdBy: 'Julien Mercier', createdAt: '2026-11-27T07:40:00', lastEditedBy: 'Julien Mercier', lastEditedAt: '2026-11-27T07:52:00',
    submittedAt: '2026-11-27T07:55:00', decidedBy: null, decidedAt: null, rejectionReason: null,
    evidence: ev('Emergency', '2026-11-27T07:40:00'),
  },
  {
    id: 'AP-102', queue: 'Electrical', planType: 'queue_action',
    title: 'Close SL-04 distribution board fault before 11:00',
    actionText: 'Mathieu Roux to confirm replacement breaker stock at Annecy by 09:30 and complete the swap on floor 3; if parts are missing, source from Grenoble stores and inform the customer before 10:00.',
    riskNote: 'Electrical averaged 52 h resolution in October against 48 h (+8.33%). SL-04 has 2 h remaining on its resolution clock and is the only Electrical ticket open.',
    cover: { technician: 'Camille Dubois', capacity: 2 }, owner: 'Mathieu Roux', due: '2026-11-27T11:00',
    assumptions: normal, status: 'draft',
    createdBy: 'Julien Mercier', createdAt: '2026-11-27T08:15:00', lastEditedBy: 'Julien Mercier', lastEditedAt: '2026-11-27T08:15:00',
    submittedAt: null, decidedBy: null, decidedAt: null, rejectionReason: null,
    evidence: ev('Electrical', '2026-11-27T08:15:00'),
  },
  {
    id: 'AP-103', queue: 'Emergency', planType: 'oncall_cover',
    title: 'Weekend Emergency on-call cover, Lyon',
    actionText: 'Nathan Picard on call from Friday 18:00 to Monday 08:00 with capacity for 2 concurrent Emergency jobs. Shift pending confirmation in the Microsoft 365 rota.',
    riskNote: 'Two Emergency tickets are open at 09:00 and the October average already exceeds the 4 h resolution target. Cover at capacity 2 matches current demand with no uncovered work.',
    cover: { technician: 'Nathan Picard', capacity: 2 }, owner: 'Nadia Haddad', due: '2026-11-28T08:00',
    assumptions: normal, status: 'submitted',
    createdBy: 'Claire Fontaine', createdAt: '2026-11-26T16:10:00', lastEditedBy: 'Nadia Haddad', lastEditedAt: '2026-11-26T17:02:00',
    submittedAt: '2026-11-26T16:25:00', decidedBy: null, decidedAt: null, rejectionReason: null,
    evidence: ev('Emergency', '2026-11-26T16:10:00'),
  },
  {
    id: 'AP-098', queue: 'Heating', planType: 'queue_action',
    title: 'Pre-winter boiler spares for Grenoble',
    actionText: 'Stock two ignition kits and one fan assembly in the Grenoble van pool ahead of the first cold week.',
    riskNote: 'Heating resolved in 41 h on average against 48 h in October, with 7 h headroom. Spares protect that headroom as call volume rises.',
    cover: { technician: 'Lucas Moreau', capacity: 2 }, owner: 'Julien Mercier', due: '2026-11-23T17:00',
    assumptions: normal, status: 'approved',
    createdBy: 'Julien Mercier', createdAt: '2026-11-19T09:20:00', lastEditedBy: 'Julien Mercier', lastEditedAt: '2026-11-19T09:20:00',
    submittedAt: '2026-11-19T09:45:00', decidedBy: 'Nadia Haddad', decidedAt: '2026-11-20T11:30:00', rejectionReason: null,
    evidence: ev('Heating', '2026-11-19T09:20:00'),
  },
  {
    id: 'AP-097', queue: 'Billing', planType: 'queue_action',
    title: 'Weekend billing dispute desk',
    actionText: 'Open a Saturday billing desk staffed by one agent to clear disputes before month-end.',
    riskNote: 'Billing resolved in 60 h against 72 h in October and has headroom.',
    cover: { technician: 'Hugo Lefebvre', capacity: 1 }, owner: 'Sarah Perrin', due: '2026-11-21T12:00',
    assumptions: normal, status: 'rejected',
    createdBy: 'Julien Mercier', createdAt: '2026-11-16T10:12:00', lastEditedBy: 'Julien Mercier', lastEditedAt: '2026-11-16T10:12:00',
    submittedAt: '2026-11-16T10:40:00', decidedBy: 'Nadia Haddad', decidedAt: '2026-11-18T15:05:00',
    rejectionReason: 'Billing is within SLA with 12 h headroom; weekend staffing is better spent on Emergency.',
    evidence: ev('Billing', '2026-11-16T10:12:00'),
  },
];

const none = { kind: 'none' } as const;
const st = (v: 'draft' | 'submitted' | 'approved' | 'rejected') => ({ kind: 'status', value: v }) as const;

export const audit: AuditEntry[] = [
  { id: 'A-0001', ts: '2026-11-16T10:12:00', person: 'Julien Mercier', role: 'duty_manager', action: 'create', record: 'AP-097', before: none, after: st('draft') },
  { id: 'A-0002', ts: '2026-11-16T10:40:00', person: 'Julien Mercier', role: 'duty_manager', action: 'submit', record: 'AP-097', before: st('draft'), after: st('submitted') },
  { id: 'A-0003', ts: '2026-11-18T15:05:00', person: 'Nadia Haddad', role: 'cs_lead', action: 'reject', record: 'AP-097', before: st('submitted'), after: st('rejected') },
  { id: 'A-0004', ts: '2026-11-19T09:20:00', person: 'Julien Mercier', role: 'duty_manager', action: 'create', record: 'AP-098', before: none, after: st('draft') },
  { id: 'A-0005', ts: '2026-11-19T09:45:00', person: 'Julien Mercier', role: 'duty_manager', action: 'submit', record: 'AP-098', before: st('draft'), after: st('submitted') },
  { id: 'A-0006', ts: '2026-11-20T11:30:00', person: 'Nadia Haddad', role: 'cs_lead', action: 'approve', record: 'AP-098', before: st('submitted'), after: st('approved') },
  { id: 'A-0007', ts: '2026-11-26T16:10:00', person: 'Claire Fontaine', role: 'planner', action: 'create', record: 'AP-103', before: none, after: st('draft') },
  { id: 'A-0008', ts: '2026-11-26T16:25:00', person: 'Claire Fontaine', role: 'planner', action: 'submit', record: 'AP-103', before: st('draft'), after: st('submitted') },
  { id: 'A-0009', ts: '2026-11-26T17:02:00', person: 'Nadia Haddad', role: 'cs_lead', action: 'assign_owner', record: 'AP-103', before: { kind: 'text', value: 'Claire Fontaine' }, after: { kind: 'text', value: 'Nadia Haddad' } },
  { id: 'A-0010', ts: '2026-11-27T07:40:00', person: 'Julien Mercier', role: 'duty_manager', action: 'create', record: 'AP-101', before: none, after: st('draft') },
  { id: 'A-0011', ts: '2026-11-27T07:55:00', person: 'Julien Mercier', role: 'duty_manager', action: 'submit', record: 'AP-101', before: st('draft'), after: st('submitted') },
  { id: 'A-0012', ts: '2026-11-27T08:15:00', person: 'Julien Mercier', role: 'duty_manager', action: 'create', record: 'AP-102', before: none, after: st('draft') },
  { id: 'A-0013', ts: '2026-11-27T08:30:00', person: 'Claire Fontaine', role: 'planner', action: 'integration_refresh', record: 'Microsoft 365', before: { kind: 'integration', value: 'syncing' }, after: { kind: 'integration', value: 'warning' } },
  { id: 'A-0014', ts: '2026-11-27T08:50:00', person: 'Julien Mercier', role: 'duty_manager', action: 'ai_draft', record: 'Emergency', before: none, after: none },
];

export const notifications: AppNotification[] = [
  { id: 'N-1', key: 'breached', params: { ticket: 'SL-02', queue: 'Emergency' }, ts: '2026-11-27T08:30:00', read: false, target: { kind: 'queue', id: 'Emergency' } },
  { id: 'N-2', key: 'remaining', params: { ticket: 'SL-01', queue: 'Emergency', hours: 0.5 }, ts: '2026-11-27T08:55:00', read: false, target: { kind: 'queue', id: 'Emergency' } },
  { id: 'N-3', key: 'remaining', params: { ticket: 'SL-04', queue: 'Electrical', hours: 2 }, ts: '2026-11-27T08:45:00', read: false, target: { kind: 'queue', id: 'Electrical' } },
  { id: 'N-4', key: 'awaiting', params: { plan: 'AP-103' }, ts: '2026-11-26T17:02:00', read: true, target: { kind: 'plan', id: 'AP-103' } },
  { id: 'N-5', key: 'rota_warning', params: { name: 'Nathan Picard' }, ts: '2026-11-27T08:30:00', read: false, target: { kind: 'admin', id: 'm365' } },
];

export const integrations: Integration[] = [
  { id: 'hubspot', name: 'HubSpot', status: 'connected', lastSync: '2026-11-27T09:00:00', records: 11 },
  { id: 'm365', name: 'Microsoft 365', status: 'warning', lastSync: '2026-11-27T08:30:00', records: 14 },
  { id: 'jira', name: 'Jira', status: 'syncing', lastSync: '2026-11-27T08:15:00', records: 5 },
  { id: 'replit_ai', name: 'Replit AI', status: 'connected', lastSync: '2026-11-27T08:50:00', records: 3 },
];
