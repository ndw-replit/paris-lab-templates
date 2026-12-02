APP_NAME: Compliance Checker
PROBLEM: Late manual supplier checks leave expired insurance and missing documents undiscovered, creating safety, privacy and purchasing exposure.
---
Pages:
1. Overview: review-date selector default 27 Nov 2026; KPI cards for 25 suppliers, 5 with gaps, 20 compliant and 75 rule checks; bar chart of gaps by rule (insurance, safety certificate, DPA); click a bar to filter suppliers; "Review five gaps" opens remediation.
2. Suppliers: table of supplier ID, name, insurance expiry, safety certificate, DPA signed, gap count and owner; filters for rule, compliant/gap and expiry horizon. "Run checks" recalculates all three rules at the selected date. Drawer tabs: Rules (pass/fail and evidence), Documents (add renewed certificate with document type and effective/expiry dates), Remediation (edit request and submit). Preserve original records alongside proposed replacements.
3. Remediation board: columns Open, Evidence received and Resolved, with independent approval badges; cards show supplier, missing document, owner, due date and days late. Assign an owner, edit due date, draft a document request, attach evidence and submit a remediation packet; only approved, valid evidence can close a gap. An approved request without evidence leaves the gap open.
4. Review queue: table of supplier, gap, request text, evidence, due date, author and approval status; compare original and proposed documents; approve or reject with reason. Approval records an internal decision, never sends a message or blocks orders automatically.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Hugo Lambert, Procurement Director: approves or rejects remediation packets and replacement evidence; views all suppliers.
- Amelie Roux, Supplier Compliance Analyst: runs checks; drafts, edits and submits requests and evidence across all suppliers.
- Elise Bernard, Privacy & Legal Counsel: drafts, edits and submits DPA requests and evidence only; views other checks.
- Paul Girard, Internal Auditor: read-only everywhere; exports the audit trail.

What gets approved: a supplier remediation packet containing a document request and, when available, replacement evidence.

AI feature: "Draft document request" writes a concise request naming the selected supplier's missing or expired document and remediation deadline. An analyst edits and submits it for internal approval before any external action.

Integrations (simulated): SAP (supplier master), DocuSign (signed agreements), Microsoft 365 (certificate archive), Gmail (document-request drafts), Replit AI (request drafting).

Before you finish, check the preview: all 25 suppliers receive all 3 checks; SUP-04 expired 1 Oct and SUP-12 expired 15 Nov; SUP-08 and SUP-23 lack safety certificates; SUP-20 lacks a signed DPA; exactly 5 suppliers have gaps and 20 are compliant, and evidence closes a gap only after approval; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Operations / Supplier compliance records.csv ===
supplier_id,supplier,insurance_expiry,safety_certificate,gdpr_dpa_signed
SUP-01,Batorel Marchand,2027-03-01,yes,yes
SUP-02,Voltaris Berthier,2027-05-01,yes,yes
SUP-03,Calvento Roussel,2027-08-01,yes,yes
SUP-04,Securvane Delorme,2026-10-01,yes,yes
SUP-05,Logivane Vasseur,2027-03-01,yes,yes
SUP-06,Batorel Morin,2027-05-01,yes,yes
SUP-07,Voltaris Carpentier,2027-08-01,yes,yes
SUP-08,Calvento Lemaire,2027-11-01,no,yes
SUP-09,Securvane Perrin,2027-03-01,yes,yes
SUP-10,Logivane Gauthier,2027-05-01,yes,yes
SUP-11,Batorel Renard,2027-08-01,yes,yes
SUP-12,Voltaris Fleury,2026-11-15,yes,yes
SUP-13,Calvento Brun,2027-03-01,yes,yes
SUP-14,Securvane Colin,2027-05-01,yes,yes
SUP-15,Logivane Arnaud,2027-08-01,yes,yes
SUP-16,Batorel Lacroix,2027-11-01,yes,yes
SUP-17,Voltaris Barbier,2027-03-01,yes,yes
SUP-18,Calvento Leclerc,2027-05-01,yes,yes
SUP-19,Securvane Picard,2027-08-01,yes,yes
SUP-20,Logivane Hubert,2027-11-01,yes,no
SUP-21,Batorel Jacquet,2027-03-01,yes,yes
SUP-22,Voltaris Rolland,2027-05-01,yes,yes
SUP-23,Calvento Chauvin,2027-08-01,no,yes
SUP-24,Securvane Royer,2027-11-01,yes,yes
SUP-25,Logivane Masson,2027-03-01,yes,yes

=== Remediation setup ===
All five gaps start Open, with Draft request packets due 4 December 2026. Amelie Roux owns SUP-04, SUP-08, SUP-12 and SUP-23; Elise Bernard owns SUP-20. No replacement evidence is supplied initially. Insurance must remain valid on the review date; safety certificate and signed DPA are mandatory for every supplier.
