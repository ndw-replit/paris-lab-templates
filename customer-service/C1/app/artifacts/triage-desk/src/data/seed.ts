export type RoleKey = "lead" | "agent" | "coordinator" | "auditor";
export type Channel = "portal" | "email" | "phone";
export type Priority = "high" | "normal";
export type ItemStatus = "draft" | "submitted" | "approved" | "rejected";
export type Stage = "new" | "investigating" | "update_ready";
export type IntegrationStatus = "connected" | "syncing" | "warning";
export type ActionType =
  | "create" | "edit" | "ai_draft" | "submit" | "approve" | "reject"
  | "role_switch" | "integration_refresh" | "reset";
export type RecordType = "ticket" | "reply" | "problem" | "update" | "integration" | "workspace" | "session";

export interface ApprovalItem {
  status: ItemStatus;
  text: string;
  createdBy: string | null;
  lastEditedBy: string | null;
  lastEditedAt: string | null;
  submittedAt: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  rejectionReason: string | null;
  due: string;
}
export interface Ticket {
  id: string; channel: Channel; category: string; subject: string;
  waitingHours: number; priority: Priority; customer: string; site: string; contact: string;
  createdAt: string; owner: string | null; triageNote: string; reply: ApprovalItem;
}
export interface Problem {
  id: string; title: string; fault: string; stage: Stage; owner: string | null;
  createdBy: string; createdAt: string; linkedTicketIds: string[];
  causeStatus: "unconfirmed"; causeHypothesis: string; investigationNotes: string;
  update: ApprovalItem;
}
export interface Integration {
  key: "hubspot" | "jira" | "gmail" | "replit_ai"; name: string;
  status: IntegrationStatus; lastSync: string; records: number;
}
export interface AuditEntry {
  id: string; ts: string; person: string; role: RoleKey; action: ActionType;
  recordType: RecordType; recordId: string;
  field?: string; before?: string | null; after?: string | null; note?: string;
}
export interface WorkspaceState {
  tickets: Ticket[]; problems: Problem[]; integrations: Integration[]; audit: AuditEntry[];
}

export const SNAPSHOT_ISO = "2026-11-27T15:30:00+01:00";
export const SNAPSHOT_DATE = "2026-11-27";
export const SNAPSHOT_MS = new Date(SNAPSHOT_ISO).getTime();
export const SOURCE_QUEUE = 60;
export const RISK_THRESHOLD_H = 4;
export const at = (hhmm: string) => new Date(`2026-11-27T${hhmm}:00+01:00`).toISOString();

export const USERS: Record<RoleKey, { name: string; site: string }> = {
  lead: { name: "Nadia Haddad", site: "Lyon" },
  agent: { name: "Camille Laurent", site: "Lyon" },
  coordinator: { name: "Julien Mercier", site: "Lyon" },
  auditor: { name: "Paul Girard", site: "Lyon" },
};
export const ROLE_ORDER: RoleKey[] = ["lead", "agent", "coordinator", "auditor"];
export const SUPPORT_AGENTS = [
  { name: "Camille Laurent", site: "Lyon" },
  { name: "Ines Dubois", site: "Lyon" },
  { name: "Thomas Roux", site: "Grenoble" },
  { name: "Lea Moreau", site: "Annecy" },
  { name: "Hugo Bernard", site: "Saint-Etienne" },
];
export const PROBLEM_COORDINATORS = [
  { name: "Julien Mercier", site: "Lyon" },
  { name: "Marc Lefevre", site: "Grenoble" },
];

type Row = [string, Channel, string, string, number, Priority, string, string, string];
const ROWS: Row[] = [
  ["TK-5002", "portal", "Building repair", "Water under the kitchen sink", 6, "high", "Residence Les Terrasses", "Lyon", "Sophie Marchand"],
  ["TK-5005", "portal", "Heating fault", "Boiler shows error E14 – Lycee Montclair", 0.5, "normal", "Lycee Montclair", "Lyon", "Pierre Lambert"],
  ["TK-5008", "portal", "Building repair", "Air conditioning too loud", 4.5, "high", "Bureaux Confluence", "Lyon", "Antoine Perrin"],
  ["TK-5012", "email", "Heating fault", "Boiler shows error E14 – College Les Tilleuls", 1.5, "normal", "College Les Tilleuls", "Lyon", "Martine Giraud"],
  ["TK-5015", "email", "Building repair", "Car park barrier not opening", 7.5, "high", "Parc Europole", "Grenoble", "Elodie Faure"],
  ["TK-5019", "phone", "Heating fault", "Boiler shows error E14 – Ecole du Parc", 3, "normal", "Ecole du Parc", "Grenoble", "Olivier Masson"],
  ["TK-5022", "phone", "Electrical fault", "Need quote for new LED lighting", 6, "high", "Mairie de Seynod", "Annecy", "Karim Benali"],
  ["TK-5026", "portal", "Heating fault", "Boiler shows error E14 – Lycee Jean-Valmy", 1, "normal", "Lycee Jean-Valmy", "Grenoble", "Celine Roussel"],
  ["TK-5031", "phone", "Building repair", "Water under the kitchen sink", 7.5, "high", "Residence du Lac", "Annecy", "Claire Vidal"],
  ["TK-5033", "email", "Heating fault", "Boiler shows error E14 – College Rivoire", 2, "normal", "College Rivoire", "Annecy", "Laurent Chevalier"],
  ["TK-5038", "portal", "Heating fault", "Boiler shows error E14 – Ecole Belcour", 2, "normal", "Ecole Belcour", "Lyon", "Nathalie Blanc"],
  ["TK-5040", "phone", "Building repair", "Lift stuck on floor 3", 4.5, "high", "Immeuble Carnot", "Saint-Etienne", "Michel Garnier"],
  ["TK-5044", "portal", "Heating fault", "Boiler shows error E14 – Lycee Saint-Aubrac", 3, "normal", "Lycee Saint-Aubrac", "Saint-Etienne", "Isabelle Fontaine"],
  ["TK-5047", "portal", "Electrical fault", "Emergency lighting test failed", 7.5, "high", "Centre Medical Fauriel", "Saint-Etienne", "Nathalie Roche"],
  ["TK-5052", "phone", "Heating fault", "Boiler shows error E14 – College Horizon", 1.5, "normal", "College Horizon", "Saint-Etienne", "Julie Morel"],
  ["TK-5058", "phone", "Heating fault", "Boiler shows error E14 – Ecole des Cedres", 2, "normal", "Ecole des Cedres", "Annecy", "Francois Garcia"],
];

export const isRisk = (t: { waitingHours: number }) => t.waitingHours > RISK_THRESHOLD_H;
export const isE14 = (t: { subject: string }) => t.subject.startsWith("Boiler shows error E14");

const emptyItem = (due: string): ApprovalItem => ({
  status: "draft", text: "", createdBy: null, lastEditedBy: null, lastEditedAt: null,
  submittedAt: null, decidedBy: null, decidedAt: null, rejectionReason: null, due,
});

const TK5047_TEXT =
  "Dear Ms Roche,\n\nThank you for reporting the failed emergency lighting test at Centre Medical Fauriel. We have logged it as a priority and are arranging a technician visit; we will confirm the time slot with you as soon as it is booked.\n\nKind regards,\nNadia Haddad\nCustomer Service Lead, Kestrel Facilities";

export function buildSeed(): WorkspaceState {
  const tickets: Ticket[] = ROWS.map(([id, channel, category, subject, h, priority, customer, site, contact]) => {
    const risk = h > RISK_THRESHOLD_H;
    const reply = emptyItem(at(risk ? "16:00" : "17:30"));
    if (id === "TK-5047") {
      Object.assign(reply, { text: TK5047_TEXT, createdBy: "Nadia Haddad", lastEditedBy: "Nadia Haddad", lastEditedAt: at("09:40") });
    }
    return {
      id, channel, category, subject, waitingHours: h, priority, customer, site, contact,
      createdAt: new Date(SNAPSHOT_MS - h * 3600_000).toISOString(),
      owner: null, triageNote: "", reply,
    };
  });
  const e14 = tickets.filter(isE14).map((t) => t.id);
  return {
    tickets,
    problems: [{
      id: "PR-E14", title: "Repeated boiler error E14 across school sites", fault: "Boiler error code E14",
      stage: "new", owner: "Julien Mercier", createdBy: "Julien Mercier", createdAt: at("15:10"),
      linkedTicketIds: e14, causeStatus: "unconfirmed", causeHypothesis: "",
      investigationNotes: "Nine school sites reported boiler error E14 on 27 Nov 2026 between 12:30 and 15:00. Cause not yet confirmed.",
      update: emptyItem(at("16:30")),
    }],
    integrations: [
      { key: "hubspot", name: "HubSpot", status: "connected", lastSync: at("15:30"), records: 60 },
      { key: "jira", name: "Jira", status: "syncing", lastSync: at("15:12"), records: 1 },
      { key: "gmail", name: "Gmail", status: "warning", lastSync: at("15:00"), records: 0 },
      { key: "replit_ai", name: "Replit AI", status: "connected", lastSync: at("15:28"), records: 0 },
    ],
    audit: [
      { id: "AU-0001", ts: at("09:40"), person: "Nadia Haddad", role: "lead", action: "create", recordType: "reply", recordId: "TK-5047", field: "status", before: null, after: "draft" },
      { id: "AU-0002", ts: at("15:10"), person: "Julien Mercier", role: "coordinator", action: "create", recordType: "problem", recordId: "PR-E14", field: "linkedTickets", before: null, after: e14.join(", ") },
      { id: "AU-0003", ts: at("15:30"), person: "Nadia Haddad", role: "lead", action: "integration_refresh", recordType: "integration", recordId: "HubSpot", field: "records", before: "60", after: "60" },
    ],
  };
}
