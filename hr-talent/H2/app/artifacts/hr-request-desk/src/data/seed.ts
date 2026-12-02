import type {
  AppState, AuditEntry, HandbookSection, HRRequest, Integration, Packet, Person, RequestType,
} from "@/lib/types";
import { defaultDestination, seedRoute } from "@/lib/routing";

/** Today in the desk: Friday 27 November 2026. */
export const APP_TODAY = { year: 2026, monthIndex: 10, day: 27 } as const;

const at = (h: number, m: number) =>
  new Date(APP_TODAY.year, APP_TODAY.monthIndex, APP_TODAY.day, h, m).toISOString();

export const PEOPLE: Person[] = [
  { id: "lea", name: "Lea Garnier", roleId: "director" },
  { id: "amelie", name: "Amelie Laurent", roleId: "adviser" },
  { id: "lucie", name: "Lucie Perrin", roleId: "coordinator" },
  { id: "paul", name: "Paul Girard", roleId: "audit" },
];

export const HANDBOOK: HandbookSection[] = [
  { id: "leave", title: "Annual leave", text: "25 days plus RTT; request 2 weeks ahead; the manager approves." },
  { id: "certificate", title: "Work certificate (attestation employeur)", text: "HR issues it within 3 working days; no approval needed." },
  { id: "payslip", title: "Payslips", text: "In the HR portal; HR answers payslip questions within 2 working days; no approval needed." },
  { id: "remote", title: "Remote work", text: "Not available for field roles; office roles up to 2 days a week with manager approval." },
  { id: "training", title: "Training budget", text: "EUR 1,200 per person per year; above that needs HR director approval." },
];

export const SOURCE_TEXT: Record<RequestType, string> = {
  leave: "annual leave",
  certificate: "work certificate",
  remote: "remote work",
  training: "training request",
  payslip: "payslip question",
};

const RAW: [string, string, RequestType, number | null][] = [
  ["HR-01", "Camille Vasseur", "leave", null],
  ["HR-02", "Louis Fleury", "leave", null],
  ["HR-03", "Chloe Picard", "leave", null],
  ["HR-04", "Hugo Benoit", "leave", null],
  ["HR-05", "Emma Roussel", "leave", null],
  ["HR-06", "Jules Gauthier", "leave", null],
  ["HR-07", "Lina Barbier", "certificate", null],
  ["HR-08", "Adam Royer", "certificate", null],
  ["HR-09", "Manon Marchand", "certificate", null],
  ["HR-10", "Leo Lemaire", "certificate", null],
  ["HR-11", "Sarah Arnaud", "certificate", null],
  ["HR-12", "Nathan Rolland", "remote", null],
  ["HR-13", "Ines Leroux", "remote", null],
  ["HR-14", "Theo Morin", "remote", null],
  ["HR-15", "Jade Brun", "training", 600],
  ["HR-16", "Lucas Hubert", "training", 1500],
  ["HR-17", "Lea Dumont", "training", 2400],
  ["HR-18", "Gabriel Delorme", "payslip", null],
  ["HR-19", "Alice Renard", "payslip", null],
  ["HR-20", "Raphael Leclerc", "payslip", null],
];

function seedRequests(): HRRequest[] {
  return RAW.map(([id, employee, type, amountEur]) => ({
    id, employee, type, sourceText: SOURCE_TEXT[type], amountEur,
    route: seedRoute(type, amountEur), notes: "", handler: null, directorConfirmed: null, allowance: null,
  }));
}

function seedPackets(requests: HRRequest[]): Record<string, Packet> {
  const out: Record<string, Packet> = {};
  for (const r of requests) {
    out[r.id] = {
      requestId: r.id, status: "draft", text: "", destination: defaultDestination(r.route),
      createdBy: null, lastEditedBy: null, submittedBy: null, submittedAt: null, decidedBy: null,
      decidedAt: null, rejectionReason: null, aiCitation: null, missingInformation: [],
      clarificationsRequested: [], events: [],
    };
  }
  return out;
}

const SEED_INTEGRATIONS: Integration[] = [
  { id: "workday", name: "Workday", status: "connected", baseStatus: "connected", lastSync: at(8, 2), records: 20 },
  { id: "gmail", name: "Gmail", status: "connected", baseStatus: "connected", lastSync: at(8, 3), records: 20 },
  { id: "m365", name: "Microsoft 365", status: "warning", baseStatus: "warning", lastSync: at(8, 5), records: 5 },
  { id: "ai", name: "Replit AI", status: "connected", baseStatus: "connected", lastSync: at(8, 6), records: 5 },
];

const SEED_AUDIT: AuditEntry[] = [
  { id: "seed-4", at: at(8, 6), personId: "amelie", roleId: "adviser", action: "integration_refresh", record: "Replit AI", field: "integrationStatus", after: { kind: "integrationStatus", value: "connected" } },
  { id: "seed-3", at: at(8, 5), personId: "amelie", roleId: "adviser", action: "integration_refresh", record: "Microsoft 365", field: "integrationStatus", after: { kind: "integrationStatus", value: "warning" } },
  { id: "seed-2", at: at(8, 3), personId: "amelie", roleId: "adviser", action: "integration_refresh", record: "Gmail", field: "integrationStatus", after: { kind: "integrationStatus", value: "connected" } },
  { id: "seed-1", at: at(8, 2), personId: "amelie", roleId: "adviser", action: "integration_refresh", record: "Workday", field: "integrationStatus", after: { kind: "integrationStatus", value: "connected" } },
];

export function createSeedState(): AppState {
  const requests = seedRequests();
  return {
    requests,
    packets: seedPackets(requests),
    audit: SEED_AUDIT.map((e) => ({ ...e })),
    integrations: SEED_INTEGRATIONS.map((i) => ({ ...i })),
    notifications: [
      { id: "n1", at: at(8, 3), read: false, href: "/requests" },
      { id: "n2", at: at(8, 4), read: false, href: "/requests?route=director" },
      { id: "n3", at: at(8, 4), read: false, href: "/requests?request=HR-15" },
      { id: "n4", at: at(8, 5), read: false, href: "/admin?tab=integrations" },
    ],
  };
}
