APP_NAME: HR Request Desk
PROBLEM: HR requests and time-off approvals live in email, wasting HR time on repeat answers and delaying decisions with unclear ownership.
---
Pages:
1. Overview: received-date and request-type filters; KPI cards for 20 requests, 8 answerable from the handbook, 9 manager routes, 2 HR-director routes and 1 budget check; horizontal bar chart of requests by route. Click a card to open its queue; select requests to prepare response packets.
2. Request desk: table with ID, employee, type, amount, route, assigned handler, handbook section, target response time and packet status; filter by route, type, handler and status. Row drawer tabs: Request (source fields and editable handling notes), Policy (relevant section and Draft reply), and Response packet (edit reply or routing note, choose destination, submit). No leave dates, employee roles or cumulative training spend are supplied: show Not provided and request clarification rather than invent eligibility.
3. Routing board: lanes for Handbook answer, Manager decision, HR director decision and Budget check; cards show employee, amount, owner and packet status. Edit routing with a reason; HR-15 stays Budget check until remaining annual allowance is confirmed. Review queue supports approve or reject of response packets; approved manager routes remain Awaiting manager decision, not approved leave.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Lea Garnier, HR Director: approves or rejects response packets and confirms director routing; does not grant leave through this desk.
- Amelie Laurent, HR Adviser: drafts, edits and submits packets for all requests; updates routes and records allowance-check evidence.
- Lucie Perrin, HR Coordinator: drafts, edits and submits handbook-response packets for certificates and payslip questions only.
- Paul Girard, Internal Audit: read-only across requests, policies and board; exports the audit trail.

What gets approved: a response packet containing a handbook answer or a routing request, not the employee's underlying leave, remote-work or training decision.

AI feature: "Draft reply" produces a concise response or routing note from the selected request and handbook, citing the named policy section and identifying missing information. HR edits and submits the packet before approval.

Integrations (simulated): Workday (HR requests), Gmail (request inbox), Microsoft 365 (handbook and manager directory), Replit AI (cited reply drafting).

Before you finish, check the preview: all 20 requests reconcile as 8 handbook answers + 9 manager routes + 2 director routes + 1 budget check; HR-16 is EUR 1,500 and HR-17 EUR 2,400, both above EUR 1,200; HR-15 is EUR 600 and needs an annual allowance check, not automatic director routing; certificate response target is 3 working days and payslip questions 2; approved manager packets still await the manager's decision; every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HR - people / Employee handbook (extract).md ===
Annual leave: 25 days plus RTT; request 2 weeks ahead; the manager approves.
Work certificate (attestation employeur): HR issues it within 3 working days; no approval needed.
Payslips: in the HR portal; HR answers payslip questions within 2 working days; no approval needed.
Remote work: not available for field roles; office roles up to 2 days a week with manager approval.
Training budget: EUR 1,200 per person per year; above that needs HR director approval.

=== HR - people / HR requests inbox.csv ===
request_id,employee,type,amount_eur
HR-01,Camille Vasseur,annual leave,
HR-02,Louis Fleury,annual leave,
HR-03,Chloe Picard,annual leave,
HR-04,Hugo Benoit,annual leave,
HR-05,Emma Roussel,annual leave,
HR-06,Jules Gauthier,annual leave,
HR-07,Lina Barbier,work certificate,
HR-08,Adam Royer,work certificate,
HR-09,Manon Marchand,work certificate,
HR-10,Leo Lemaire,work certificate,
HR-11,Sarah Arnaud,work certificate,
HR-12,Nathan Rolland,remote work,
HR-13,Ines Leroux,remote work,
HR-14,Theo Morin,remote work,
HR-15,Jade Brun,training request,600
HR-16,Lucas Hubert,training request,1500
HR-17,Lea Dumont,training request,2400
HR-18,Gabriel Delorme,payslip question,
HR-19,Alice Renard,payslip question,
HR-20,Raphael Leclerc,payslip question,

=== Handling metadata ===
All response packets begin Draft and unassigned. Receipt dates and manager names are Not provided; show policy response targets without calculated deadlines. Route by source type and amount; approval of a packet authorises its wording and destination only. No messages are sent.
