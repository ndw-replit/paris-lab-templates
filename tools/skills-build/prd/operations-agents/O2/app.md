APP_NAME: Dispatch Board
PROBLEM: Phone-based dispatch hides crew, skill and vehicle conflicts until the morning, risking missed visits and idle crews.
---
Pages:
1. Overview: date selector default 28 Nov 2026 and area filter; KPI cards for 20 jobs, 6 crews, 3 conflicting jobs and 17 clear jobs; horizontal bar chart of conflicts by reason; clicking a bar filters the board; "Review before 18:00" opens fixes.
2. Dispatch board: crew lanes with timed job cards, an Unassigned lane and red conflict badges; filters for area, skill, crew and Planned/Ready/In progress/Done. Drag a card to draft a reassignment, never immediately change the approved schedule. Drawer tabs: Job (area, skill, start, end, crew, vehicle), Checks (area, skill, vehicle, overlap), Fix (edit proposal and submit). Recheck constraints after every change.
3. Resources: editable table of crew, area, skill, vehicle and availability; filters for area and missing vehicle; drawer shows crew timetable and relevant site assets. Resource changes are proposals, not direct changes to the live roster.
4. Fix approvals: table with job IDs, conflict, proposed crew/vehicle, author, deadline 18:00 and approval status; edit, submit, approve or reject; approval applies only constraint-valid changes. "Compare" shows before/after lanes; unresolved fixes stay red.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Claire Fontaine, Field Operations Director: approves or rejects schedule and resource changes; views all crews.
- Camille Laurent, Dispatcher: drafts, edits and submits assignments and resource proposals; updates job progress.
- Marc Dubois, Fleet & Vehicles Manager: drafts, edits and submits vehicle-allocation proposals; views the schedule.
- Paul Girard, Internal Auditor: read-only everywhere; exports the audit trail.

What gets approved: a dispatch change proposal covering a job reassignment or a resource allocation.

AI feature: "Suggest fix" drafts a resolution and explanation from the selected job's failed checks and current resources. The dispatcher edits and submits it; unavailable resources remain explicit dependencies.

Integrations (simulated): Microsoft 365 (crew calendars), SAP (jobs and assets), Gmail (dispatch requests), Replit AI (conflict-resolution drafting).

Before you finish, check the preview: 20 jobs load for 28 Nov; only JOB-906, JOB-912 and JOB-913 conflict; Crew D has no vehicle for the two Annecy jobs; JOB-912 needs Saint-Etienne plumbing unavailable in the roster; moving JOB-912 to Crew E does not clear its skill conflict; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Operations / Jobs tomorrow.csv ===
job_id,area,skill_needed,start
JOB-900,Lyon,HVAC,08:00
JOB-901,Lyon,electrical,08:00
JOB-902,Grenoble,HVAC,08:00
JOB-903,Grenoble,electrical,08:00
JOB-904,Saint-Etienne,electrical,08:00
JOB-905,Lyon,HVAC,10:00
JOB-906,Annecy,plumbing,10:00
JOB-907,Grenoble,HVAC,10:00
JOB-908,Grenoble,electrical,10:00
JOB-909,Saint-Etienne,electrical,10:00
JOB-910,Lyon,HVAC,13:00
JOB-911,Lyon,electrical,13:00
JOB-912,Saint-Etienne,plumbing,13:00
JOB-913,Annecy,plumbing,13:00
JOB-914,Saint-Etienne,electrical,13:00
JOB-915,Lyon,HVAC,15:00
JOB-916,Lyon,electrical,15:00
JOB-917,Grenoble,HVAC,15:00
JOB-918,Grenoble,electrical,15:00
JOB-919,Saint-Etienne,electrical,15:00

=== Operations / Crews and vehicles.csv ===
crew,area,skill,vehicle
Crew A,Lyon,HVAC,VAN-01
Crew B,Lyon,electrical,VAN-02
Crew C,Grenoble,HVAC,VAN-03
Crew D,Annecy,plumbing,
Crew E,Saint-Etienne,electrical,VAN-05
Crew F,Grenoble,electrical,VAN-06

=== Operations / Asset register.csv ===
asset_id,type,site,last_service,next_service_due
AS-300,Boiler,Lyon,2026-03-10,2027-01-15
AS-302,Generator,Annecy,2026-05-10,2026-11-03
AS-309,Lift,Grenoble,2026-04-10,2026-11-10
AS-347,Air handler,Saint-Etienne,2026-06-10,2026-11-17

=== Planning conventions ===
Tomorrow is 28 November 2026. Each job lasts 90 minutes. Match area and skill to assign the initial crew; JOB-912 starts unassigned. All crews are available 08:00–17:00; no cross-area travel is assumed. Proposed fixes: a rental vehicle for Crew D, subject to confirmed availability, and a qualified Saint-Etienne plumbing subcontractor for JOB-912, subject to verification. Neither is available in the initial roster. Asset rows are site context, not job-to-asset links.
