import type {
  AppNotification, AuditEntry, DataQualityNote, Integration, Month, Person, Scenario, Site, SiteName,
  Snapshot, SourceSnapshot, Summary,
} from "./types";

export const asOfDate = "2026-11-27";
export const SOURCE_FILE = "HR - people / Headcount by site.csv";
export const PLAN_REFERENCE = "FY2026 workforce plan v3";

export const sites: Site[] = [
  { name: "Lyon", code: "LYO", isHq: true, region: "Rhône" },
  { name: "Grenoble", code: "GRE", isHq: false, region: "Isère" },
  { name: "Annecy", code: "ANN", isHq: false, region: "Haute-Savoie" },
  { name: "Saint-Etienne", code: "STE", isHq: false, region: "Loire" },
];
export const months: Month[] = ["2026-08", "2026-09", "2026-10"];

const raw: [SiteName, Month, number, number, number, number][] = [
  ["Lyon", "2026-08", 520, 509, 4, 4],
  ["Lyon", "2026-09", 520, 509, 4, 5],
  ["Lyon", "2026-10", 520, 509, 4, 6],
  ["Grenoble", "2026-08", 280, 262, 4, 5],
  ["Grenoble", "2026-09", 280, 262, 4, 7],
  ["Grenoble", "2026-10", 280, 262, 4, 9],
  ["Annecy", "2026-08", 210, 208, 4, 2],
  ["Annecy", "2026-09", 210, 208, 4, 2],
  ["Annecy", "2026-10", 210, 208, 4, 3],
  ["Saint-Etienne", "2026-08", 190, 186, 4, 3],
  ["Saint-Etienne", "2026-09", 190, 186, 4, 2],
  ["Saint-Etienne", "2026-10", 190, 186, 4, 2],
];
export const snapshots: Snapshot[] = raw.map(([site, month, planned, actual, hires, leavers]) => ({ site, month, planned, actual, hires, leavers }));

export const sourceSnapshots: SourceSnapshot[] = [
  { id: "WD-2026-08", system: "Workday", month: "2026-08", extractedAt: "2026-09-02T06:40:00", file: SOURCE_FILE, description: "Headcount snapshot" },
  { id: "WD-2026-09", system: "Workday", month: "2026-09", extractedAt: "2026-10-02T06:40:00", file: SOURCE_FILE, description: "Headcount snapshot" },
  { id: "WD-2026-10", system: "Workday", month: "2026-10", extractedAt: "2026-11-03T06:40:00", file: SOURCE_FILE, description: "Headcount snapshot" },
  { id: "XR-PLAN-V3-08", system: "Xero", month: "2026-08", extractedAt: "2026-09-02T07:10:00", file: PLAN_REFERENCE, description: "Planned headcount" },
  { id: "XR-PLAN-V3-09", system: "Xero", month: "2026-09", extractedAt: "2026-10-02T07:10:00", file: PLAN_REFERENCE, description: "Planned headcount" },
  { id: "XR-PLAN-V3-10", system: "Xero", month: "2026-10", extractedAt: "2026-11-03T07:10:00", file: PLAN_REFERENCE, description: "Planned headcount" },
];

export const dataQualityNotes: DataQualityNote[] = sites.flatMap((s) =>
  months.flatMap((m, i) => {
    const notes: DataQualityNote[] = [{ id: `DQ-${s.code}-${m}-PLAN`, site: s.name, month: m, kind: "plan_flat" }];
    if (i > 0) notes.unshift({ id: `DQ-${s.code}-${m}-REC`, site: s.name, month: m, kind: "reconciliation" });
    else notes.push({ id: `DQ-${s.code}-${m}-REF`, site: s.name, month: m, kind: "plan_reference" });
    return notes;
  }),
);

export const people: Person[] = [
  { id: "lea", name: "Lea Garnier", role: "hr_director" },
  { id: "amelie", name: "Amelie Laurent", role: "workforce_analyst" },
  { id: "claire", name: "Claire Fontaine", role: "field_ops_director" },
  { id: "thomas", name: "Thomas Petit", role: "cfo" },
];
export const defaultPersonId = "amelie" as const;

export const seedScenarios: Scenario[] = [
  { id: "SCN-001", name: "Grenoble - October run-rate", site: "Grenoble", openingActual: 262, openingMonth: "2026-10", monthlyHires: 4, monthlyLeavers: 9, horizonMonths: 6, threshold: 250, createdBy: "amelie", createdAt: "2026-11-24T14:12:00" },
  { id: "SCN-002", name: "Lyon - recruitment push", site: "Lyon", openingActual: 509, openingMonth: "2026-10", monthlyHires: 8, monthlyLeavers: 6, horizonMonths: 6, threshold: 500, createdBy: "claire", createdAt: "2026-11-25T10:05:00" },
  { id: "SCN-003", name: "Grenoble - retention plan", site: "Grenoble", openingActual: 262, openingMonth: "2026-10", monthlyHires: 5, monthlyLeavers: 5, horizonMonths: 6, threshold: 250, createdBy: "lea", createdAt: "2026-11-26T15:48:00" },
];

export const seedSummaries: Summary[] = [
  {
    id: "SUM-2026-10-GRE", month: "2026-10", scope: "Grenoble", scenarioId: "SCN-001", status: "draft",
    text: "Reported (Workday snapshot): Grenoble closed October 2026 at 262 against a plan of 280, a gap of -18 (-6.4%), the widest of the four sites. Leavers rose for a third consecutive month, 5 -> 7 -> 9, while hires held at 4 per month.\n\nForecast (scenario SCN-001, Grenoble - October run-rate): if hires stay at 4 and leavers at 9 per month, headcount falls to 257 in November, 252 in December and 247 in January 2027, the first month below the 250 threshold.\n\nAsk: approve a retention review for Grenoble field teams before December rosters are fixed.",
    createdBy: "amelie", createdAt: "2026-11-26T09:05:00", lastEditedBy: "amelie", lastEditedAt: "2026-11-26T10:20:00",
    submittedAt: null, decidedBy: null, decidedAt: null, rejectionReason: null, aiDrafted: true,
  },
  {
    id: "SUM-2026-10-ALL", month: "2026-10", scope: "All sites", scenarioId: null, status: "submitted",
    text: "Reported (Workday snapshot): across the four sites, October 2026 actual headcount is 1,165 against a plan of 1,200, a gap of -35 (-2.9%). All four sites are below plan. Group leavers rose from 14 in August to 16 in September and 20 in October, against 16 hires per month. Lyon (4 -> 5 -> 6) and Grenoble (5 -> 7 -> 9) both show a rising leaver trend; Grenoble carries the largest gap at -18 (-6.4%).\n\nForecast (scenario): no scenario attached to this summary.\n\nAsk: prioritise Grenoble retention and Lyon replacement hiring in the November review.",
    createdBy: "amelie", createdAt: "2026-11-21T11:30:00", lastEditedBy: "amelie", lastEditedAt: "2026-11-24T16:02:00",
    submittedAt: "2026-11-25T16:40:00", decidedBy: null, decidedAt: null, rejectionReason: null, aiDrafted: false,
  },
  {
    id: "SUM-2026-10-LYO", month: "2026-10", scope: "Lyon", scenarioId: "SCN-002", status: "submitted",
    text: "Reported (Workday snapshot): Lyon headquarters closed October 2026 at 509 against a plan of 520, a gap of -11 (-2.1%). Leavers rose for a third month, 4 -> 5 -> 6, with hires steady at 4.\n\nForecast (scenario SCN-002, Lyon - recruitment push): with 8 hires and 6 leavers per month, headcount reaches 511 in November and 521 by April 2027, never falling below the 500 threshold.\n\nAsk: confirm budget for the recruitment push from December.",
    createdBy: "claire", createdAt: "2026-11-20T09:15:00", lastEditedBy: "claire", lastEditedAt: "2026-11-24T17:45:00",
    submittedAt: "2026-11-26T11:10:00", decidedBy: null, decidedAt: null, rejectionReason: null, aiDrafted: true,
  },
  {
    id: "SUM-2026-09-ALL", month: "2026-09", scope: "All sites", scenarioId: null, status: "approved",
    text: "Reported (Workday snapshot): September 2026 actual headcount is 1,165 against a plan of 1,200, a gap of -35 (-2.9%). All four sites are below plan. Group leavers rose from 14 in August to 16 in September, against 16 hires per month. Grenoble carries the largest gap at -18 (-6.4%).\n\nForecast (scenario): none attached.\n\nAsk: monitor Grenoble leavers closely in October.",
    createdBy: "amelie", createdAt: "2026-10-20T10:00:00", lastEditedBy: "amelie", lastEditedAt: "2026-10-22T15:30:00",
    submittedAt: "2026-10-23T09:20:00", decidedBy: "lea", decidedAt: "2026-10-30T14:05:00", rejectionReason: null, aiDrafted: false,
  },
  {
    id: "SUM-2026-09-GRE", month: "2026-09", scope: "Grenoble", scenarioId: null, status: "rejected",
    text: "Grenoble is at 262 against 280 in September and leavers went from 5 to 7. At this pace the site will be at around 250 by year end, so we need to act on retention now.",
    createdBy: "claire", createdAt: "2026-10-21T08:45:00", lastEditedBy: "claire", lastEditedAt: "2026-10-23T18:10:00",
    submittedAt: "2026-10-24T09:00:00", decidedBy: "lea", decidedAt: "2026-10-29T11:25:00",
    rejectionReason: "Separate the forecast from reported September figures before resubmitting.", aiDrafted: false,
  },
];

const sumRec = (id: string, scope: string, month: string) => ({ type: "summary" as const, id, label: scope, month });
const scnRec = (s: Scenario) => ({ type: "scenario" as const, id: s.id, label: s.name });
const intRec = (id: string, name: string) => ({ type: "integration" as const, id, label: name });
const scnFields = (s: Scenario) => `${s.site} · ${s.openingActual} · +${s.monthlyHires}/-${s.monthlyLeavers} · ${s.horizonMonths} · ${s.threshold}`;

export const seedAudit: AuditEntry[] = [
  { id: "AUD-0001", at: "2026-11-03T07:40:00", personId: "amelie", role: "workforce_analyst", action: "integration_refresh", record: intRec("workday", "Workday"), changes: [] },
  { id: "AUD-0002", at: "2026-11-03T08:05:00", personId: "lea", role: "hr_director", action: "integration_refresh", record: intRec("xero", "Xero"), changes: [] },
  { id: "AUD-0003", at: "2026-11-10T09:12:00", personId: "amelie", role: "workforce_analyst", action: "role_switch", record: { type: "person", id: "claire", label: "Claire Fontaine" }, changes: [{ field: "person", before: "Amelie Laurent", after: "Claire Fontaine" }] },
  { id: "AUD-0004", at: "2026-11-20T09:15:00", personId: "claire", role: "field_ops_director", action: "create", record: sumRec("SUM-2026-10-LYO", "Lyon", "2026-10"), changes: [{ field: "status", after: "draft" }] },
  { id: "AUD-0005", at: "2026-11-21T11:30:00", personId: "amelie", role: "workforce_analyst", action: "create", record: sumRec("SUM-2026-10-ALL", "All sites", "2026-10"), changes: [{ field: "status", after: "draft" }] },
  { id: "AUD-0006", at: "2026-11-24T14:12:00", personId: "amelie", role: "workforce_analyst", action: "create", record: scnRec(seedScenarios[0]), changes: [{ field: "fields", after: scnFields(seedScenarios[0]) }] },
  { id: "AUD-0007", at: "2026-11-24T16:02:00", personId: "amelie", role: "workforce_analyst", action: "edit", record: sumRec("SUM-2026-10-ALL", "All sites", "2026-10"), changes: [{ field: "text", before: "", after: "Reported (Workday snapshot): across the four sites, October 2026 actual headcount is 1,165..." }] },
  { id: "AUD-0008", at: "2026-11-24T17:45:00", personId: "claire", role: "field_ops_director", action: "ai_draft", record: sumRec("SUM-2026-10-LYO", "Lyon", "2026-10"), changes: [{ field: "text", before: "", after: "Reported (Workday snapshot): Lyon headquarters closed October 2026 at 509..." }, { field: "scenario", after: "SCN-002" }] },
  { id: "AUD-0009", at: "2026-11-25T10:05:00", personId: "claire", role: "field_ops_director", action: "create", record: scnRec(seedScenarios[1]), changes: [{ field: "fields", after: scnFields(seedScenarios[1]) }] },
  { id: "AUD-0010", at: "2026-11-25T16:40:00", personId: "amelie", role: "workforce_analyst", action: "submit", record: sumRec("SUM-2026-10-ALL", "All sites", "2026-10"), changes: [{ field: "status", before: "draft", after: "submitted" }] },
  { id: "AUD-0011", at: "2026-11-26T09:05:00", personId: "amelie", role: "workforce_analyst", action: "create", record: sumRec("SUM-2026-10-GRE", "Grenoble", "2026-10"), changes: [{ field: "status", after: "draft" }] },
  { id: "AUD-0012", at: "2026-11-26T10:20:00", personId: "amelie", role: "workforce_analyst", action: "ai_draft", record: sumRec("SUM-2026-10-GRE", "Grenoble", "2026-10"), changes: [{ field: "text", before: "", after: "Reported (Workday snapshot): Grenoble closed October 2026 at 262..." }, { field: "scenario", after: "SCN-001" }] },
  { id: "AUD-0013", at: "2026-11-26T11:10:00", personId: "claire", role: "field_ops_director", action: "submit", record: sumRec("SUM-2026-10-LYO", "Lyon", "2026-10"), changes: [{ field: "status", before: "draft", after: "submitted" }] },
  { id: "AUD-0014", at: "2026-11-26T15:48:00", personId: "lea", role: "hr_director", action: "create", record: scnRec(seedScenarios[2]), changes: [{ field: "fields", after: scnFields(seedScenarios[2]) }] },
  { id: "AUD-0015", at: "2026-11-26T18:00:00", personId: "amelie", role: "workforce_analyst", action: "integration_refresh", record: intRec("m365", "Microsoft 365"), changes: [] },
  { id: "AUD-0016", at: "2026-11-27T06:00:00", personId: "lea", role: "hr_director", action: "integration_refresh", record: intRec("xero", "Xero"), changes: [] },
  { id: "AUD-0017", at: "2026-11-27T07:30:00", personId: "amelie", role: "workforce_analyst", action: "integration_refresh", record: intRec("workday", "Workday"), changes: [] },
  { id: "AUD-0018", at: "2026-11-27T08:15:00", personId: "amelie", role: "workforce_analyst", action: "integration_refresh", record: intRec("replit_ai", "Replit AI"), changes: [] },
];

export const seedNotifications: AppNotification[] = [
  { id: "NTF-004", at: "2026-11-27T08:20:00", kind: "sync_warning", read: false, params: { system: "Xero" } },
  { id: "NTF-003", at: "2026-11-27T07:45:00", kind: "leavers_rising", read: false, params: { scope: "Grenoble", values: "5 -> 7 -> 9" } },
  { id: "NTF-002", at: "2026-11-26T11:10:00", kind: "submitted", read: false, params: { scope: "Lyon", month: "2026-10", recordId: "SUM-2026-10-LYO" } },
  { id: "NTF-001", at: "2026-11-25T16:40:00", kind: "submitted", read: true, params: { scope: "All sites", month: "2026-10", recordId: "SUM-2026-10-ALL" } },
];

export const seedIntegrations: Integration[] = [
  { id: "workday", name: "Workday", restingStatus: "connected", status: "connected", lastSync: "2026-11-27T07:30:00", records: 1165 },
  { id: "xero", name: "Xero", restingStatus: "warning", status: "warning", lastSync: "2026-11-27T06:00:00", records: 48 },
  { id: "m365", name: "Microsoft 365", restingStatus: "connected", status: "connected", lastSync: "2026-11-26T18:00:00", records: 12 },
  { id: "replit_ai", name: "Replit AI", restingStatus: "connected", status: "connected", lastSync: "2026-11-27T08:15:00", records: 14 },
];
