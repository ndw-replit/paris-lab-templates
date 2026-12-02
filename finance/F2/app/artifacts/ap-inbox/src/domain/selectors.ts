import type {
  Email,
  Evidence,
  Invoice,
  MatchResult,
  PaymentDecision,
  Person,
  PersonId,
  PurchaseOrder,
  Resolution,
  ReviewStatus,
  WorkspaceData,
} from './types';

/** One invoice with everything a table row or drawer needs. */
export interface InvoiceRow {
  invoice: Invoice;
  match: MatchResult;
  resolution: Resolution | undefined;
  owner: Person;
  /** PO as received on the invoice (stays blank when none was received). */
  receivedPo: string | null;
  /** PO amount used for comparison (linked PO if any, else the received PO). */
  purchaseOrder: PurchaseOrder | null;
  reviewStatus: ReviewStatus;
  paymentDecision: PaymentDecision;
  /** True when any extracted field differs from the received value. */
  edited: boolean;
}

export interface OverviewKpis {
  invoiceCount: number;
  invoiceValueEur: number;
  exceptionCount: number;
  matchedCount: number;
  /** Identified overpayment exposure: amounts above PO tolerance + duplicate amounts. */
  overpaymentExposureEur: number;
  /** Overpayment exposure on exceptions not yet closed by an approved decision. */
  overpaymentOpenEur: number;
  /** Value of invoices received without a usable PO. Kept separate from overpayment. */
  missingPoValueEur: number;
  missingPoOpenEur: number;
  awaitingApprovalCount: number;
  approvedCount: number;
  openCount: number;
}

export interface SupplierBreakdown {
  supplier: string;
  matchedCount: number;
  exceptionCount: number;
  matchedValueEur: number;
  exceptionValueEur: number;
}

export function invoicesForPeriod(data: WorkspaceData, periodId: string): Invoice[] {
  return data.invoices.filter((inv) => inv.receivedDate.startsWith(periodId));
}

export function resolutionFor(data: WorkspaceData, invoiceKey: string): Resolution | undefined {
  return data.resolutions.find((r) => r.invoiceKey === invoiceKey);
}

export function reviewStatusOf(match: MatchResult, resolution: Resolution | undefined): ReviewStatus {
  if (!match.flagged) return 'matched';
  return resolution ? resolution.status : 'open';
}

/** Payment decision recorded in AP Inbox. This never triggers a bank payment. */
export function paymentDecisionOf(match: MatchResult, resolution: Resolution | undefined): PaymentDecision {
  if (!match.flagged) return 'auto_cleared';
  if (resolution?.status === 'approved') {
    if (resolution.action === 'release' || resolution.action === 'confirm_po') return 'cleared_by_approval';
    if (resolution.action === 'request_correction') return 'awaiting_correction';
  }
  return 'held';
}

export function isEdited(inv: Invoice): boolean {
  const a = inv.received;
  const b = inv.current;
  return (
    a.supplier !== b.supplier ||
    a.poNumber !== b.poNumber ||
    a.amount !== b.amount ||
    a.invoiceDate !== b.invoiceDate ||
    a.description !== b.description
  );
}

export function buildRows(data: WorkspaceData, periodId: string, peopleById: Record<PersonId, Person>): InvoiceRow[] {
  const poByNumber = new Map(data.purchaseOrders.map((p) => [p.poNumber, p]));
  return invoicesForPeriod(data, periodId).map((invoice) => {
    const match = data.matching.results[invoice.key] ?? emptyMatch(invoice.key);
    const resolution = resolutionFor(data, invoice.key);
    return {
      invoice,
      match,
      resolution,
      owner: peopleById[invoice.ownerId],
      receivedPo: invoice.received.poNumber,
      purchaseOrder: match.effectivePo ? poByNumber.get(match.effectivePo) ?? null : null,
      reviewStatus: reviewStatusOf(match, resolution),
      paymentDecision: paymentDecisionOf(match, resolution),
      edited: isEdited(invoice),
    };
  });
}

export function computeKpis(rows: InvoiceRow[]): OverviewKpis {
  const k: OverviewKpis = {
    invoiceCount: rows.length,
    invoiceValueEur: 0,
    exceptionCount: 0,
    matchedCount: 0,
    overpaymentExposureEur: 0,
    overpaymentOpenEur: 0,
    missingPoValueEur: 0,
    missingPoOpenEur: 0,
    awaitingApprovalCount: 0,
    approvedCount: 0,
    openCount: 0,
  };
  for (const r of rows) {
    k.invoiceValueEur += r.invoice.current.amount;
    if (!r.match.flagged) {
      k.matchedCount += 1;
      continue;
    }
    k.exceptionCount += 1;
    k.overpaymentExposureEur += r.match.overpaymentEur;
    k.missingPoValueEur += r.match.missingPoEur;
    const closed = r.resolution?.status === 'approved';
    if (closed) k.approvedCount += 1;
    else {
      k.openCount += 1;
      k.overpaymentOpenEur += r.match.overpaymentEur;
      k.missingPoOpenEur += r.match.missingPoEur;
    }
    if (r.resolution?.status === 'submitted') k.awaitingApprovalCount += 1;
  }
  return k;
}

export function supplierBreakdown(rows: InvoiceRow[]): SupplierBreakdown[] {
  const map = new Map<string, SupplierBreakdown>();
  for (const r of rows) {
    const name = r.invoice.current.supplier;
    const b = map.get(name) ?? { supplier: name, matchedCount: 0, exceptionCount: 0, matchedValueEur: 0, exceptionValueEur: 0 };
    if (r.match.flagged) {
      b.exceptionCount += 1;
      b.exceptionValueEur += r.invoice.current.amount;
    } else {
      b.matchedCount += 1;
      b.matchedValueEur += r.invoice.current.amount;
    }
    map.set(name, b);
  }
  return [...map.values()].sort(
    (a, b) => b.exceptionCount - a.exceptionCount || b.matchedCount + b.exceptionCount - (a.matchedCount + a.exceptionCount) || a.supplier.localeCompare(b.supplier),
  );
}

export function emailsFor(data: WorkspaceData, invoiceKey: string): Email[] {
  const inv = data.invoices.find((i) => i.key === invoiceKey);
  if (!inv) return [];
  return data.emails
    .filter((e) => inv.emailIds.includes(e.id))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function evidenceFor(data: WorkspaceData, invoiceKey: string): Evidence[] {
  return data.evidence.filter((e) => e.invoiceKey === invoiceKey).sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

/** Open purchase orders from the same supplier that no invoice references yet (link candidates). */
export function candidatePurchaseOrders(data: WorkspaceData, invoice: Invoice): PurchaseOrder[] {
  const referenced = new Set<string>();
  for (const inv of data.invoices) {
    if (inv.key === invoice.key) continue;
    if (inv.current.poNumber) referenced.add(inv.current.poNumber);
    if (inv.linkedPo) referenced.add(inv.linkedPo);
  }
  return data.purchaseOrders.filter((p) => p.supplier === invoice.current.supplier && !referenced.has(p.poNumber));
}

function emptyMatch(invoiceKey: string): MatchResult {
  return {
    invoiceKey,
    effectivePo: null,
    poAmount: null,
    varianceEur: null,
    variancePct: null,
    flagged: false,
    reason: null,
    latestFinding: null,
    duplicateOfKey: null,
    overpaymentEur: 0,
    missingPoEur: 0,
    exposureEur: 0,
  };
}
