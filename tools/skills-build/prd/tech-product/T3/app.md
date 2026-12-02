APP_NAME: Legacy Rebuilder
PROBLEM: A fragile 2014 job-costing workbook depends on two people and fails monthly while an underused reporting add-on costs €48,000 a year.
---
Pages:
1. Overview: month and site filters; KPI cards for total job cost, reconciliation exceptions, approved cost packs and €48,000 annual add-on cost; stacked bars of labour, parts and travel by site. Click an exception to open its job; change the comparison tolerance from the default 1%.
2. Job costing: table columns job ID, site, hours, labour rate, labour cost, parts, travel, total, workbook total, difference % and approval status; filters for month, site and exceptions. Create/edit a job in a drawer with Inputs, Versions and Reconciliation tabs; show total = hours × rate + parts + travel; save a new version, explain differences and submit a monthly cost pack. Pack queue supports approve/reject; export approved packs as accounting CSV.
3. Rates & export planner: effective-dated rate table with role, site, old/new €/hour, effective date, reason and author; edit a future rate and preview affected draft jobs without changing approved versions. Export preview columns job_id,site,period,labour_eur,parts_eur,travel_eur,total_eur; validate totals, save mapping and download CSV. Add a site without changing formulas; renewal card shows 31 January 2027 and a cancellation decision note.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Thomas Petit, CFO: approves or rejects monthly cost packs; records the renewal decision; reads rates and reconciliation.
- Lucie Mercier, Financial Controller: creates and edits jobs, rates and mappings; reconciles and submits packs; exports approved packs.
- Claire Fontaine, Field Operations Lead: edits hours, parts and travel for her site's draft jobs; adds explanations; submits packs; cannot change rates.
- Paul Girard, Internal Audit: read-only everywhere; can export the audit trail and approved accounting CSV.

What gets approved: one versioned monthly job-cost pack per site, including its rate snapshot and reconciliation explanations.

AI feature: "Explain differences" drafts a reconciliation note from job inputs, workbook totals and rate versions. The controller edits the note before submitting the cost pack.

Integrations (simulated): Microsoft 365 (legacy workbook), Xero (accounting export), Jira (migration issues), Replit AI (reconciliation-note drafting).

Before you finish, check the preview: renewal is €48,000 on 31 January 2027; JOB-101 totals €610 and JOB-102 €960; November's two jobs total €1,570 against €1,570 in the workbook; changing JOB-101's rate to €47 previews €626 without overwriting its old version; approved CSV totals match the selected pack; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Product / Legacy job-costing tool.md ===
# Legacy job-costing tool
An Excel workbook with VBA macros, built in 2014 by a controller who has left. It costs each job from labour hours, parts and travel, then exports a CSV to accounting.
Pain points: only two people can run it; macros break when a new site is added; no version history; month-end export fails about once a month; no audit trail of rate changes.
A SaaS reporting add-on costs EUR 48,000 a year and renews on 31 January 2027; few people use it.

=== Costing / November jobs and rate history ===
job_id,site,period,hours,rate_eur,parts_eur,travel_eur,workbook_total_eur,status
JOB-101,Lyon,2026-11,8,45,220,30,610,Draft
JOB-102,Grenoble,2026-11,12,45,360,60,960,Draft
Rate: technician, all sites, EUR 45/hour, effective 2026-11-01, reason annual rate schedule, author Lucie Mercier. Existing sites: Lyon, Grenoble, Annecy, Saint-Etienne.
Reconciliation threshold: within 1% for a full month; explain every difference. November figures are month-to-date; a full closed month is required before retirement approval.
