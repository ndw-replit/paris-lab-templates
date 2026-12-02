APP_NAME: AP Inbox
PROBLEM: Supplier invoices pile up in a shared mailbox, exposing October payments to €6,918 of overpayment and €9,600 without a PO reference.
---
Pages:
1. Overview: October selector; KPI cards for 30 invoices, 4 exceptions, overpayment exposure and missing-PO value; stacked bars of matched versus exception invoices by supplier; click a segment to filter the inbox, or Run matching to refresh results.
2. Invoice inbox: sortable table with invoice number, received date, supplier, PO, invoice amount, PO amount, variance %, exception reason, owner and review status; filters for supplier, reason and status. Use invoice number plus received date as the record key, preserving both INV-FIL-8801 entries. A drawer has Invoice, PO comparison, Mail and Resolution tabs; edit extracted fields, link a PO, add evidence and draft or submit a resolution. Keep the received values visible beside edits.
3. Exception reviews: queue with invoice, reason, exposure, proposed action, author and status; open evidence, approve or reject a resolution. Actions are Hold, Request correction, Confirm PO and Release for payment; a duplicate stays held unless its resolution explicitly justifies release. Approval records a decision, not a bank payment.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Thomas Petit, CFO: approves or rejects exception resolutions; views all invoices.
- Julie Moreau, AP Accountant: edits extracted fields, matches POs and drafts, edits and submits resolutions.
- Hugo Lambert, Procurement Lead: links POs and drafts, edits and submits supplier corrections.
- Paul Girard, Internal Audit: read-only throughout; exports the audit trail.

What gets approved: an invoice exception resolution, moving Draft → Submitted → Approved/Rejected.

AI feature: "Draft resolution" proposes an editable explanation and next action from the invoice, PO, matching policy and linked emails; a person submits it for approval.

Integrations (simulated): Xero (invoices and POs), Gmail (AP mailbox), Microsoft 365 (invoice documents), Replit AI (resolution drafting).

Before you finish, check the preview: 4 of 30 invoices are flagged; INV-BAT-8803 is €1,740 over PO (+12%); INV-SEC-8814 is €378 over PO (+12%); only the second INV-FIL-8801 is the €4,800 duplicate; INV-FIL-8809 has no PO and is €9,600, separate from €6,918 overpayment exposure; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Xero - accounting / AP invoice matching policy.md ===
Pay automatically only when an invoice matches its purchase order within 2%. An approver must check any invoice that is more than 2% above its PO, has no PO number, or repeats an invoice number already received.

=== Xero - accounting / Supplier invoices October 2026.csv ===
invoice_number,supplier,po_number,amount_eur,invoice_date,status
INV-CAL-8800,Calvento Climate,PO-26-4100,1200,2026-10-01,received
INV-FIL-8801,Filtrane SA,PO-26-4101,4800,2026-10-02,received
INV-VOL-8802,Voltaris Rhone,PO-26-4102,8900,2026-10-03,received
INV-BAT-8803,Batorel Services,PO-26-4103,16240,2026-10-04,received
INV-GAZ-8804,Gazelio Alpes,PO-26-4104,3150,2026-10-05,received
INV-OUT-8805,Outilnova,PO-26-4105,7200,2026-10-06,received
INV-SEC-8806,Securvane,PO-26-4106,11800,2026-10-07,received
INV-PRO-8807,Proprelia,PO-26-4107,2400,2026-10-08,received
INV-CAL-8808,Calvento Climate,PO-26-4108,5600,2026-10-09,received
INV-FIL-8809,Filtrane SA,,9600,2026-10-10,received
INV-VOL-8810,Voltaris Rhone,PO-26-4110,1200,2026-10-11,received
INV-BAT-8811,Batorel Services,PO-26-4111,4800,2026-10-12,received
INV-GAZ-8812,Gazelio Alpes,PO-26-4112,8900,2026-10-13,received
INV-OUT-8813,Outilnova,PO-26-4113,14500,2026-10-14,received
INV-SEC-8814,Securvane,PO-26-4114,3528,2026-10-15,received
INV-PRO-8815,Proprelia,PO-26-4115,7200,2026-10-16,received
INV-CAL-8816,Calvento Climate,PO-26-4116,11800,2026-10-17,received
INV-FIL-8817,Filtrane SA,PO-26-4117,2400,2026-10-18,received
INV-VOL-8818,Voltaris Rhone,PO-26-4118,5600,2026-10-19,received
INV-BAT-8819,Batorel Services,PO-26-4119,9600,2026-10-20,received
INV-GAZ-8820,Gazelio Alpes,PO-26-4120,1200,2026-10-21,received
INV-FIL-8801,Filtrane SA,PO-26-4101,4800,2026-10-24,received
INV-SEC-8822,Securvane,PO-26-4122,8900,2026-10-23,received
INV-PRO-8823,Proprelia,PO-26-4123,14500,2026-10-24,received
INV-CAL-8824,Calvento Climate,PO-26-4124,3150,2026-10-25,received
INV-FIL-8825,Filtrane SA,PO-26-4125,7200,2026-10-26,received
INV-VOL-8826,Voltaris Rhone,PO-26-4126,11800,2026-10-27,received
INV-BAT-8827,Batorel Services,PO-26-4127,2400,2026-10-28,received
INV-GAZ-8828,Gazelio Alpes,PO-26-4128,5600,2026-10-01,received
INV-OUT-8829,Outilnova,PO-26-4129,9600,2026-10-02,received

=== Xero - accounting / Open purchase orders.csv ===
po_number,supplier,po_amount_eur,po_date,cost_centre
PO-26-4100,Calvento Climate,1200,2026-09-01,Field Operations
PO-26-4101,Filtrane SA,4800,2026-09-02,Procurement
PO-26-4102,Voltaris Rhone,8900,2026-09-03,Fleet & Vehicles
PO-26-4103,Batorel Services,14500,2026-09-04,IT & Digital
PO-26-4104,Gazelio Alpes,3150,2026-09-05,Field Operations
PO-26-4105,Outilnova,7200,2026-09-06,Procurement
PO-26-4106,Securvane,11800,2026-09-07,Fleet & Vehicles
PO-26-4107,Proprelia,2400,2026-09-08,IT & Digital
PO-26-4109,Filtrane SA,9600,2026-09-10,Procurement
PO-26-4114,Securvane,3150,2026-09-15,Fleet & Vehicles

=== Gmail - shared mailboxes / 2026-10-24 Duplicate invoice.txt ===
From: Accounts payable <ap@kestrel.example>
To: Thomas Petit <thomas.petit@kestrel.example>
Date: 2026-10-24 11:02
Subject: Duplicate invoice
Thomas, Filtrane SA seems to have sent invoice INV-FIL-8801 twice. Can you confirm we only pay once? AP team

=== Gmail - shared mailboxes / 2026-10-22 Filter supplier price increase.txt ===
From: Hugo Lambert <hugo.lambert@kestrel.example>
To: Thomas Petit <thomas.petit@kestrel.example>
Date: 2026-10-22 14:20
Subject: Filter supplier price increase
FYI our filter supplier raised prices 4% from October. Procurement should stay under the 5% threshold. Hugo

=== Remaining PO matches ===
All other named invoice POs match their invoice amounts exactly; populate those PO records from the invoice number, supplier and amount. The blank PO on INV-FIL-8809 must stay blank until reviewed. The email's 5% budget threshold does not replace the AP policy's 2% threshold.
