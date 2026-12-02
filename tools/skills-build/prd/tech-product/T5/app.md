APP_NAME: Prospect POC Studio
PROBLEM: Every prospect walkthrough is built from scratch, consuming solutions-engineering time and leaving inconsistent stories before important sales meetings.
---
Pages:
1. Overview: meeting-month and region filters; KPI cards for upcoming prospects, POCs configured, approved packs and packs due within 2 days; calendar of prospect meetings and bar chart of packs by approval status. Click a meeting to open its configuration; assign an owner or move its preparation deadline.
2. Prospect pipeline: table columns prospect, region, priority, meeting date, preparation due date, owner, chosen module and approval status; filters for date, module and status. Drawer tabs Requirements and Preparation; edit configuration, notes and due date; create a POC from a reusable template.
3. POC builder: select prospect and Energy, Compliance, Repair portal, Maintenance windows or HVAC uptime module; edit title, accent, visible widgets and guided-tour steps. Energy shows 12 hotel rows; compliance highlights 24/7 cover; repair portal switches tenants. Preview tabs Screen and Guided tour; add/reorder steps and save a named configuration version.
4. Walkthrough packs: table with prospect, configuration version, talk-track owner, meeting date and approval status; detail tabs Tour, Talk track and Review. Edit the talk track and checklist; submit, approve or reject; start a guided walkthrough from an approved version and step through callouts without changing the saved pack.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Ines Morel, Sales & Marketing Director: approves or rejects walkthrough packs; reads prospect requirements and previews approved POCs.
- Antoine Chevalier, Solutions Engineer: creates and edits all POC configurations, widgets and tours; drafts and submits walkthrough packs.
- Camille Roux, Product Manager: maintains reusable modules; edits configurations and talk tracks; drafts and submits walkthrough packs.
- Paul Girard, Internal Audit: read-only everywhere; can view approved walkthroughs and export the audit trail.

What gets approved: one prospect walkthrough pack containing a fixed configuration version, guided tour and talk track.

AI feature: "Draft talk track" writes a short script tied to the prospect's stated priority and selected tour steps. A maker edits it before submitting the pack for approval.

Integrations (simulated): Salesforce (prospects), Figma (reusable screens), Microsoft 365 (meeting calendar), Replit AI (talk-track drafting).

Before you finish, check the preview: all 5 prospects appear; December meetings are Maison Orvelle Hotels 9 Dec, Clinique Serenval 11 Dec and Parc Lumen 15 Dec 2026; Maison Orvelle retains 12 hotels and Clinique Serenval 24/7 cover; preparation deadlines default to 7, 9 and 13 December respectively; switching prospects preserves separate saved configurations; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Product / Prospect POC requests.csv ===
prospect,region,what_they_care_about,meeting_date
Maison Orvelle Hotels,Lyon,"12 hotels, wants an energy-savings dashboard",2026-12-09
Clinique Serenval,Grenoble,24/7 emergency cover and compliance reporting,2026-12-11
Parc Lumen,Annecy,multi-tenant repair portal,2026-12-15
College Les Tilleuls,Lyon,term-time-only maintenance windows,2027-01-08
Loirevia Transport,Saint-Etienne,depot HVAC uptime,2027-01-12

=== POC / Starting configurations and tour content ===
All packs start Draft; owner Antoine Chevalier; preparation due two calendar days before the meeting.
Energy: 12 rows labelled Hotel 01–12; each 10,000 kWh baseline and 9,000 kWh current month; total 120,000 → 108,000 kWh, 10% reduction. Steps: portfolio total, hotel comparison, saving opportunity.
Compliance: Emergency cover 24/7; checks due 20, completed 18, outstanding 2. Steps: coverage, compliance register, outstanding actions.
Repair portal: Tenant A and Tenant B each have one Open repair; separate tenant filters. Steps: select tenant, report repair, track status.
Maintenance windows: term-time-only filter, weekday morning/afternoon windows. HVAC uptime: 99.5% target, 99.2% current month. These are POC scenario metrics, not prospect operating results.
