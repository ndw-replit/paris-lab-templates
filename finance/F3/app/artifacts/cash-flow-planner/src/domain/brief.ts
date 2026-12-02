/**
 * Builds the request body for the AI "Draft treasury brief" (POST /api/treasury-brief).
 * Facts come from the engine so the model only words them; it never invents figures.
 * Text fields are plain English facts; the server tells the model which language to write in.
 */
import type { TreasuryBriefInput } from '@workspace/api-client-react';
import { brand } from '@/config/brand';
import { CASH_FLOOR, EVIDENCE } from '@/data/seed';
import { facilityInterestEur, weekStartDate } from '@/domain/engine';
import { personById } from '@/domain/permissions';
import type { Lang, PlanAction, Scenario, ScenarioAnalysis } from '@/domain/types';

const r2 = (n: number) => Math.round(n * 100) / 100;

function describeAction(a: PlanAction): string {
  const p = a.params;
  switch (a.kind) {
    case 'facilityDraw':
      return `Draw EUR ${p.amount}k on the revolving credit facility in week ${p.drawWeek}, repay in week ${p.repayWeek} at ${p.ratePct}% (interest EUR ${p.interestEur}, paid on repayment, no fee).`;
    case 'supplierDeferral':
      return `Defer EUR ${p.amount}k of the week ${p.fromWeek} supplier payment run to week ${p.toWeek} (cost EUR ${p.costEur}; subject to supplier agreement).`;
    case 'collectionChase':
      return `Chase ${p.counterparty} to pay EUR ${p.amount}k in week ${p.toWeek} instead of week ${p.fromWeek} (chase cost EUR ${p.costEur}; subject to customer confirmation).`;
    case 'receiptTiming':
      return `Assume ${p.counterparty} pays EUR ${p.amount}k in week ${p.toWeek} instead of week ${p.fromWeek}.`;
    case 'payrollAdjustment':
      return `Payroll adjustment of EUR ${p.amount}k in week ${p.week}.`;
    case 'movementEdit':
      return `${p.count} forecast line(s) adjusted in this scenario (source forecast unchanged).`;
  }
}

export function buildBriefInput(scenario: Scenario, analysis: ScenarioAnalysis, lang: Lang, scenarioLabel: string): TreasuryBriefInput {
  const gs = analysis.requiredDraw;
  const pre = analysis.preMitigation;
  const decisionDueWeek = analysis.decisionDueWeek ?? 1;
  const email = EVIDENCE.find((e) => e.id === 'ev-rhone-email');
  const policy = EVIDENCE.find((e) => e.id === 'ev-policy');
  const assumptions = EVIDENCE.find((e) => e.id === 'ev-assumptions');

  const evidence: string[] = [
    `Xero 13-week cash forecast synced 27 Nov 2026: opening cash EUR ${analysis.openingCash}k; before mitigation closing cash falls below the EUR ${CASH_FLOOR}k floor in week(s) ${pre.breachWeeks.join(', ') || 'none'} (lowest EUR ${r2(pre.minCash)}k in week ${pre.minCashWeek}).`,
    policy ? `Treasury policy: ${policy.body}` : '',
    email ? `Email ${email.date.slice(0, 10)} from ${email.from} to ${email.to}, subject "${email.subject}": ${email.body}` : '',
    assumptions ? `Planning assumptions: ${assumptions.body}` : '',
    `Week 1 starts Monday ${weekStartDate(1)}. CFO decision due by week ${decisionDueWeek} (week starting ${weekStartDate(decisionDueWeek)}), two weeks before the first breach.`,
  ].filter(Boolean);

  const facilityAmount = gs.amount > 0 ? gs.amount : 160;
  const drawWeek = gs.drawWeek ?? 7;
  const repayWeek = gs.repayWeek ?? 9;
  const mitigations = [
    {
      option: 'Revolving credit facility draw',
      description: `Draw EUR ${facilityAmount}k in week ${drawWeek}, repay in week ${repayWeek}, 6% annual interest, no fee.`,
      costEur: r2(facilityInterestEur(facilityAmount, 6, drawWeek, repayWeek)),
      condition: 'Within the existing facility; CFO decision needed at least two weeks before the breach.',
    },
    {
      option: 'Supplier payment-run deferral',
      description: 'Defer EUR 160k of the week 7 supplier run to week 9.',
      costEur: 800,
      condition: 'Subject to supplier agreement.',
    },
    {
      option: 'Collection chase',
      description: 'Ask Rhone Metro Authority to pay the EUR 1,100k in week 7 instead of week 9.',
      costEur: 500,
      condition: 'Subject to customer confirmation; the customer has cited its year-end approval cycle.',
    },
  ];

  const author = personById(scenario.createdBy);
  return {
    language: lang,
    companyName: brand.companyName,
    scenarioName: scenarioLabel,
    scenarioDescription: scenario.description || undefined,
    floorEurK: CASH_FLOOR,
    decisionDueWeek,
    planStatus: scenario.plan?.status,
    author: `${author.name}`,
    weeks: analysis.weeks.map((w) => ({
      week: w.week,
      openingCash: r2(w.opening),
      receipts: r2(w.receipts),
      payments: r2(w.payments),
      closingCash: r2(w.closing),
      headroom: r2(w.headroom),
    })),
    evidence,
    mitigations,
    plannedActions: analysis.actions.map(describeAction),
  };
}
