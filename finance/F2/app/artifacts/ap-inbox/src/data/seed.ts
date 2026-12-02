/**
 * Seed data — the single source for every record the app starts with.
 * Changes made in the app live in localStorage; "Reset workspace" restores this.
 *
 * Source files (kept exactly):
 *  - Xero / Supplier invoices October 2026.csv  -> invoiceRows
 *  - Xero / Open purchase orders.csv            -> givenPurchaseOrders
 *  - Xero / AP invoice matching policy.md       -> matchingPolicy
 *  - Gmail / shared mailbox emails              -> givenEmails
 * Purchase orders not in the open-PO export are populated from the invoice
 * number, supplier and amount (they match exactly). INV-FIL-8809 has no PO.
 */
import { brand, staffEmail } from '@/config/brand';
import { computeMatching } from '@/domain/matching';
import type {
  AuditEntry,
  Email,
  Evidence,
  Integration,
  Invoice,
  NotificationItem,
  Period,
  Person,
  PersonId,
  PurchaseOrder,
  Resolution,
  Supplier,
  WorkspaceData,
} from '@/domain/types';

/** Bump when the seed changes so stale localStorage state is discarded. */
export const SEED_VERSION = 1;

/** "Today" inside the app. The time of day follows the real clock. */
export const TODAY = '2026-11-27';

export const DEFAULT_PERSON: PersonId = 'thomas';
export const DEFAULT_PERIOD = '2026-10';

export const periods: Period[] = [
  { id: '2026-09', labelKey: 'period.2026-09' },
  { id: '2026-10', labelKey: 'period.2026-10' },
  { id: '2026-11', labelKey: 'period.2026-11' },
];

export const people: Person[] = [
  { id: 'thomas', name: 'Thomas Petit', role: 'cfo', email: staffEmail('thomas.petit'), initials: 'TP' },
  { id: 'julie', name: 'Julie Moreau', role: 'ap_accountant', email: staffEmail('julie.moreau'), initials: 'JM' },
  { id: 'hugo', name: 'Hugo Lambert', role: 'procurement_lead', email: staffEmail('hugo.lambert'), initials: 'HL' },
  { id: 'paul', name: 'Paul Girard', role: 'internal_audit', email: staffEmail('paul.girard'), initials: 'PG' },
];

export const matchingPolicy = {
  source: 'Xero - accounting / AP invoice matching policy.md',
  tolerancePct: 2,
  text:
    'Pay automatically only when an invoice matches its purchase order within 2%. ' +
    'An approver must check any invoice that is more than 2% above its PO, has no PO number, ' +
    'or repeats an invoice number already received.',
  /** Same policy in French, shown when the interface is in French. */
  textFr:
    "Payer automatiquement uniquement lorsqu'une facture correspond à son bon de commande à 2 % près. " +
    'Un approbateur doit vérifier toute facture dépassant son BC de plus de 2 %, sans numéro de BC, ' +
    'ou reprenant un numéro de facture déjà reçu.',
};

export const suppliers: Supplier[] = [
  { name: 'Calvento Climate', email: 'facturation@calvento.example', category: 'HVAC preventive maintenance' },
  { name: 'Filtrane SA', email: 'factures@filtrane.example', category: 'Air handling unit filter replacement' },
  { name: 'Voltaris Rhone', email: 'compta@voltaris.example', category: 'Electrical works and emergency lighting checks' },
  { name: 'Batorel Services', email: 'billing@batorel.example', category: 'Data room cabling and fit-out works' },
  { name: 'Gazelio Alpes', email: 'factures@gazelio.example', category: 'Boiler servicing and gas safety inspection' },
  { name: 'Outilnova', email: 'invoices@outilnova.example', category: 'Field technician tools and consumables' },
  { name: 'Securvane', email: 'facturation@securvane.example', category: 'Fleet telematics and anti-theft units' },
  { name: 'Proprelia', email: 'compta@proprelia.example', category: 'Office and workshop cleaning services' },
];

/** invoice_number, supplier, po_number, amount_eur, invoice_date (= received date) — exactly as in the CSV. */
const invoiceRows: [string, string, string | null, number, string][] = [
  ['INV-CAL-8800', 'Calvento Climate', 'PO-26-4100', 1200, '2026-10-01'],
  ['INV-FIL-8801', 'Filtrane SA', 'PO-26-4101', 4800, '2026-10-02'],
  ['INV-VOL-8802', 'Voltaris Rhone', 'PO-26-4102', 8900, '2026-10-03'],
  ['INV-BAT-8803', 'Batorel Services', 'PO-26-4103', 16240, '2026-10-04'],
  ['INV-GAZ-8804', 'Gazelio Alpes', 'PO-26-4104', 3150, '2026-10-05'],
  ['INV-OUT-8805', 'Outilnova', 'PO-26-4105', 7200, '2026-10-06'],
  ['INV-SEC-8806', 'Securvane', 'PO-26-4106', 11800, '2026-10-07'],
  ['INV-PRO-8807', 'Proprelia', 'PO-26-4107', 2400, '2026-10-08'],
  ['INV-CAL-8808', 'Calvento Climate', 'PO-26-4108', 5600, '2026-10-09'],
  ['INV-FIL-8809', 'Filtrane SA', null, 9600, '2026-10-10'],
  ['INV-VOL-8810', 'Voltaris Rhone', 'PO-26-4110', 1200, '2026-10-11'],
  ['INV-BAT-8811', 'Batorel Services', 'PO-26-4111', 4800, '2026-10-12'],
  ['INV-GAZ-8812', 'Gazelio Alpes', 'PO-26-4112', 8900, '2026-10-13'],
  ['INV-OUT-8813', 'Outilnova', 'PO-26-4113', 14500, '2026-10-14'],
  ['INV-SEC-8814', 'Securvane', 'PO-26-4114', 3528, '2026-10-15'],
  ['INV-PRO-8815', 'Proprelia', 'PO-26-4115', 7200, '2026-10-16'],
  ['INV-CAL-8816', 'Calvento Climate', 'PO-26-4116', 11800, '2026-10-17'],
  ['INV-FIL-8817', 'Filtrane SA', 'PO-26-4117', 2400, '2026-10-18'],
  ['INV-VOL-8818', 'Voltaris Rhone', 'PO-26-4118', 5600, '2026-10-19'],
  ['INV-BAT-8819', 'Batorel Services', 'PO-26-4119', 9600, '2026-10-20'],
  ['INV-GAZ-8820', 'Gazelio Alpes', 'PO-26-4120', 1200, '2026-10-21'],
  ['INV-FIL-8801', 'Filtrane SA', 'PO-26-4101', 4800, '2026-10-24'],
  ['INV-SEC-8822', 'Securvane', 'PO-26-4122', 8900, '2026-10-23'],
  ['INV-PRO-8823', 'Proprelia', 'PO-26-4123', 14500, '2026-10-24'],
  ['INV-CAL-8824', 'Calvento Climate', 'PO-26-4124', 3150, '2026-10-25'],
  ['INV-FIL-8825', 'Filtrane SA', 'PO-26-4125', 7200, '2026-10-26'],
  ['INV-VOL-8826', 'Voltaris Rhone', 'PO-26-4126', 11800, '2026-10-27'],
  ['INV-BAT-8827', 'Batorel Services', 'PO-26-4127', 2400, '2026-10-28'],
  ['INV-GAZ-8828', 'Gazelio Alpes', 'PO-26-4128', 5600, '2026-10-01'],
  ['INV-OUT-8829', 'Outilnova', 'PO-26-4129', 9600, '2026-10-02'],
];

/** Open purchase orders export, exactly as given. */
const givenPurchaseOrders: PurchaseOrder[] = [
  { poNumber: 'PO-26-4100', supplier: 'Calvento Climate', amount: 1200, poDate: '2026-09-01', costCentre: 'Field Operations' },
  { poNumber: 'PO-26-4101', supplier: 'Filtrane SA', amount: 4800, poDate: '2026-09-02', costCentre: 'Procurement' },
  { poNumber: 'PO-26-4102', supplier: 'Voltaris Rhone', amount: 8900, poDate: '2026-09-03', costCentre: 'Fleet & Vehicles' },
  { poNumber: 'PO-26-4103', supplier: 'Batorel Services', amount: 14500, poDate: '2026-09-04', costCentre: 'IT & Digital' },
  { poNumber: 'PO-26-4104', supplier: 'Gazelio Alpes', amount: 3150, poDate: '2026-09-05', costCentre: 'Field Operations' },
  { poNumber: 'PO-26-4105', supplier: 'Outilnova', amount: 7200, poDate: '2026-09-06', costCentre: 'Procurement' },
  { poNumber: 'PO-26-4106', supplier: 'Securvane', amount: 11800, poDate: '2026-09-07', costCentre: 'Fleet & Vehicles' },
  { poNumber: 'PO-26-4107', supplier: 'Proprelia', amount: 2400, poDate: '2026-09-08', costCentre: 'IT & Digital' },
  { poNumber: 'PO-26-4109', supplier: 'Filtrane SA', amount: 9600, poDate: '2026-09-10', costCentre: 'Procurement' },
  { poNumber: 'PO-26-4114', supplier: 'Securvane', amount: 3150, poDate: '2026-09-15', costCentre: 'Fleet & Vehicles' },
];

const COST_CENTRES = ['Field Operations', 'Procurement', 'Fleet & Vehicles', 'IT & Digital'];

const key = (invoiceNumber: string, receivedDate: string) => `${invoiceNumber}|${receivedDate}`;
export const invoiceKey = key;

function buildPurchaseOrders(): PurchaseOrder[] {
  const byNumber = new Map(givenPurchaseOrders.map((p) => [p.poNumber, p]));
  for (const [, supplier, po, amount] of invoiceRows) {
    if (!po || byNumber.has(po)) continue;
    const nn = Number(po.slice(-2));
    byNumber.set(po, {
      poNumber: po,
      supplier,
      amount,
      poDate: `2026-09-${String(nn + 1).padStart(2, '0')}`,
      costCentre: COST_CENTRES[nn % 4],
    });
  }
  return [...byNumber.values()].sort((a, b) => a.poNumber.localeCompare(b.poNumber));
}

const OWNER_OVERRIDES: Record<string, PersonId> = {
  [key('INV-BAT-8803', '2026-10-04')]: 'hugo',
  [key('INV-SEC-8814', '2026-10-15')]: 'hugo',
};

function buildInvoicesAndEmails(): { invoices: Invoice[]; emails: Email[] } {
  const invoices: Invoice[] = [];
  const emails: Email[] = [];
  const seenNumbers = new Set<string>();

  invoiceRows.forEach(([num, supplierName, po, amount, date], i) => {
    const supplier = suppliers.find((s) => s.name === supplierName)!;
    const site = brand.sites[i % brand.sites.length];
    const description = `${supplier.category} — ${site}`;
    const k = key(num, date);
    const resent = seenNumbers.has(num);
    seenNumbers.add(num);
    const emailId = `EM-${num}-${date}`;
    const amountText = `€${amount.toLocaleString('en-GB', { minimumFractionDigits: 2 })}`;
    emails.push({
      id: emailId,
      fromName: `${supplierName} accounts`,
      from: supplier.email,
      toName: 'Accounts payable',
      to: staffEmail('ap'),
      date: `${date}T08:${String(10 + i).padStart(2, '0')}:00`,
      subject: `Invoice ${num}`,
      body:
        `Hello,\n\nPlease find attached invoice ${num} for ${supplier.category.toLowerCase()} (${site}).\n` +
        `Amount: ${amountText}\n` +
        `Purchase order: ${po ?? 'not provided'}\n\n` +
        `Kind regards,\n${supplierName}`,
      attachments: [resent ? `${num} (1).pdf` : `${num}.pdf`],
      invoiceKeys: [k],
      mailbox: 'ap',
    });
    const received = { supplier: supplierName, poNumber: po, amount, invoiceDate: date, description };
    invoices.push({
      key: k,
      invoiceNumber: num,
      receivedDate: date,
      site,
      ownerId: OWNER_OVERRIDES[k] ?? 'julie',
      documentName: resent ? `${num} (1).pdf` : `${num}.pdf`,
      sourceStatus: 'received',
      received,
      current: { ...received },
      linkedPo: null,
      emailIds: [emailId],
      lastEditedBy: null,
      lastEditedAt: null,
    });
  });

  // Shared-mailbox emails, exactly as given.
  const filtraneKeys = invoices.filter((inv) => inv.received.supplier === 'Filtrane SA').map((inv) => inv.key);
  const duplicateKeys = invoices.filter((inv) => inv.invoiceNumber === 'INV-FIL-8801').map((inv) => inv.key);
  emails.push(
    {
      id: 'EM-2026-10-24-DUPLICATE',
      fromName: 'Accounts payable',
      from: staffEmail('ap'),
      toName: 'Thomas Petit',
      to: staffEmail('thomas.petit'),
      date: '2026-10-24T11:02:00',
      subject: 'Duplicate invoice',
      body: 'Thomas, Filtrane SA seems to have sent invoice INV-FIL-8801 twice. Can you confirm we only pay once? AP team',
      attachments: [],
      invoiceKeys: duplicateKeys,
      mailbox: 'internal',
    },
    {
      id: 'EM-2026-10-22-PRICE',
      fromName: 'Hugo Lambert',
      from: staffEmail('hugo.lambert'),
      toName: 'Thomas Petit',
      to: staffEmail('thomas.petit'),
      date: '2026-10-22T14:20:00',
      subject: 'Filter supplier price increase',
      body: 'FYI our filter supplier raised prices 4% from October. Procurement should stay under the 5% threshold. Hugo',
      attachments: [],
      invoiceKeys: filtraneKeys,
      mailbox: 'internal',
    },
  );
  for (const inv of invoices) {
    if (duplicateKeys.includes(inv.key)) inv.emailIds.push('EM-2026-10-24-DUPLICATE');
    if (filtraneKeys.includes(inv.key)) inv.emailIds.push('EM-2026-10-22-PRICE');
  }
  return { invoices, emails };
}

const K_BAT = key('INV-BAT-8803', '2026-10-04');
const K_SEC = key('INV-SEC-8814', '2026-10-15');
const K_DUP = key('INV-FIL-8801', '2026-10-24');

function seedResolutions(): Resolution[] {
  return [
    {
      id: 'RES-1001',
      invoiceKey: K_BAT,
      action: 'request_correction',
      explanation:
        'Batorel Services invoiced €16,240 against PO-26-4103 for €14,500: €1,740 (+12.0%) above the PO and outside the 2% auto-pay tolerance. ' +
        'No change order or email supports the additional amount. Request a credit note or corrected invoice for €1,740 and keep the invoice on hold until it arrives.',
      releaseJustification: '',
      status: 'submitted',
      aiAssisted: true,
      createdBy: 'hugo',
      createdAt: '2026-11-25T16:10:00',
      lastEditedBy: 'hugo',
      lastEditedAt: '2026-11-25T16:10:00',
      submittedBy: 'hugo',
      submittedAt: '2026-11-26T09:20:00',
      decidedBy: null,
      decidedAt: null,
      decisionComment: '',
      rejectionReason: '',
    },
    {
      id: 'RES-1002',
      invoiceKey: K_DUP,
      action: 'hold',
      explanation:
        'Second receipt of INV-FIL-8801 (received 24 Oct 2026), identical to the copy received on 2 Oct 2026: same supplier, PO-26-4101 and €4,800. ' +
        'Only one payment is due. Keep this copy on hold and confirm with Filtrane SA that no second amount is owed.',
      releaseJustification: '',
      status: 'submitted',
      aiAssisted: false,
      createdBy: 'julie',
      createdAt: '2026-11-26T10:05:00',
      lastEditedBy: 'julie',
      lastEditedAt: '2026-11-26T10:05:00',
      submittedBy: 'julie',
      submittedAt: '2026-11-26T10:40:00',
      decidedBy: null,
      decidedAt: null,
      decisionComment: '',
      rejectionReason: '',
    },
    {
      id: 'RES-1003',
      invoiceKey: K_SEC,
      action: 'request_correction',
      explanation:
        'Securvane invoiced €3,528 against PO-26-4114 for €3,150: €378 (+12.0%) above the PO. ' +
        'Ask Securvane whether the difference relates to additional units; otherwise request a credit note for €378.',
      releaseJustification: '',
      status: 'draft',
      aiAssisted: false,
      createdBy: 'hugo',
      createdAt: '2026-11-26T15:30:00',
      lastEditedBy: 'hugo',
      lastEditedAt: '2026-11-26T15:30:00',
      submittedBy: null,
      submittedAt: null,
      decidedBy: null,
      decidedAt: null,
      decisionComment: '',
      rejectionReason: '',
    },
  ];
}

function seedEvidence(): Evidence[] {
  return [
    {
      id: 'EVD-1001',
      invoiceKey: K_BAT,
      kind: 'note',
      title: 'PO-26-4103 checked in Xero',
      note: 'No change order raised against PO-26-4103 for additional works.',
      addedBy: 'hugo',
      addedAt: '2026-11-25T15:40:00',
    },
    {
      id: 'EVD-1002',
      invoiceKey: K_DUP,
      kind: 'email',
      title: 'Email: Duplicate invoice (24 Oct 2026)',
      note: 'AP mailbox flagged the resend. First copy received on 2 Oct 2026 with the same amount and PO.',
      addedBy: 'julie',
      addedAt: '2026-11-26T10:21:00',
    },
  ];
}

function person(id: PersonId) {
  return people.find((p) => p.id === id)!;
}

function seedAudit(): AuditEntry[] {
  const rows: Omit<AuditEntry, 'id' | 'seq' | 'role'>[] = [
    {
      ts: '2026-11-23T08:12:00',
      personId: 'julie',
      action: 'integration_refresh',
      record: { type: 'integration', id: 'xero', label: 'Xero' },
      field: 'field.lastSync',
      before: { kind: 'datetime', value: '2026-11-20T18:00:00' },
      after: { kind: 'datetime', value: '2026-11-23T08:12:00' },
    },
    {
      ts: '2026-11-23T08:15:00',
      personId: 'julie',
      action: 'run_matching',
      record: { type: 'matching', id: '2026-10', label: '2026-10' },
      field: 'field.exceptions',
      before: null,
      after: { kind: 'number', value: 4 },
    },
    {
      ts: '2026-11-25T15:40:00',
      personId: 'hugo',
      action: 'create',
      record: { type: 'evidence', id: 'EVD-1001', invoiceKey: K_BAT },
      after: { kind: 'text', value: 'PO-26-4103 checked in Xero' },
    },
    {
      ts: '2026-11-25T15:48:00',
      personId: 'hugo',
      action: 'ai_draft',
      record: { type: 'invoice', id: K_BAT, invoiceKey: K_BAT },
      field: 'field.action',
      after: { kind: 'key', key: 'action.request_correction' },
    },
    {
      ts: '2026-11-25T16:10:00',
      personId: 'hugo',
      action: 'create',
      record: { type: 'resolution', id: 'RES-1001', invoiceKey: K_BAT },
      field: 'field.status',
      before: null,
      after: { kind: 'key', key: 'status.draft' },
    },
    {
      ts: '2026-11-26T09:20:00',
      personId: 'hugo',
      action: 'submit',
      record: { type: 'resolution', id: 'RES-1001', invoiceKey: K_BAT },
      field: 'field.status',
      before: { kind: 'key', key: 'status.draft' },
      after: { kind: 'key', key: 'status.submitted' },
    },
    {
      ts: '2026-11-26T10:05:00',
      personId: 'julie',
      action: 'create',
      record: { type: 'resolution', id: 'RES-1002', invoiceKey: K_DUP },
      field: 'field.status',
      before: null,
      after: { kind: 'key', key: 'status.draft' },
    },
    {
      ts: '2026-11-26T10:21:00',
      personId: 'julie',
      action: 'create',
      record: { type: 'evidence', id: 'EVD-1002', invoiceKey: K_DUP },
      after: { kind: 'text', value: 'Email: Duplicate invoice (24 Oct 2026)' },
    },
    {
      ts: '2026-11-26T10:40:00',
      personId: 'julie',
      action: 'submit',
      record: { type: 'resolution', id: 'RES-1002', invoiceKey: K_DUP },
      field: 'field.status',
      before: { kind: 'key', key: 'status.draft' },
      after: { kind: 'key', key: 'status.submitted' },
    },
    {
      ts: '2026-11-26T15:30:00',
      personId: 'hugo',
      action: 'create',
      record: { type: 'resolution', id: 'RES-1003', invoiceKey: K_SEC },
      field: 'field.status',
      before: null,
      after: { kind: 'key', key: 'status.draft' },
    },
    {
      ts: '2026-11-27T07:56:00',
      personId: 'julie',
      action: 'integration_refresh',
      record: { type: 'integration', id: 'xero', label: 'Xero' },
      field: 'field.lastSync',
      before: { kind: 'datetime', value: '2026-11-23T08:12:00' },
      after: { kind: 'datetime', value: '2026-11-27T07:56:00' },
    },
    {
      ts: '2026-11-27T07:58:00',
      personId: 'julie',
      action: 'integration_refresh',
      record: { type: 'integration', id: 'gmail', label: 'Gmail' },
      field: 'field.lastSync',
      before: { kind: 'datetime', value: '2026-11-26T18:00:00' },
      after: { kind: 'datetime', value: '2026-11-27T07:58:00' },
    },
    {
      ts: '2026-11-27T08:02:00',
      personId: 'julie',
      action: 'run_matching',
      record: { type: 'matching', id: '2026-10', label: '2026-10' },
      field: 'field.exceptions',
      before: { kind: 'number', value: 4 },
      after: { kind: 'number', value: 4 },
    },
  ];
  return rows.map((r, i) => ({
    ...r,
    id: `AUD-${String(i + 1).padStart(5, '0')}`,
    seq: i + 1,
    role: person(r.personId).role,
  }));
}

function seedNotifications(): NotificationItem[] {
  return [
    {
      id: 'NOT-1004',
      ts: '2026-11-27T08:02:00',
      key: 'notif.matching',
      params: { count: 4 },
      read: false,
      href: '/reviews',
    },
    {
      id: 'NOT-1003',
      ts: '2026-11-26T10:40:00',
      key: 'notif.submitted',
      params: { person: 'julie', invoiceKey: K_DUP },
      read: false,
      href: '/reviews',
    },
    {
      id: 'NOT-1002',
      ts: '2026-11-26T09:20:00',
      key: 'notif.submitted',
      params: { person: 'hugo', invoiceKey: K_BAT },
      read: false,
      href: '/reviews',
    },
    {
      id: 'NOT-1001',
      ts: '2026-11-26T07:45:00',
      key: 'notif.integrationWarning',
      params: { system: 'Microsoft 365', invoiceKey: K_DUP },
      read: true,
      href: '/admin',
    },
  ];
}

function seedIntegrations(invoiceCount: number, poCount: number, emailCount: number): Integration[] {
  return [
    {
      id: 'xero',
      name: 'Xero',
      scopeKey: 'integration.xero.scope',
      baseStatus: 'connected',
      status: 'connected',
      warningKey: null,
      lastSync: '2026-11-27T07:56:00',
      recordsSynced: invoiceCount + poCount,
      recordsUnitKey: 'integration.unit.xero',
    },
    {
      id: 'gmail',
      name: 'Gmail',
      scopeKey: 'integration.gmail.scope',
      baseStatus: 'connected',
      status: 'connected',
      warningKey: null,
      lastSync: '2026-11-27T07:58:00',
      recordsSynced: emailCount,
      recordsUnitKey: 'integration.unit.gmail',
    },
    {
      id: 'm365',
      name: 'Microsoft 365',
      scopeKey: 'integration.m365.scope',
      baseStatus: 'warning',
      status: 'warning',
      warningKey: 'integration.m365.warning',
      lastSync: '2026-11-27T07:45:00',
      recordsSynced: invoiceCount,
      recordsUnitKey: 'integration.unit.m365',
    },
    {
      id: 'replit_ai',
      name: 'Replit AI',
      scopeKey: 'integration.replit_ai.scope',
      baseStatus: 'connected',
      status: 'connected',
      warningKey: null,
      lastSync: '2026-11-25T15:48:00',
      recordsSynced: 1,
      recordsUnitKey: 'integration.unit.replit_ai',
    },
  ];
}

/** Builds a fresh copy of the seed workspace. */
export function buildSeedWorkspace(): WorkspaceData {
  const { invoices, emails } = buildInvoicesAndEmails();
  const purchaseOrders = buildPurchaseOrders();
  const matching = computeMatching({
    invoices,
    purchaseOrders,
    previous: null,
    periodId: DEFAULT_PERIOD,
    runAt: '2026-11-27T08:02:00',
    runBy: 'julie',
    tolerancePct: matchingPolicy.tolerancePct,
  });
  return {
    seedVersion: SEED_VERSION,
    invoices,
    purchaseOrders,
    suppliers,
    emails,
    evidence: seedEvidence(),
    resolutions: seedResolutions(),
    matching,
    audit: seedAudit(),
    notifications: seedNotifications(),
    integrations: seedIntegrations(invoices.length, purchaseOrders.length, emails.length),
  };
}
