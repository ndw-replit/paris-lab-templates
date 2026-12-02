APP_NAME: Account Brief Builder
PROBLEM: Reps enter renewal meetings without joined-up account evidence, putting the €2.4M Rhone Metro Authority opportunity at risk.
---
Pages:
1. Overview: account and meeting-date filters; cards for open pipeline, next meeting, approved briefs and overdue preparation; a bar chart of open deal value by account and a readiness bar for the selected meeting. Click the Rhone Metro card to assign a preparer or open the brief due two days before its meeting.
2. Accounts: table with account, owner, deal, amount, stage, close date, last activity and brief status; filters for owner, stage and missing brief. Detail tabs: Stakeholders (name, role, priority), Contract (clause and obligation), Activity and Finance. Open source evidence beside each fact, add an internal note or create a meeting; imported contract and financial facts stay locked. Missing evidence is labelled unavailable, not inferred.
3. Brief builder: select account and meeting; edit one-page sections for stakeholders, priorities, competitor position, risks, talking points and questions. Evidence chips open notes, clauses or email; unresolved claims remain visibly marked. Save a version, submit, approve or reject in a review drawer; export the approved brief. Include three editable questions per stakeholder, not a promise of concessions.
4. Meeting planner: weekly calendar and agenda list with date, account, owner, preparer, brief due date and status; filter by owner and readiness. Create or reschedule an internal preparation task, set its owner and mark preparation complete; rescheduling a meeting recalculates the two-calendar-day brief deadline.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Thomas Petit, CFO: approves or rejects briefs and reviews payment and commercial risks.
- Ines Morel, Sales & Marketing Director: creates meetings, assigns preparation, drafts, edits and submits briefs for any account.
- Claire Fontaine, Field Operations Director: edits operational evidence notes, questions and response-time talking points; drafts and submits briefs assigned to her.
- Paul Girard, Internal Audit: read-only everywhere; can export the audit trail.

What gets approved: one account brief version for a specific meeting.

AI feature: "Draft account brief" assembles stakeholders, priorities, sourced risks and suggested talking points from the selected account's evidence. The preparer edits the result and checks its evidence before submitting.

Integrations (simulated): HubSpot (accounts and meeting notes), Gmail (account correspondence), Microsoft 365 (calendar and contract documents), Xero (payment context), Replit AI (account-brief drafting).

Before you finish, check the preview: Rhone Metro is €2.4M with meeting 1 December and brief due 29 November 2026; Marie Lefevre decides, Paul Andre watches price and Sami Kader cares about response times; the brief shows 4-hour response, 3% cap and Optivance 6% cheaper; if both October SLA misses qualify as emergency-response failures, exposure is €5,000 before the €50,000 annual cap, not confirmed charges; the €1.1M payment moves from week 7 to week 9 without changing the renewal amount; every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HubSpot - CRM and service / Meeting notes - Rhone Metro Authority.md ===
# Meeting notes: Rhone Metro Authority renewal
Stakeholders: Marie Lefevre (head of facilities, decision-maker), Paul Andre (procurement, focused on price), Sami Kader (operations, cares about response times).
Priorities: 4-hour response for stations, monthly reporting, 3% price cap per year.
Risks: competitor Optivance offered a 6% lower price; two missed SLAs in October during the storms.
Next meeting: renewal negotiation, 2026-12-01.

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

=== Operations / Contract - Rhone Metro maintenance.md ===
# Maintenance contract: Rhone Metro Authority and Kestrel Facilities
Clause 3.1 Term: 1 January 2025 to 31 December 2026; renewal notice due 30 days before expiry (by 1 December 2026).
Clause 4.2 Response: emergency call-outs at stations within 4 hours, 24/7.
Clause 4.5 Penalty: EUR 2,500 per missed emergency response, capped at EUR 50,000 a year.
Clause 5.1 Reporting: monthly service report by the 10th of each month.
Clause 6.3 Safety: annual electrical inspection of all 14 stations before 31 March.
Clause 7.2 Price: annual indexation capped at 3%.
Clause 9.1 Insurance: public liability cover of EUR 10M; certificate renewed each January.

=== Gmail - shared mailboxes / 2026-11-20 Rhone Metro payment slips two weeks.txt ===
From: Receivables <ar@kestrel.example>
To: Thomas Petit <thomas.petit@kestrel.example>
Date: 2026-11-20 16:30
Subject: Rhone Metro payment slips two weeks
Thomas, Rhone Metro Authority told us their EUR 1.1M payment will arrive in week 9 instead of week 7 because of their year-end approval cycle. The forecast now reflects this. AR team
