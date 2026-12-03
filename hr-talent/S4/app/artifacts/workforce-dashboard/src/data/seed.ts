import { defaultInputs, optimise, type StaffingNeed, type OptionRate } from "../../../../lib/api-zod/src/business-rules";
import type { AppNotification, AuditEntry, Decision, Integration, Person } from "./types";
export const asOfDate = "2026-12-03";
// Workforce plan / Staffing needs.csv
export const staffingNeeds: StaffingNeed[] = [
  { id: "saudi", need: "Saudi Arabia · Directional Drillers", location: "Saudi Arabia", role: "Directional Driller", seats: 12, durationMonths: 18, startsInMonths: 3, level3Share: 0.50, inCountryMin: 0.30, contractorCap: 0.20, trainingCap: 0.25 },
  { id: "brazil", need: "Brazil offshore · MWD/LWD Engineers", location: "Brazil offshore", role: "MWD/LWD Engineer", seats: 8, durationMonths: 12, startsInMonths: 2, level3Share: 0.40, inCountryMin: 0.50, contractorCap: 0.25, trainingCap: 0.20 },
  { id: "argentina", need: "Argentina (Vaca Muerta) · Field Specialists", location: "Argentina (Vaca Muerta)", role: "Field Specialist", seats: 20, durationMonths: 12, startsInMonths: 1, level3Share: 0.25, inCountryMin: 0.70, contractorCap: 0.30, trainingCap: 0.20 },
];
// Compensation / Option rates USD.csv
export const optionRates: OptionRate[] = [
  { needId: "saudi", option: "hire", monthlyPay: 15000, monthlyAllowances: 4000, oneOff: 48000, leadTimeMonths: 4.0 },
  { needId: "saudi", option: "train", monthlyPay: 16000, monthlyAllowances: 4000, oneOff: 30000, leadTimeMonths: 3.0 },
  { needId: "saudi", option: "redeploy", monthlyPay: 17000, monthlyAllowances: 9000, oneOff: 12000, leadTimeMonths: 1.5 },
  { needId: "saudi", option: "contractor", monthlyPay: 28900, monthlyAllowances: 0, oneOff: 0, leadTimeMonths: 0 },
  { needId: "brazil", option: "hire", monthlyPay: 16000, monthlyAllowances: 5000, oneOff: 55000, leadTimeMonths: 3.0 },
  { needId: "brazil", option: "train", monthlyPay: 17000, monthlyAllowances: 5000, oneOff: 35000, leadTimeMonths: 3.0 },
  { needId: "brazil", option: "redeploy", monthlyPay: 19000, monthlyAllowances: 11000, oneOff: 15000, leadTimeMonths: 1 },
  { needId: "brazil", option: "contractor", monthlyPay: 33000, monthlyAllowances: 0, oneOff: 0, leadTimeMonths: 0 },
  { needId: "argentina", option: "hire", monthlyPay: 7000, monthlyAllowances: 2000, oneOff: 14000, leadTimeMonths: 2 },
  { needId: "argentina", option: "train", monthlyPay: 7500, monthlyAllowances: 2000, oneOff: 9000, leadTimeMonths: 1.5 },
  { needId: "argentina", option: "redeploy", monthlyPay: 10000, monthlyAllowances: 5000, oneOff: 8000, leadTimeMonths: 1 },
  { needId: "argentina", option: "contractor", monthlyPay: 13500, monthlyAllowances: 0, oneOff: 0, leadTimeMonths: 0 },
];
export const people: Person[] = [
  { id: "nadia", name: "Nadia Haddad", role: "compensation_manager" },
  { id: "arjun", name: "Arjun Nair", role: "workforce_analyst" },
  { id: "faris", name: "Faris Al-Otaibi", role: "saudi_operations_manager" },
  { id: "elena", name: "Elena Rossi", role: "finance_partner" },
];
export const defaultPersonId = "arjun" as const;
export const seedDecisions: Decision[] = staffingNeeds.map(need => ({
  id: `DEC-${need.id.toUpperCase()}-2027`, needId: need.id, inputs: defaultInputs(need), result: optimise(need, optionRates),
  status: need.id === "argentina" ? "approved" : need.id === "saudi" ? "submitted" : "draft",
  text: "", textCode: "seed_recommendation",
  createdBy: need.id === "saudi" ? "faris" : "arjun", lastEditedBy: need.id === "saudi" ? "faris" : "arjun",
  createdAt: "2026-12-01T09:00:00", lastEditedAt: "2026-12-02T10:00:00",
  submittedAt: need.id === "brazil" ? null : "2026-12-02T11:00:00",
  decidedBy: need.id === "argentina" ? "nadia" : null, decidedAt: need.id === "argentina" ? "2026-12-02T14:30:00" : null,
  comment: "", commentCode: need.id === "argentina" ? "seed_approval" : undefined, aiDrafted: false,
}));
export const seedAudit: AuditEntry[] = seedDecisions.flatMap((d, index) => {
  const record: AuditEntry["record"] = { type: "decision", id: d.id, label: d.needId };
  const rows: AuditEntry[] = [{ id: `AUD-${index}-CREATE`, at: d.createdAt, personId: d.createdBy, role: d.createdBy === "faris" ? "saudi_operations_manager" : "workforce_analyst", action: "create", record, changes: [{ field: "status", after: "draft" }, { field: "totalCost", after: String(d.result.totalCost) }] }];
  if (d.submittedAt) rows.push({ id: `AUD-${index}-SUBMIT`, at: d.submittedAt, personId: d.createdBy, role: d.createdBy === "faris" ? "saudi_operations_manager" : "workforce_analyst", action: "submit", record, changes: [{ field: "status", before: "draft", after: "submitted" }] });
  if (d.decidedAt) rows.push({ id: `AUD-${index}-APPROVE`, at: d.decidedAt, personId: "nadia", role: "compensation_manager", action: "approve", record, changes: [{ field: "status", before: "submitted", after: "approved" }, { field: "comment", after: "seed_approval" }] });
  return rows;
}).sort((a, b) => b.at.localeCompare(a.at));
export const seedNotifications: AppNotification[] = [
  { id: "NTF-SA", at: "2026-12-02T11:00:00", kind: "submitted", read: false, params: { scope: "saudi", recordId: "DEC-SAUDI-2027" } },
];
export const seedIntegrations: Integration[] = [
  { id: "payroll", restingStatus: "connected", status: "connected", lastSync: "2026-12-03T07:30:00", records: optionRates.length },
  { id: "mobility", restingStatus: "connected", status: "connected", lastSync: "2026-12-03T07:35:00", records: staffingNeeds.length },
  { id: "contractors", restingStatus: "connected", status: "connected", lastSync: "2026-12-03T07:40:00", records: staffingNeeds.length },
  { id: "replit_ai", restingStatus: "connected", status: "connected", lastSync: "2026-12-03T08:15:00", records: seedDecisions.length },
];
