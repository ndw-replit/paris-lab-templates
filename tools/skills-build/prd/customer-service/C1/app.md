APP_NAME: Triage Desk
PROBLEM: Tickets pile up faster than agents can sort them, leaving seven customers waiting over four hours and repeated faults consuming agent time.
---
Pages:
1. Overview: date selector default 27 Nov 2026; KPI cards for source queue (60), over-four-hour risks (7), E14 schools (9) and approved replies; horizontal bars of waiting hours for the seven risk tickets; click a bar to open its ticket. Toggle Risk tickets / E14 cluster and assign an owner from the attention list.
2. Ticket desk: table of the 16 retained tickets with ID, channel, category, subject, waiting hours, priority, owner and reply status; filters for channel, category, over 4 hours and reply status; sort risk first, then waiting time descending. Detail drawer tabs: Ticket, Reply (draft, edit, submit) and Linked problem; change owner and triage note. Keep source priority visible; do not treat a normal priority as a safety assessment or close tickets.
3. Problems: group E14's nine school tickets into one problem record, PR-E14; columns problem, fault, linked tickets, owner and investigation stage (New, Investigating, Update ready). Open tabs for Schools, Investigation and Shared update; edit a cause hypothesis, link tickets and prepare one update for all nine schools without asserting a confirmed diagnosis.
4. Reply approvals: queue with ticket or problem ID, audience, author, due time and status; filter by author and status, inspect source tickets, approve or reject. Approved replies remain ready for handoff; nothing is sent.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Nadia Haddad, Customer Service Lead: approves or rejects ticket replies and shared updates; assigns problem owners.
- Camille Laurent, Support Agent: assigns tickets and drafts, edits and submits replies.
- Julien Mercier, Problem Coordinator: creates and edits problem records, links tickets and drafts, edits and submits shared updates.
- Paul Girard, Internal Auditor: read-only across tickets, problems and approvals; exports the audit trail.

What gets approved: one customer reply per ticket, or one shared customer update per linked problem.

AI feature: "Draft reply" produces an editable reply from a ticket, or a shared update from its linked problem and investigation notes. The author reviews the wording and submits it for approval.

Integrations (simulated): HubSpot (tickets), Jira (problem records), Gmail (reply handoff), Replit AI (reply drafting).

Before you finish, check the preview: source queue shows 60 while the working extract is clearly labelled 16 retained tickets; exactly TK-5002, TK-5008, TK-5015, TK-5022, TK-5031, TK-5040 and TK-5047 exceed 4 hours; the longest waits are 7.5 hours; PR-E14 links nine schools including Lycee Montclair and Ecole des Cedres; TK-5005 remains 0.5 hours and normal priority; every page opens; Paul Girard cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HubSpot - CRM and service / Support tickets (open).csv ===
ticket_id,created,channel,category,subject,waiting_hours,priority
TK-5002,2026-11-27,portal,Building repair,Water under the kitchen sink,6,high
TK-5005,2026-11-27,portal,Heating fault,Boiler shows error E14 – Lycee Montclair,0.5,normal
TK-5008,2026-11-27,portal,Building repair,Air conditioning too loud,4.5,high
TK-5012,2026-11-27,email,Heating fault,Boiler shows error E14 – College Les Tilleuls,1.5,normal
TK-5015,2026-11-27,email,Building repair,Car park barrier not opening,7.5,high
TK-5019,2026-11-27,phone,Heating fault,Boiler shows error E14 – Ecole du Parc,3,normal
TK-5022,2026-11-27,phone,Electrical fault,Need quote for new LED lighting,6,high
TK-5026,2026-11-27,portal,Heating fault,Boiler shows error E14 – Lycee Jean-Valmy,1,normal
TK-5031,2026-11-27,phone,Building repair,Water under the kitchen sink,7.5,high
TK-5033,2026-11-27,email,Heating fault,Boiler shows error E14 – College Rivoire,2,normal
TK-5038,2026-11-27,portal,Heating fault,Boiler shows error E14 – Ecole Belcour,2,normal
TK-5040,2026-11-27,phone,Building repair,Lift stuck on floor 3,4.5,high
TK-5044,2026-11-27,portal,Heating fault,Boiler shows error E14 – Lycee Saint-Aubrac,3,normal
TK-5047,2026-11-27,portal,Electrical fault,Emergency lighting test failed,7.5,high
TK-5052,2026-11-27,phone,Heating fault,Boiler shows error E14 – College Horizon,1.5,normal
TK-5058,2026-11-27,phone,Heating fault,Boiler shows error E14 – Ecole des Cedres,2,normal

=== Queue context and working records ===
Full source queue: 60 tickets; 7 waiting over 4 hours; 9 E14 school tickets. Retained rows contain every risk ticket and every E14 ticket; charts and tables must state their scope. Waiting hours are the fixed source snapshot, not a running clock.
Initial reply statuses: Draft; owners: unassigned. PR-E14 starts New, owner Julien Mercier, with all nine E14 tickets linked; cause unconfirmed, shared update blank.
