/**
 * Policy rule engine: evaluates all six rules against every line.
 * Each line always receives six results (pass, fail or not applicable).
 * Rule names/wording live in the translation file under "rules.R1".."rules.R6";
 * reasons live under "ruleResult.<ruleId>.<outcome|variant>".
 */
import type { LineEnrichment, LineEvaluation, RuleId, RuleResult, SourceLine } from "./types";

export const RULE_IDS: RuleId[] = ["R1", "R2", "R3", "R4", "R5", "R6"];

export const POLICY = {
  hotelCapEur: 160,
  hotelCapParisEur: 210,
  receiptThresholdEur: 25,
  mealCapPerPersonEur: 35,
  alcoholKeywords: ["wine", "beer", "alcohol", "champagne", "spirits", "vin", "biere", "bière", "alcool"],
} as const;

/** Which review domain owns a rule failure: payroll reviews go to HR, expense reviews to the expense accountant. */
export function domainForLine(line: SourceLine): "payroll" | "expense" {
  return line.type === "payroll" ? "payroll" : "expense";
}

function result(ruleId: RuleId, outcome: RuleResult["outcome"], variant: string, params: Record<string, string | number> = {}, flaggedEur = 0, relatedLineId?: string): RuleResult {
  return { ruleId, outcome, reasonKey: `${ruleId}.${variant}`, params, flaggedEur, relatedLineId };
}

/** R1 Hotels: at most EUR 160 a night (EUR 210 in Paris). */
function hotelCap(line: SourceLine, enr: LineEnrichment): RuleResult {
  if (line.category !== "hotel") return result("R1", "na", "na");
  const city = enr.stayCity ?? line.note ?? "";
  const cap = city === "Paris" ? POLICY.hotelCapParisEur : POLICY.hotelCapEur;
  if (line.amount_eur > cap) {
    const over = line.amount_eur - cap;
    return result("R1", "fail", "fail", { amount: line.amount_eur, cap, over, city }, line.amount_eur);
  }
  return result("R1", "pass", "pass", { amount: line.amount_eur, cap, city });
}

/** R2 Weekend overtime needs a manager approval reference. Shift type comes from the payroll note (weekday/weekend). */
function weekendOvertime(line: SourceLine): RuleResult {
  if (line.type !== "payroll" || line.category !== "overtime") return result("R2", "na", "na");
  if (line.note.trim().toLowerCase() !== "weekend") return result("R2", "na", "weekday");
  if (!line.approval_ref.trim()) return result("R2", "fail", "fail", { amount: line.amount_eur }, line.amount_eur);
  return result("R2", "pass", "pass", { ref: line.approval_ref });
}

/** R3 The same receipt can be claimed only once. The first line (in line order) claiming a receipt stands. */
function duplicateReceipt(line: SourceLine, enr: LineEnrichment, firstClaim: Map<string, string>): RuleResult {
  if (line.type !== "expense" || !enr.receiptRef) return result("R3", "na", "na");
  const first = firstClaim.get(enr.receiptRef);
  if (first && first !== line.line_id) {
    return result("R3", "fail", "fail", { receipt: enr.receiptRef, original: first, amount: line.amount_eur }, line.amount_eur, first);
  }
  return result("R3", "pass", "pass", { receipt: enr.receiptRef });
}

/** R4 Alcohol is never reimbursed. */
function alcohol(line: SourceLine): RuleResult {
  if (line.type !== "expense") return result("R4", "na", "na");
  const text = line.note.toLowerCase();
  const hit = POLICY.alcoholKeywords.find((k) => text.includes(k));
  if (hit) return result("R4", "fail", "fail", { note: line.note, amount: line.amount_eur }, line.amount_eur);
  return result("R4", "pass", "pass");
}

/** R5 Every claim over EUR 25 needs a receipt. */
function receiptRequired(line: SourceLine): RuleResult {
  if (line.type !== "expense") return result("R5", "na", "na");
  if (line.amount_eur <= POLICY.receiptThresholdEur) return result("R5", "na", "under", { threshold: POLICY.receiptThresholdEur });
  if (line.receipt !== "yes") return result("R5", "fail", "fail", { amount: line.amount_eur, threshold: POLICY.receiptThresholdEur }, line.amount_eur);
  return result("R5", "pass", "pass", { threshold: POLICY.receiptThresholdEur });
}

/** R6 Meals: at most EUR 35 per person. */
function mealCap(line: SourceLine, enr: LineEnrichment): RuleResult {
  if (line.category !== "meal") return result("R6", "na", "na");
  const people = enr.attendees && enr.attendees > 0 ? enr.attendees : 1;
  const perPerson = Math.round((line.amount_eur / people) * 100) / 100;
  if (perPerson > POLICY.mealCapPerPersonEur) {
    return result("R6", "fail", "fail", { perPerson, cap: POLICY.mealCapPerPersonEur, over: perPerson - POLICY.mealCapPerPersonEur }, line.amount_eur);
  }
  return result("R6", "pass", "pass", { perPerson, cap: POLICY.mealCapPerPersonEur });
}

/** Evaluate every line against all six rules. */
export function evaluateLines(lines: SourceLine[], enrichment: Record<string, LineEnrichment>): LineEvaluation[] {
  const firstClaim = new Map<string, string>();
  for (const line of lines) {
    const ref = enrichment[line.line_id]?.receiptRef;
    if (line.type === "expense" && ref && !firstClaim.has(ref)) firstClaim.set(ref, line.line_id);
  }
  return lines.map((line) => {
    const enr = enrichment[line.line_id];
    const results: RuleResult[] = [
      hotelCap(line, enr),
      weekendOvertime(line),
      duplicateReceipt(line, enr, firstClaim),
      alcohol(line),
      receiptRequired(line),
      mealCap(line, enr),
    ];
    return { lineId: line.line_id, results, failedRuleIds: results.filter((r) => r.outcome === "fail").map((r) => r.ruleId) };
  });
}

/** Lines that also claim the same receipt (for linking a duplicate to its original and vice versa). */
export function linesSharingReceipt(lineId: string, lines: SourceLine[], enrichment: Record<string, LineEnrichment>): string[] {
  const ref = enrichment[lineId]?.receiptRef;
  if (!ref) return [];
  return lines.filter((l) => l.line_id !== lineId && enrichment[l.line_id]?.receiptRef === ref).map((l) => l.line_id);
}
