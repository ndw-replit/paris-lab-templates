APP_NAME: Asset & Maintenance Tracker
PROBLEM: Spreadsheet-based asset records hide overdue services and equipment movements, increasing downtime and safety exposure.
---
Pages:
1. Overview: site and due-date horizon selectors; KPI cards for 60 assets, 8 overdue, 5 overdue safety-critical assets and 4 sites; stacked bar of overdue/current assets by site; click a segment to filter the register; "Plan overdue services" shortcut.
2. Asset register: table of asset ID, type, site, last service, next due, days overdue, criticality and custody; filters for site, type, overdue and checked-out state; generators and lifts are safety-critical. Drawer tabs: Service history (dates and evidence), Custody (check out with holder and return date, check in), Labels (select and print QR labels linking to the asset record). Missing historic evidence is shown explicitly.
3. Service planner: weekly calendar and overdue queue; create a booking with asset, site, technician, proposed slot, service scope and notes; drag to reschedule a draft, compare next due and booking date, then submit. Booking never changes last_service or clears an overdue flag.
4. Booking approvals: table of asset, criticality, overdue days, slot, technician, author and approval status; open scope, approve or reject with reason; approved bookings appear on the calendar. Print labels for the selected assets, including a shortcut for all 8 overdue records.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Claire Fontaine, Field Operations Director: approves or rejects service bookings; views all assets and custody.
- Camille Laurent, Maintenance Planner: drafts, edits and submits bookings across all sites; prints QR labels.
- Julien Roche, Site Equipment Coordinator: records check-in/out across sites; drafts, edits and submits service bookings; prints labels.
- Paul Girard, Internal Auditor: read-only everywhere; exports the audit trail and views labels.

What gets approved: a proposed asset service booking with technician, date and scope.

AI feature: "Draft service plan" proposes site-grouped booking scopes and priority notes for selected overdue assets. The planner edits dates, technicians and wording before submitting bookings.

Integrations (simulated): SAP (asset register), Microsoft 365 (service calendars), Gmail (due-date alerts), Replit AI (service-plan drafting).

Before you finish, check the preview: all 60 assets AS-300–AS-359 load; exactly 8 are overdue on 27 Nov 2026; Annecy has 4, Grenoble 2 and Saint-Etienne 2, with none in Lyon; overdue safety-critical assets are AS-302, AS-309, AS-314, AS-321 and AS-338; selecting overdue prints 8 distinct QR labels and booking one does not clear its overdue flag; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Operations / Asset register.csv ===
asset_id,type,site,last_service,next_service_due
AS-300,Boiler,Lyon,2026-03-10,2027-01-15
AS-301,Chiller,Grenoble,2026-04-10,2027-02-15
AS-302,Generator,Annecy,2026-05-10,2026-11-03
AS-303,Lift,Saint-Etienne,2026-06-10,2027-04-15
AS-304,Fire panel,Lyon,2026-03-10,2027-01-15
AS-305,Air handler,Grenoble,2026-04-10,2027-02-15
AS-306,Boiler,Annecy,2026-05-10,2027-03-15
AS-307,Chiller,Saint-Etienne,2026-06-10,2027-04-15
AS-308,Generator,Lyon,2026-03-10,2027-01-15
AS-309,Lift,Grenoble,2026-04-10,2026-11-10
AS-310,Fire panel,Annecy,2026-05-10,2027-03-15
AS-311,Air handler,Saint-Etienne,2026-06-10,2027-04-15
AS-312,Boiler,Lyon,2026-03-10,2027-01-15
AS-313,Chiller,Grenoble,2026-04-10,2027-02-15
AS-314,Generator,Annecy,2026-05-10,2026-11-17
AS-315,Lift,Saint-Etienne,2026-06-10,2027-04-15
AS-316,Fire panel,Lyon,2026-03-10,2027-01-15
AS-317,Air handler,Grenoble,2026-04-10,2027-02-15
AS-318,Boiler,Annecy,2026-05-10,2027-03-15
AS-319,Chiller,Saint-Etienne,2026-06-10,2027-04-15
AS-320,Generator,Lyon,2026-03-10,2027-01-15
AS-321,Lift,Grenoble,2026-04-10,2026-11-24
AS-322,Fire panel,Annecy,2026-05-10,2027-03-15
AS-323,Air handler,Saint-Etienne,2026-06-10,2027-04-15
AS-324,Boiler,Lyon,2026-03-10,2027-01-15
AS-325,Chiller,Grenoble,2026-04-10,2027-02-15
AS-326,Generator,Annecy,2026-05-10,2027-03-15
AS-327,Lift,Saint-Etienne,2026-06-10,2027-04-15
AS-328,Fire panel,Lyon,2026-03-10,2027-01-15
AS-329,Air handler,Grenoble,2026-04-10,2027-02-15
AS-330,Boiler,Annecy,2026-05-10,2026-11-03
AS-331,Chiller,Saint-Etienne,2026-06-10,2027-04-15
AS-332,Generator,Lyon,2026-03-10,2027-01-15
AS-333,Lift,Grenoble,2026-04-10,2027-02-15
AS-334,Fire panel,Annecy,2026-05-10,2027-03-15
AS-335,Air handler,Saint-Etienne,2026-06-10,2027-04-15
AS-336,Boiler,Lyon,2026-03-10,2027-01-15
AS-337,Chiller,Grenoble,2026-04-10,2027-02-15
AS-338,Generator,Annecy,2026-05-10,2026-11-10
AS-339,Lift,Saint-Etienne,2026-06-10,2027-04-15
AS-340,Fire panel,Lyon,2026-03-10,2027-01-15
AS-341,Air handler,Grenoble,2026-04-10,2027-02-15
AS-342,Boiler,Annecy,2026-05-10,2027-03-15
AS-343,Chiller,Saint-Etienne,2026-06-10,2027-04-15
AS-344,Generator,Lyon,2026-03-10,2027-01-15
AS-345,Lift,Grenoble,2026-04-10,2027-02-15
AS-346,Fire panel,Annecy,2026-05-10,2027-03-15
AS-347,Air handler,Saint-Etienne,2026-06-10,2026-11-17
AS-348,Boiler,Lyon,2026-03-10,2027-01-15
AS-349,Chiller,Grenoble,2026-04-10,2027-02-15
AS-350,Generator,Annecy,2026-05-10,2027-03-15
AS-351,Lift,Saint-Etienne,2026-06-10,2027-04-15
AS-352,Fire panel,Lyon,2026-03-10,2027-01-15
AS-353,Air handler,Grenoble,2026-04-10,2027-02-15
AS-354,Boiler,Annecy,2026-05-10,2027-03-15
AS-355,Chiller,Saint-Etienne,2026-06-10,2026-11-24
AS-356,Generator,Lyon,2026-03-10,2027-01-15
AS-357,Lift,Grenoble,2026-04-10,2027-02-15
AS-358,Fire panel,Annecy,2026-05-10,2027-03-15
AS-359,Air handler,Saint-Etienne,2026-06-10,2027-04-15

=== Custody and booking setup ===
All assets start checked in at their listed site; no future bookings are confirmed. Booking technician options: Luc Perrier, Maintenance Technician; Emma Vidal, Electrical Technician. Service scope and availability require planner confirmation. Last-service dates are historical facts, not completion evidence. Never mark a service done from this planner.
