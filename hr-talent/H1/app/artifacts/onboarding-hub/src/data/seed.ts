import { format, parseISO, subDays } from "date-fns";
import type {
  AuditEntry, HandbookSection, HireRecord, Integration, NotificationItem, Person, Plan, PlanTask,
  SafetySession, Site, StaffMember, TaskKey, TrainingRecord, WorkspaceData,
} from "@/state/types";

/** The app's reference date. All countdowns and due logic use it. */
export const TODAY = "2026-11-27";
export const COHORT_MONTH = "2026-12";
export const SITES: Site[] = ["Lyon", "Grenoble", "Annecy", "Saint-Etienne"];
export const START_DATES = ["2026-12-01", "2026-12-08", "2026-12-15"];

/** HR records from Workday. Read-only source: the app never modifies them. */
export const HIRES: HireRecord[] = [
  { id: "NH-01", name: "Camille Roussel", role: "HVAC technician", site: "Lyon", startDate: "2026-12-01", manager: "Zoe Chauvin", buddy: "Sarah Colin", safety: "done" },
  { id: "NH-02", name: "Louis Gauthier", role: "Electrician", site: "Grenoble", startDate: "2026-12-08", manager: "Arthur Paris", buddy: "Nathan Jacquet", safety: "done" },
  { id: "NH-03", name: "Chloe Barbier", role: "Site supervisor", site: "Annecy", startDate: "2026-12-15", manager: "Mila Carpentier", buddy: "", safety: "done" },
  { id: "NH-04", name: "Hugo Royer", role: "Customer service agent", site: "Saint-Etienne", startDate: "2026-12-01", manager: "Paul Colin", buddy: "Theo Vasseur", safety: "done" },
  { id: "NH-05", name: "Emma Marchand", role: "HVAC technician", site: "Lyon", startDate: "2026-12-08", manager: "Eva Jacquet", buddy: "Jade Fleury", safety: "not started" },
  { id: "NH-06", name: "Jules Lemaire", role: "Electrician", site: "Grenoble", startDate: "2026-12-15", manager: "Noah Marchal", buddy: "Lucas Picard", safety: "done" },
  { id: "NH-07", name: "Lina Arnaud", role: "Site supervisor", site: "Annecy", startDate: "2026-12-01", manager: "Lou Vasseur", buddy: "Lea Benoit", safety: "done" },
  { id: "NH-08", name: "Adam Rolland", role: "Customer service agent", site: "Saint-Etienne", startDate: "2026-12-08", manager: "Ethan Fleury", buddy: "", safety: "done" },
  { id: "NH-09", name: "Manon Leroux", role: "HVAC technician", site: "Lyon", startDate: "2026-12-15", manager: "Rose Picard", buddy: "Alice Gauthier", safety: "done" },
  { id: "NH-10", name: "Leo Morin", role: "Electrician", site: "Grenoble", startDate: "2026-12-01", manager: "Tom Benoit", buddy: "Raphael Barbier", safety: "done" },
  { id: "NH-11", name: "Sarah Brun", role: "Site supervisor", site: "Annecy", startDate: "2026-12-08", manager: "Camille Delorme", buddy: "Zoe Royer", safety: "not started" },
  { id: "NH-12", name: "Nathan Hubert", role: "Customer service agent", site: "Saint-Etienne", startDate: "2026-12-15", manager: "Louis Renard", buddy: "Arthur Marchand", safety: "done" },
];

/** Existing employees' certifications. Not evidence of starter safety completion. */
export const TRAINING_RECORDS: TrainingRecord[] = [
  { employee: "Noah Paris", course: "Working at height", completed: "2024-09-10", expires: "2026-12-05", site: "Grenoble" },
  { employee: "Chloe Hubert", course: "Electrical clearance BR", completed: "2024-03-10", expires: "2026-12-12", site: "Grenoble" },
  { employee: "Leo Perrin", course: "F-gas renewal", completed: "2024-06-10", expires: "2026-12-19", site: "Lyon" },
];

export const HANDBOOK_SECTIONS: HandbookSection[] = [
  { title: "Annual leave", body: "25 days plus RTT; request 2 weeks ahead; the manager approves." },
  { title: "Work certificate (attestation employeur)", body: "HR issues it within 3 working days; no approval needed." },
  { title: "Payslips", body: "In the HR portal; HR answers payslip questions within 2 working days; no approval needed." },
  { title: "Remote work", body: "Not available for field roles; office roles up to 2 days a week with manager approval." },
  { title: "Training budget", body: "EUR 1,200 per person per year; above that needs HR director approval." },
];

export const FIELD_ROLES = ["HVAC technician", "Electrician", "Site supervisor"];
export const CHECKLIST_TEMPLATES: { all: TaskKey[]; field: TaskKey[]; office: TaskKey[] } = {
  all: ["buddy", "safety", "handbook", "welcome"],
  field: ["equipment"],
  office: ["serviceDesk"],
};

export const PEOPLE: Person[] = [
  { id: "lea", name: "Lea Garnier", role: "hrDirector", site: "Lyon" },
  { id: "amelie", name: "Amelie Laurent", role: "coordinator", site: "Lyon" },
  { id: "zoe", name: "Zoe Chauvin", role: "manager", site: "Lyon" },
  { id: "paul", name: "Paul Girard", role: "audit", site: "Lyon" },
];
export const DEFAULT_PERSON_ID = "amelie";

/** Existing staff who can be proposed as buddies. */
export const STAFF_POOL: StaffMember[] = [
  { name: "Sarah Colin", title: "HVAC technician", site: "Lyon" },
  { name: "Jade Fleury", title: "HVAC technician", site: "Lyon" },
  { name: "Alice Gauthier", title: "Maintenance planner", site: "Lyon" },
  { name: "Mathis Lambert", title: "Senior HVAC technician", site: "Lyon" },
  { name: "Ines Moreau", title: "Site supervisor", site: "Lyon" },
  { name: "Yanis Faure", title: "Electrician", site: "Lyon" },
  { name: "Nathan Jacquet", title: "Electrician", site: "Grenoble" },
  { name: "Lucas Picard", title: "Electrician", site: "Grenoble" },
  { name: "Raphael Barbier", title: "Lead electrician", site: "Grenoble" },
  { name: "Clara Vidal", title: "Site supervisor", site: "Grenoble" },
  { name: "Maxime Robin", title: "HVAC technician", site: "Grenoble" },
  { name: "Lea Benoit", title: "Site supervisor", site: "Annecy" },
  { name: "Zoe Royer", title: "Site supervisor", site: "Annecy" },
  { name: "Julien Masson", title: "Senior site supervisor", site: "Annecy" },
  { name: "Ambre Lefevre", title: "HVAC technician", site: "Annecy" },
  { name: "Victor Dumas", title: "Electrician", site: "Annecy" },
  { name: "Theo Vasseur", title: "Customer service lead", site: "Saint-Etienne" },
  { name: "Arthur Marchand", title: "Customer service agent", site: "Saint-Etienne" },
  { name: "Anais Bertrand", title: "Customer service agent", site: "Saint-Etienne" },
  { name: "Romain Chevalier", title: "Service desk coordinator", site: "Saint-Etienne" },
];

export const SAFETY_SESSIONS: SafetySession[] = [
  { site: "Lyon", date: "2026-12-02", time: "08:30", venue: "Lyon Gerland training room" },
  { site: "Lyon", date: "2026-12-09", time: "08:30", venue: "Lyon Gerland training room" },
  { site: "Lyon", date: "2026-12-16", time: "13:30", venue: "Lyon Gerland training room" },
  { site: "Grenoble", date: "2026-12-03", time: "09:00", venue: "Grenoble Polygone workshop" },
  { site: "Grenoble", date: "2026-12-10", time: "09:00", venue: "Grenoble Polygone workshop" },
  { site: "Annecy", date: "2026-12-02", time: "14:00", venue: "Annecy Seynod depot" },
  { site: "Annecy", date: "2026-12-09", time: "14:00", venue: "Annecy Seynod depot" },
  { site: "Annecy", date: "2026-12-16", time: "14:00", venue: "Annecy Seynod depot" },
  { site: "Saint-Etienne", date: "2026-12-04", time: "10:00", venue: "Saint-Etienne Chateaucreux office" },
  { site: "Saint-Etienne", date: "2026-12-11", time: "10:00", venue: "Saint-Etienne Chateaucreux office" },
];

export const NOTIFICATIONS: NotificationItem[] = [
  { id: "N-4", type: "plansDue", params: { count: "4" }, ts: "2026-11-27T08:30:00", href: "/planner" },
  { id: "N-3", type: "workday", params: { count: "12", time: "2026-11-27T08:10:00" }, ts: "2026-11-27T08:10:00", href: "/admin" },
  { id: "N-2", type: "missingBuddy", params: { ids: "NH-03, NH-08" }, ts: "2026-11-26T17:55:00", href: "/starters?gap=buddy" },
  { id: "N-1", type: "safety", params: { ids: "NH-05, NH-11" }, ts: "2026-11-26T17:50:00", href: "/starters?gap=safety" },
];

const INTEGRATIONS: Integration[] = [
  { key: "workday", status: "connected", lastSync: "2026-11-27T08:10:00", records: 12 },
  { key: "m365", status: "syncing", lastSync: "2026-11-27T08:05:00", records: 34 },
  { key: "gmail", status: "warning", lastSync: "2026-11-26T17:40:00", records: 9 },
  { key: "replitAi", status: "connected", lastSync: null, records: 0 },
];

export function seedTasks(h: HireRecord): PlanTask[] {
  const keys = [...CHECKLIST_TEMPLATES.all, ...(FIELD_ROLES.includes(h.role) ? CHECKLIST_TEMPLATES.field : CHECKLIST_TEMPLATES.office)];
  return keys.map((key): PlanTask => {
    if (key === "buddy") return h.buddy ? { key, status: "scheduled", owner: h.buddy, due: h.startDate } : { key, status: "notStarted", owner: null, due: null };
    if (key === "safety") return { key, status: h.safety === "done" ? "done" : "notStarted", owner: null, due: null };
    return { key, status: "notStarted", owner: null, due: null };
  });
}

export function buildSeed(): WorkspaceData {
  const plans: Record<string, Plan> = {};
  const audit: AuditEntry[] = [];
  HIRES.forEach((h, i) => {
    const author = h.id === "NH-01" ? "Zoe Chauvin" : "Amelie Laurent";
    const minutes = 9 * 60 + 12 + i * 7;
    const createdAt = `2026-11-26T${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}:00`;
    plans[h.id] = {
      hireId: h.id, status: "draft", createdBy: author, lastEditedBy: author, createdAt,
      dueDate: format(subDays(parseISO(h.startDate), 4), "yyyy-MM-dd"),
      proposedBuddy: null, proposedSafetyDate: null, tasks: seedTasks(h),
      reminder: { subject: "", body: "" }, attachedAnswers: [], rejectReason: null, decidedBy: null, decidedAt: null,
    };
    audit.push({
      id: `AU-${String(i + 1).padStart(4, "0")}`, ts: createdAt, person: author,
      role: author === "Zoe Chauvin" ? "manager" : "coordinator", action: "create",
      record: { kind: "plan", ref: h.id }, field: "status", after: [{ kind: "status", value: "draft" }],
    });
  });
  audit.push({
    id: "AU-0013", ts: "2026-11-27T08:10:00", person: "Amelie Laurent", role: "coordinator",
    action: "integrationRefresh", record: { kind: "integration", ref: "Workday" }, field: "lastSync",
    before: [{ kind: "datetime", value: "2026-11-26T18:02:00" }, { kind: "integrationStatus", value: "connected" }],
    after: [{ kind: "datetime", value: "2026-11-27T08:10:00" }, { kind: "integrationStatus", value: "connected" }],
  });
  return {
    plans, answers: [], audit, integrations: INTEGRATIONS.map((x) => ({ ...x })),
    notificationsRead: false, answerSeq: 0, auditSeq: audit.length,
  };
}
