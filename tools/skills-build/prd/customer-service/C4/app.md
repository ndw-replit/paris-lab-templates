APP_NAME: SLA & Backlog Dashboard
PROBLEM: Resolution breaches surface only after month-end, leaving Emergency and Electrical customers waiting beyond commitments and managers reacting too late.
---
Pages:
1. Overview: October 2026 / Current snapshot selector; October KPI cards for queues (5), response breaches (0), resolution breaches (2) and largest resolution overrun (4 hours); grouped horizontal bars of actual versus SLA, with Response / Resolution toggle. Click a queue to open details; a current-risk list shows ticket hours remaining and an Assign action.
2. Queue desk: October table with queue, response SLA, average response, response headroom, resolution SLA, average resolution and overrun in hours and percent. Filter All / Resolution breach; drawer tabs: SLA facts, Current tickets and Action note. Current tickets show ID, queue, agent, age, hours to resolution deadline and risk; filter by agent and risk and change the proposed action owner. Targets are read-only; distinguish October averages from current ticket clocks.
3. Backlog planner: current-ticket age buckets 0–4, over 4–24 and over 24 hours, stacked by queue; workload table with agent and assigned ticket count. Storm switch triples Emergency demand; show additional demand and uncovered work, not invented historical performance. Adjust emergency capacity, choose an on-call technician and save a named action plan with assumptions, owner and due time.
4. Action approvals: table with queue, action, author, owner, due time and status; filter by queue and status; open evidence, edit a draft, approve or reject. Approved plans remain ready for manager execution; no ticket or technician is reassigned automatically.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Nadia Haddad, Customer Service Lead: approves or rejects queue action plans and assigns their execution owners.
- Julien Mercier, Duty Manager: drafts, edits and submits action plans; saves backlog scenarios.
- Claire Fontaine, Field Operations Planner: drafts, edits and submits on-call cover plans; adjusts proposed emergency capacity.
- Paul Girard, Internal Auditor: read-only across queues, current workload and plans; exports the audit trail.

What gets approved: one queue action plan with its proposed cover, owner and due time.

AI feature: "Draft risk note" writes a short queue action plan from its SLA facts, current tickets and selected capacity scenario. The duty manager edits the suggested action and submits it for approval.

Integrations (simulated): HubSpot (queue metrics and tickets), Microsoft 365 (on-call rota), Jira (action plans), Replit AI (risk-note drafting).

Before you finish, check the preview: October shows zero response breaches and exactly two resolution breaches; Emergency is 6.8 versus 4 hours, +2.8 hours or 70%; Electrical is 52 versus 48 hours, +4 hours or 8.33%; all five queues remain visible; storm mode changes Emergency demand from 2 to 6 and uncovered demand from 0 to 4 at capacity 2; every page opens; Paul Girard cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HubSpot - CRM and service / SLA by queue October 2026.csv ===
queue,response_sla_hours,avg_response_hours,resolution_sla_hours,avg_resolution_hours
Emergency,1,0.9,4,6.8
Heating,4,3.1,48,41
Electrical,4,3.8,48,52
Billing,24,19,72,60
Bookings,8,5.5,24,20

=== Current workload and planner assumptions, 27 Nov 2026 at 09:00 ===
ticket,queue,agent,age_hours
SL-01,Emergency,Elise Bernard,3.5
SL-02,Emergency,Mathieu Roux,4.5
SL-03,Heating,Elise Bernard,30
SL-04,Electrical,Mathieu Roux,46
SL-05,Billing,Sarah Perrin,20
SL-06,Bookings,Sarah Perrin,10
Current snapshot: 6 open tickets, 2 per agent. Age is elapsed resolution-clock time; hours remaining = queue resolution SLA minus age. At risk: positive remaining time at or below 20% of target; Breached: negative remaining time; On track: otherwise. SLA clocks are fixed at the snapshot.
Planner uses the two current Emergency tickets as baseline demand units for the next planning period, with capacity 2; storm demand is 6. Capacity slider 0–8; uncovered = maximum of demand minus capacity and zero. Proposed on-call cover: Nathan Picard, subject to manager confirmation. Saved scenarios do not rewrite October metrics or the current-ticket snapshot.
