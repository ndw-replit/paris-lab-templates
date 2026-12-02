import type { ExceptionReason, Invoice, MatchResult, MatchingRun, PersonId, PurchaseOrder } from './types';

/**
 * Applies the AP matching policy:
 *  - pay automatically only when the invoice is within `tolerancePct` of its PO;
 *  - an approver must check invoices more than `tolerancePct` above the PO,
 *    invoices with no PO number, and invoice numbers already received.
 *
 * Exposure:
 *  - over tolerance: full amount above the PO (overpayment exposure)
 *  - duplicate: full invoice amount (overpayment exposure)
 *  - no PO / unknown PO: invoice amount (missing-PO value, kept separate)
 *
 * Once flagged, an exception stays flagged on later runs until an approved
 * decision closes it, so edits alone can never clear a control.
 */
export function computeMatching(args: {
  invoices: Invoice[];
  purchaseOrders: PurchaseOrder[];
  previous: MatchingRun | null;
  periodId: string;
  runAt: string;
  runBy: PersonId;
  tolerancePct: number;
}): MatchingRun {
  const { invoices, purchaseOrders, previous, periodId, runAt, runBy, tolerancePct } = args;
  const poByNumber = new Map(purchaseOrders.map((p) => [p.poNumber, p]));

  // Earliest-received copy wins; later copies with the same number + supplier are duplicates.
  const ordered = invoices
    .map((inv, index) => ({ inv, index }))
    .sort((a, b) => a.inv.receivedDate.localeCompare(b.inv.receivedDate) || a.index - b.index);
  const firstSeen = new Map<string, string>();
  const duplicateOf = new Map<string, string>();
  for (const { inv } of ordered) {
    const id = `${inv.current.supplier}::${inv.invoiceNumber}`;
    const first = firstSeen.get(id);
    if (first) duplicateOf.set(inv.key, first);
    else firstSeen.set(id, inv.key);
  }

  const results: Record<string, MatchResult> = {};
  for (const inv of invoices) {
    const effectivePo = inv.linkedPo ?? inv.current.poNumber ?? null;
    const po = effectivePo ? poByNumber.get(effectivePo) ?? null : null;
    const amount = inv.current.amount;
    const poAmount = po ? po.amount : null;
    const varianceEur = poAmount !== null ? round2(amount - poAmount) : null;
    const variancePct = poAmount ? round1(((amount - poAmount) / poAmount) * 100) : null;

    let finding: ExceptionReason | null = null;
    if (duplicateOf.has(inv.key)) finding = 'duplicate';
    // Policy: "has no PO number" refers to the invoice as received, so linking a PO
    // later does not remove the approver check.
    else if (!inv.received.poNumber) finding = 'missing_po';
    else if (!po) finding = 'po_not_found';
    else if (variancePct !== null && variancePct > tolerancePct) finding = 'over_tolerance';

    const prev = previous?.results[inv.key];
    const flagged = finding !== null || Boolean(prev?.flagged);
    const reason = finding ?? prev?.reason ?? null;

    let overpaymentEur = 0;
    let missingPoEur = 0;
    if (flagged && reason) {
      if (reason === 'duplicate') overpaymentEur = amount;
      else if (reason === 'missing_po' || reason === 'po_not_found') missingPoEur = amount;
      else if (reason === 'over_tolerance') overpaymentEur = Math.max(0, varianceEur ?? 0);
    }

    results[inv.key] = {
      invoiceKey: inv.key,
      effectivePo,
      poAmount,
      varianceEur,
      variancePct,
      flagged,
      reason: flagged ? reason : null,
      latestFinding: finding,
      duplicateOfKey: duplicateOf.get(inv.key) ?? null,
      overpaymentEur,
      missingPoEur,
      exposureEur: overpaymentEur + missingPoEur,
    };
  }

  return { periodId, runAt, runBy, results };
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}
function round2(n: number) {
  return Math.round(n * 100) / 100;
}
