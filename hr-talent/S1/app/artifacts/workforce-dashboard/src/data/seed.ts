import { computeCells, type Inputs, type Location, type CrewRole, type Headcount, type Sliders } from "../../../../lib/api-zod/src/workforce-rules";
import type { AppNotification, AuditEntry, Integration, Person, Scenario, Summary } from "./types";
export const asOfDate = "2026-12-03";
export const snapshotDate = "2026-11-30";
export const locations: Location[] = [
  { id: "saudi", name: "Saudi Arabia", type: "Land", rotation: "28/28", rotationFactor: 2, rigs: { Q1: 10, Q2: 13, Q3: 17, Q4: 20 } },
  { id: "us", name: "US Permian", type: "Land", rotation: "14/14", rotationFactor: 2, rigs: { Q1: 18, Q2: 18, Q3: 17, Q4: 18 } },
  { id: "argentina", name: "Argentina (Vaca Muerta)", type: "Land", rotation: "14/14", rotationFactor: 2, rigs: { Q1: 7, Q2: 8, Q3: 9, Q4: 10 } },
  { id: "brazil", name: "Brazil offshore", type: "Offshore", rotation: "14/21", rotationFactor: 2.5, rigs: { Q1: 6, Q2: 7, Q3: 8, Q4: 8 } },
  { id: "guyana", name: "Guyana offshore", type: "Offshore", rotation: "21/21", rotationFactor: 2, rigs: { Q1: 3, Q2: 3, Q3: 4, Q4: 4 } },
  { id: "norway", name: "Norway offshore", type: "Offshore", rotation: "14/28", rotationFactor: 3, rigs: { Q1: 5, Q2: 5, Q3: 3, Q4: 3 } },
];
export const crewRoles: CrewRole[] = [
  { id: "dd", name: "Directional Driller", shortLabel: "DD", landSeats: 2, offshoreSeats: 2, seniorShare: 0.50 },
  { id: "mwd", name: "MWD/LWD Engineer", shortLabel: "MWD/LWD", landSeats: 2, offshoreSeats: 2, seniorShare: 0.40 },
  { id: "fluids", name: "Drilling Fluids Engineer", shortLabel: "Fluids", landSeats: 1, offshoreSeats: 2, seniorShare: 0.40 },
  { id: "field", name: "Field Specialist", shortLabel: "Field Specialist", landSeats: 2, offshoreSeats: 3, seniorShare: 0.25 },
  { id: "maintenance", name: "Maintenance Technician", shortLabel: "Maintenance", landSeats: 0.5, offshoreSeats: 1, seniorShare: 0.30 },
];
export const headcounts: Headcount[] = [
  { location: "saudi", role: "dd", headcount: 43, senior: 16 }, { location: "saudi", role: "mwd", headcount: 43, senior: 13 }, { location: "saudi", role: "fluids", headcount: 22, senior: 7 }, { location: "saudi", role: "field", headcount: 43, senior: 8 }, { location: "saudi", role: "maintenance", headcount: 11, senior: 2 },
  { location: "us", role: "dd", headcount: 85, senior: 43 }, { location: "us", role: "mwd", headcount: 85, senior: 34 }, { location: "us", role: "fluids", headcount: 43, senior: 17 }, { location: "us", role: "field", headcount: 85, senior: 21 }, { location: "us", role: "maintenance", headcount: 22, senior: 7 },
  { location: "argentina", role: "dd", headcount: 30, senior: 13 }, { location: "argentina", role: "mwd", headcount: 30, senior: 10 }, { location: "argentina", role: "fluids", headcount: 15, senior: 5 }, { location: "argentina", role: "field", headcount: 30, senior: 6 }, { location: "argentina", role: "maintenance", headcount: 8, senior: 2 },
  { location: "brazil", role: "dd", headcount: 32, senior: 16 }, { location: "brazil", role: "mwd", headcount: 32, senior: 13 }, { location: "brazil", role: "fluids", headcount: 32, senior: 13 }, { location: "brazil", role: "field", headcount: 48, senior: 12 }, { location: "brazil", role: "maintenance", headcount: 16, senior: 5 },
  { location: "guyana", role: "dd", headcount: 14, senior: 7 }, { location: "guyana", role: "mwd", headcount: 14, senior: 6 }, { location: "guyana", role: "fluids", headcount: 14, senior: 6 }, { location: "guyana", role: "field", headcount: 21, senior: 5 }, { location: "guyana", role: "maintenance", headcount: 7, senior: 2 },
  { location: "norway", role: "dd", headcount: 36, senior: 18 }, { location: "norway", role: "mwd", headcount: 36, senior: 14 }, { location: "norway", role: "fluids", headcount: 36, senior: 14 }, { location: "norway", role: "field", headcount: 54, senior: 14 }, { location: "norway", role: "maintenance", headcount: 18, senior: 5 },
];
export const inputs: Inputs = { locations, roles: crewRoles, headcounts };
export const baseSliders: Sliders = { saudi: 0, us: 0, argentina: 0, brazil: 0, guyana: 0, norway: 0 };
export const people: Person[] = [
  { id: "sophie", name: "Sophie Marchand", role: "manager" },
  { id: "arjun", name: "Arjun Nair", role: "analyst" },
  { id: "faris", name: "Faris Al-Otaibi", role: "operations" },
  { id: "elena", name: "Elena Rossi", role: "finance" },
];
export const defaultPersonId = "arjun" as const;
export const seedScenarios: Scenario[] = [
  { id: "SCN-BASE", name: "Base plan", nameKey: "base", sliders: baseSliders, scope: "all", createdBy: "arjun", createdAt: "2026-11-26T09:00:00" },
  { id: "SCN-SA20", name: "Saudi Arabia +20%", nameKey: "saudi", sliders: { ...baseSliders, saudi: 20 }, scope: "saudi", createdBy: "faris", createdAt: "2026-12-01T09:00:00" },
];
const makePlan = (id: string, quarter: Summary["quarter"], scope: Summary["scope"], scenario: Scenario, status: Summary["status"], by: Summary["createdBy"], text: string, textFr: string): Summary => ({
  id, quarter, scope, scenarioId: scenario.id, scenarioName: scenario.name, scenarioKey: scenario.nameKey, sliders: { ...scenario.sliders },
  cells: computeCells(inputs, scenario.sliders), text, textFr, status, createdBy: by, createdAt: "2026-12-01T09:00:00", lastEditedBy: by, lastEditedAt: "2026-12-02T10:00:00", submittedAt: status === "draft" ? null : "2026-12-02T11:00:00", decidedBy: status === "approved" ? "sophie" : null, decidedAt: status === "approved" ? "2026-12-02T14:00:00" : null, rejectionReason: null, aiDrafted: false,
});
export const seedSummaries: Summary[] = [
  makePlan("PLAN-Q2-ALL", "Q2", "all", seedScenarios[0], "approved", "arjun",
    "Rig plan input: Base plan, Q2 2027, all locations.\n\nForecast output: required headcount rises from 1,005 in Q1 to 1,101 in Q2. Review the location and role gaps before allocating crews.\n\nReported snapshot (30 Nov 2026): current headcount is 1,005; it is held constant across the forecast quarters.",
    "Plan d’appareils en entrée : plan de base, T2 2027, tous les sites.\n\nPrévision : les besoins passent de 1 005 au T1 à 1 101 au T2. Examiner les écarts par site et métier avant d’affecter les équipes.\n\nInstantané déclaré au 30 nov. 2026 : l’effectif actuel est de 1 005 et reste constant sur les trimestres prévus."),
  makePlan("PLAN-Q4-SA", "Q4", "saudi", seedScenarios[1], "submitted", "faris",
    "Rig plan input: Saudi Arabia +20%, Q4 2027.\n\nForecast output: Saudi Arabia requires 405 people against 162 current, a shortfall and net gap of −243 with no surplus. Directional Driller demand is 108 against 43, a gap of −65. Level 3+ requires 156 against 46, a −110 gap. Prioritise experienced crews before committing the activity uplift.\n\nReported snapshot: 30 Nov 2026. These figures cover Saudi Arabia only; the forecast is not reported headcount.",
    "Plan d’appareils en entrée : Arabie saoudite +20 %, T4 2027.\n\nPrévision : 405 personnes requises contre 162 actuelles, déficit et écart net −243, sans surplus. Foreurs directionnels : 108 requis contre 43, écart −65. Niveau 3+ : 156 requis contre 46, écart −110. Prioriser les équipes expérimentées avant d’engager cette hausse d’activité.\n\nInstantané déclaré : 30 nov. 2026. Ces chiffres couvrent uniquement l’Arabie saoudite ; la prévision n’est pas l’effectif déclaré."),
  makePlan("PLAN-Q4-ALL", "Q4", "all", seedScenarios[0], "draft", "arjun",
    "Rig plan input: Base plan, Q4 2027, all locations.\n\nForecast output: required 1,234, current snapshot 1,005, shortfall −319, surplus +90, net gap −229. Level 3+: required 474, current 354, shortfall −147, surplus +27, net gap −120. Saudi Arabia requires 338 versus 162, a −176 gap; Norway offshore has +75 surplus and US Permian +15.\n\nReported snapshot: 30 Nov 2026. Surpluses do not offset the shortfall measure. Prioritise experienced Saudi Arabia crews and validate mobility before redeployment.",
    "Plan d’appareils en entrée : plan de base, T4 2027, tous les sites.\n\nPrévision : 1 234 requis, 1 005 déclarés, déficit −319, surplus +90, écart net −229. Niveau 3+ : 474 requis, 354 actuels, déficit −147, surplus +27, net −120. Arabie saoudite : 338 requis contre 162, écart −176 ; Norvège en mer : +75 et bassin permien : +15.\n\nInstantané déclaré : 30 nov. 2026. Les surplus ne réduisent pas la mesure du déficit. Prioriser les équipes expérimentées en Arabie saoudite et valider la mobilité avant redéploiement."),
];
export const seedAudit: AuditEntry[] = [
  { id: "AUD-001", at: "2026-12-02T14:00:00", personId: "sophie", role: "manager", action: "approve", record: { type: "summary", id: "PLAN-Q2-ALL", label: "all", quarter: "Q2" }, changes: [{ field: "status", before: "submitted", after: "approved" }] },
  { id: "AUD-002", at: "2026-12-02T11:00:00", personId: "faris", role: "operations", action: "submit", record: { type: "summary", id: "PLAN-Q4-SA", label: "saudi", quarter: "Q4" }, changes: [{ field: "status", before: "draft", after: "submitted" }] },
  { id: "AUD-003", at: "2026-12-02T10:00:00", personId: "arjun", role: "analyst", action: "create", record: { type: "summary", id: "PLAN-Q4-ALL", label: "all", quarter: "Q4" }, changes: [{ field: "status", after: "draft" }] },
];
export const seedNotifications: AppNotification[] = [
  { id: "NTF-001", at: "2026-12-02T11:00:00", kind: "submitted", read: false, params: { scope: "saudi", quarter: "Q4", recordId: "PLAN-Q4-SA" } },
  { id: "NTF-002", at: "2026-12-02T10:00:00", kind: "ramp", read: false, params: { scope: "saudi" } },
];
export const seedIntegrations: Integration[] = [
  { id: "rigs", restingStatus: "connected", status: "connected", lastSync: "2026-12-03T07:00:00", records: locations.length },
  { id: "hr", restingStatus: "connected", status: "connected", lastSync: "2026-11-30T18:00:00", records: headcounts.length },
  { id: "competency", restingStatus: "connected", status: "connected", lastSync: "2026-11-30T18:15:00", records: headcounts.length },
  { id: "replit_ai", restingStatus: "connected", status: "connected", lastSync: "2026-12-03T08:15:00", records: seedSummaries.length },
];
