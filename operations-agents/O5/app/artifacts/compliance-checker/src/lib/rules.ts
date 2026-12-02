import type { Column, Evidence, Gap, Rule, Supplier, Issue } from '@/lib/types';
import { RULES } from '@/lib/types';

export interface RuleResult { rule: Rule; pass: boolean; issue: Issue | null }

export function evaluateRule(s: Supplier, rule: Rule, reviewDate: string): RuleResult {
  if (rule === 'insurance') {
    const pass = s.insuranceExpiry >= reviewDate;
    return { rule, pass, issue: pass ? null : 'expired' };
  }
  if (rule === 'safety_certificate') {
    return { rule, pass: s.safetyCertificate, issue: s.safetyCertificate ? null : 'missing' };
  }
  return { rule, pass: s.dpaSigned, issue: s.dpaSigned ? null : 'missing' };
}

export function evaluateSupplier(s: Supplier, reviewDate: string): RuleResult[] {
  return RULES.map((r) => evaluateRule(s, r, reviewDate));
}

export interface RunSummary {
  bySupplier: Record<string, RuleResult[]>;
  suppliers: number;
  checks: number;
  passes: number;
  fails: number;
  suppliersWithGaps: number;
  compliant: number;
  byRule: Record<Rule, number>;
}

export function runAll(suppliers: Supplier[], reviewDate: string): RunSummary {
  const bySupplier: Record<string, RuleResult[]> = {};
  const byRule: Record<Rule, number> = { insurance: 0, safety_certificate: 0, dpa: 0 };
  let passes = 0;
  let fails = 0;
  let withGaps = 0;
  for (const s of suppliers) {
    const res = evaluateSupplier(s, reviewDate);
    bySupplier[s.id] = res;
    let any = false;
    for (const r of res) {
      if (r.pass) passes++;
      else {
        fails++;
        any = true;
        byRule[r.rule]++;
      }
    }
    if (any) withGaps++;
  }
  return {
    bySupplier,
    suppliers: suppliers.length,
    checks: passes + fails,
    passes,
    fails,
    suppliersWithGaps: withGaps,
    compliant: suppliers.length - withGaps,
    byRule,
  };
}

export type ValidityKey = 'valid' | 'wrongType' | 'notYetEffective' | 'expiresBefore';
export function evidenceValidity(ev: Evidence, rule: Rule, reviewDate: string): { valid: boolean; key: ValidityKey } {
  if (ev.documentType !== rule) return { valid: false, key: 'wrongType' };
  if (ev.effectiveDate > reviewDate) return { valid: false, key: 'notYetEffective' };
  if (ev.expiryDate < reviewDate) return { valid: false, key: 'expiresBefore' };
  return { valid: true, key: 'valid' };
}

export function gapColumn(g: Gap): Column {
  if (g.resolvedAt) return 'resolved';
  if (g.packet.evidence) return 'evidence_received';
  return 'open';
}

/** Unresolved gap whose rule passes at the latest run. */
export function isPassingNow(g: Gap, summary: RunSummary): boolean {
  if (g.resolvedAt) return false;
  const r = summary.bySupplier[g.supplierId]?.find((x) => x.rule === g.rule);
  return !!r && r.pass;
}
