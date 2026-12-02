APP_NAME: Request Router
PROBLEM: Requests scattered across inboxes delay routine bookings and bury safety or high-value work that needs a manager.
---
Pages:
1. Overview: site selector; KPI cards for 50 open requests, 6 needing manager approval, 44 standard-flow requests and 3 safety flags; stacked bar by site split into standard, value and safety routes; click a segment to open the filtered inbox; "Review safety requests" shortcut.
2. Request inbox: sortable table with request ID, type, amount €, safety flag, site, source status, route, owner and booking state; filters for site, type, safety and route. Row drawer tabs: Request (edit classification and owner), Rule evidence (amount and safety checks), Routing (draft, submit). Keep source status open separate from routing approval and Unbooked/Booked state; only standard requests or approved exceptions can be booked.
3. Routing queue: tabs for Manager approval and Standard booking; manager queue shows request, rule triggered, author, site, approval status and decision; approve or reject with reason. Coordinator selects standard rows and books them within one working day; show confirmation before booking. Rules are visible, not editable.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Claire Fontaine, Field Operations Site Manager: approves or rejects exception routing across the four sites; views all requests; cannot edit classification or book requests.
- Camille Laurent, Operations Coordinator: edits and submits routing for all sites; books standard requests and approved exceptions.
- Julien Roche, Site Coordinator: edits and submits Lyon requests; books eligible Lyon requests only.
- Paul Girard, Internal Auditor: read-only across all sites; exports the audit trail.

What gets approved: an exception-routing decision for each request over €5,000 or safety-related; standard bookings do not need manager approval.

AI feature: "Classify request" proposes type, amount, safety flag and a routing explanation from the selected request. The coordinator edits the proposal before saving and submitting any exception.

Integrations (simulated): Gmail (request inbox), Microsoft 365 (booking calendar), SAP (purchase amounts), Replit AI (request classification).

Before you finish, check the preview: all 50 requests RQ-700–RQ-749 appear; RQ-703 €6,200, RQ-717 €8,400 and RQ-729 €12,500 trigger the value rule; RQ-708, RQ-736 and RQ-744 trigger the safety rule; exactly 6 need manager approval and 44 can enter standard booking; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Operations / Request approval rules.md ===
# Operations request approval rules
A site manager must approve any request over EUR 5,000 and any safety-related request. Everything else follows the standard flow: the operations coordinator books it within one working day.

=== Operations / Operations requests inbox.csv ===
request_id,type,amount_eur,safety_related,site,status
RQ-700,Parts order,120,no,Lyon,open
RQ-701,Subcontractor booking,450,no,Grenoble,open
RQ-702,Access request,900,no,Annecy,open
RQ-703,Tool purchase,6200,no,Saint-Etienne,open
RQ-704,Overtime request,2600,no,Lyon,open
RQ-705,Site visit,3900,no,Grenoble,open
RQ-706,Parts order,120,no,Annecy,open
RQ-707,Subcontractor booking,450,no,Saint-Etienne,open
RQ-708,Access request,900,yes,Lyon,open
RQ-709,Tool purchase,1800,no,Grenoble,open
RQ-710,Overtime request,2600,no,Annecy,open
RQ-711,Site visit,3900,no,Saint-Etienne,open
RQ-712,Parts order,120,no,Lyon,open
RQ-713,Subcontractor booking,450,no,Grenoble,open
RQ-714,Access request,900,no,Annecy,open
RQ-715,Tool purchase,1800,no,Saint-Etienne,open
RQ-716,Overtime request,2600,no,Lyon,open
RQ-717,Site visit,8400,no,Grenoble,open
RQ-718,Parts order,120,no,Annecy,open
RQ-719,Subcontractor booking,450,no,Saint-Etienne,open
RQ-720,Access request,900,no,Lyon,open
RQ-721,Tool purchase,1800,no,Grenoble,open
RQ-722,Overtime request,2600,no,Annecy,open
RQ-723,Site visit,3900,no,Saint-Etienne,open
RQ-724,Parts order,120,no,Lyon,open
RQ-725,Subcontractor booking,450,no,Grenoble,open
RQ-726,Access request,900,no,Annecy,open
RQ-727,Tool purchase,1800,no,Saint-Etienne,open
RQ-728,Overtime request,2600,no,Lyon,open
RQ-729,Site visit,12500,no,Grenoble,open
RQ-730,Parts order,120,no,Annecy,open
RQ-731,Subcontractor booking,450,no,Saint-Etienne,open
RQ-732,Access request,900,no,Lyon,open
RQ-733,Tool purchase,1800,no,Grenoble,open
RQ-734,Overtime request,2600,no,Annecy,open
RQ-735,Site visit,3900,no,Saint-Etienne,open
RQ-736,Parts order,120,yes,Lyon,open
RQ-737,Subcontractor booking,450,no,Grenoble,open
RQ-738,Access request,900,no,Annecy,open
RQ-739,Tool purchase,1800,no,Saint-Etienne,open
RQ-740,Overtime request,2600,no,Lyon,open
RQ-741,Site visit,3900,no,Grenoble,open
RQ-742,Parts order,120,no,Annecy,open
RQ-743,Subcontractor booking,450,no,Saint-Etienne,open
RQ-744,Access request,900,yes,Lyon,open
RQ-745,Tool purchase,1800,no,Grenoble,open
RQ-746,Overtime request,2600,no,Annecy,open
RQ-747,Site visit,3900,no,Saint-Etienne,open
RQ-748,Parts order,120,no,Lyon,open
RQ-749,Subcontractor booking,450,no,Grenoble,open
