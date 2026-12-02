APP_NAME: Custom CRM & Pipeline
PROBLEM: The CRM does not match the sales process, leaving €1.55M of the €4.13M pipeline without activity for more than 30 days.
---
Pages:
1. Overview: as-of date selector default 27 Nov 2026; cards for open pipeline, deal count, stale value and deals without next steps; horizontal bars of amount by stage and a bar chart of days since activity by account. Click a stale card to open the filtered recovery queue; change owner filters.
2. Accounts and deals: table with account, deal, amount, stage, close date, owner, last activity, days inactive and next step; filter by owner, stage, close month and stale flag. A drawer has Account, Activity and Next step tabs; add an activity with date, type and note, edit next-step text and due date. Source amounts and stages remain locked.
3. Pipeline board: columns Discovery, Qualified, Proposal sent and Negotiation with column totals; filter by owner and close month. Click a card to open its activity drawer, assign a next-step owner or schedule a task; do not allow stage or amount changes.
4. Recovery queue: stale deals sorted by amount, with owner, inactivity days, proposed action, due date and approval status. Draft or edit a recovery plan and submit; approver drawer shows evidence and approves or rejects. A weekly digest tab lists all deals without a next step and lets a maker save a dated internal digest; approval does not create a customer activity.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Thomas Petit, CFO and Commercial Sponsor: approves or rejects recovery plans; views the pipeline and exports digests.
- Ines Morel, Sales & Marketing Director: logs activity, schedules tasks, edits and submits recovery plans for her three deals; saves digests.
- Nadia Haddad, Customer Service Director: logs activity, schedules tasks, edits and submits recovery plans for Clinique Serenval.
- Paul Girard, Internal Audit: read-only everywhere; can export the audit trail.

What gets approved: one stale-deal recovery plan with an owner, next step and due date.

AI feature: "Draft next step" proposes a short recovery action and internal owner note from the selected deal and its activity history. The owner edits the text and submits the recovery plan.

Integrations (simulated): HubSpot (accounts and deals), Gmail (activity history), Microsoft 365 (tasks and meetings), Replit AI (recovery-plan drafting).

Before you finish, check the preview: four deals total €4.13M; Grenoble Schools Group and Clinique Serenval are the only stale deals and total €1.55M; on 27 November their inactivity is 46 and 58 days respectively; Rhone Metro Authority is €2.4M in Negotiation and has 7 inactive days; all four deals initially lack a next step and adding one removes that deal from the digest; every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HubSpot - CRM and service / Open deals.csv ===
deal,account,amount_eur,stage,close_date,owner,last_activity
HVAC maintenance renewal,Rhone Metro Authority,2400000,Negotiation,2026-12-15,Ines Morel,2026-11-20
Electrical safety audits,Grenoble Schools Group,640000,Proposal sent,2027-01-20,Ines Morel,2026-10-12
Emergency call-out contract,Clinique Serenval,910000,Qualified,2027-02-28,Nadia Haddad,2026-09-30
Energy dashboard pilot,Maison Orvelle Hotels,180000,Discovery,2027-03-15,Ines Morel,2026-11-25

=== HubSpot - CRM and service / Deal activity log.csv ===
account,date,type,note
Rhone Metro Authority,2026-11-20,meeting,"Renewal scope agreed, pricing next"
Grenoble Schools Group,2026-10-12,email,Sent proposal
Clinique Serenval,2026-09-30,call,Qualified: needs 24/7 cover
Maison Orvelle Hotels,2026-11-25,walkthrough,Booked walkthrough for Dec 9

=== Recovery planning rules ===
As-of date: 2026-11-27. Stale means more than 30 calendar days since last customer activity. Next step and due date start empty on all four deals. Saving a task or approving a recovery plan is not customer activity; only a dated activity updates last activity. Keep the imported activity history visible.
