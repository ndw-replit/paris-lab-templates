APP_NAME: Budget vs Actuals Cockpit
PROBLEM: Budget reports arrive late and live in spreadsheets, so overspends are explained only after the month has closed.
---
Pages:
1. Overview: month selector (Aug, Sep, Oct 2026; default Oct); KPI cards for budget, actual, variance in € and %, number of flags and commentary progress (approved out of flagged); a bar chart of actual vs budget for the 8 cost centres; a line chart of total variance Aug–Oct; a "Needs attention" list of flagged cost centres without approved commentary, due 5 Nov 2026.
2. Cost centres: table of all 8 cost centres for the selected month with budget, actual, variance € and %, owner and commentary status; a red flag when variance is over +5%. Clicking a row opens a detail page with tabs: Trend (3-month chart), Owner email (the Gmail message), Drivers (the Zendesk ticket trend, for Field Operations), and Commentary (Draft with AI, edit, submit).
3. Forecast: "What-if November" with a slider per flagged cost centre for how much of October's overrun carries into November (0–100%), live projected November variance per cost centre and in total, and Save scenario with a name; saved scenarios are listed and audited.
4. Approvals: queue of variance commentaries with status, cost centre, author, approver and due date 5 Nov 2026; approve, or reject with a reason.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Thomas Petit, CFO: approves or rejects commentary and saves forecast scenarios.
- Léa Martin, FP&A Analyst: drafts, edits and submits commentary for any cost centre; saves scenarios.
- Claire Fontaine, Budget Owner (Field Operations): drafts, edits and submits commentary only for Field Operations.
- Paul Girard, Internal Audit: read-only everywhere; can export the audit trail.

What gets approved: one variance commentary per flagged cost centre.

AI feature: "Draft with AI" writes a two-to-three-sentence variance commentary for a cost centre from its numbers, its owner's email and any ticket trend.

Integrations (simulated): Xero (general ledger), Zendesk (service tickets), Gmail (budget-owner mailboxes), Salesforce (customer contracts), Replit AI (commentary drafting).

Before you finish, check the preview: October flags exactly three cost centres: Field Operations +11.8%, Fleet & Vehicles +7.3% and IT & Digital +6.2%; Procurement (+4.8%) is not flagged; October totals are 4,640 k€ budget, 4,896 k€ actual, +256 k€; every page opens; switching to Paul Girard disables every edit, submit and approve action; whoever submitted a commentary can't approve it. Fix anything that does not match.

=== Xero – general ledger: P&L by cost centre, Aug–Oct 2026 (EUR k) ===
month,cost_centre,budget_eur_k,actual_eur_k,variance_pct
2026-08,Field Operations,1200,1212,1.0
2026-08,Fleet & Vehicles,520,516,-0.8
2026-08,IT & Digital,980,991,1.1
2026-08,Procurement,250,247,-1.2
2026-08,Sales & Marketing,600,594,-1.0
2026-08,HR & Talent,300,303,1.0
2026-08,Finance & Admin,340,338,-0.6
2026-08,Customer Service,450,446,-0.9
2026-09,Field Operations,1200,1219,1.6
2026-09,Fleet & Vehicles,520,526,1.2
2026-09,IT & Digital,980,975,-0.5
2026-09,Procurement,250,252,0.8
2026-09,Sales & Marketing,600,684,14.0
2026-09,HR & Talent,300,297,-1.0
2026-09,Finance & Admin,340,342,0.6
2026-09,Customer Service,450,452,0.4
2026-10,Field Operations,1200,1342,11.8
2026-10,Fleet & Vehicles,520,558,7.3
2026-10,IT & Digital,980,1041,6.2
2026-10,Procurement,250,262,4.8
2026-10,Sales & Marketing,600,623,3.8
2026-10,HR & Talent,300,296,-1.3
2026-10,Finance & Admin,340,333,-2.1
2026-10,Customer Service,450,441,-2.0

=== Zendesk – service tickets by category, Jul–Oct 2026 ===
month,emergency_call_outs,planned_maintenance,repair_requests
2026-07,11,318,142
2026-08,13,309,137
2026-09,12,326,149
2026-10,46,321,158

=== Gmail – owner emails to Thomas Petit (Finance Lead) ===
2026-10-29 · Claire Fontaine <claire.fontaine@kestrel.example> (Field Operations) · "October overtime – storm call-outs": Thomas, heads-up before close: the 14–16 October storms gave us 46 emergency call-outs versus about 12 in a normal month. Overtime for October will land roughly EUR 140k over plan. Call-outs are back to normal this week. Claire
2026-10-30 · Marc Dubois <marc.dubois@kestrel.example> (Fleet & Vehicles) · "Fleet costs October": Hi Thomas, diesel averaged 9% above our budget assumption (about EUR 14k), and we wrote off two vans after a motorway accident (EUR 24k, insurance claim pending). Marc
2026-10-27 · Sofia Rinaldi <sofia.rinaldi@kestrel.example> (IT & Digital) · "Cloud double-running during data-centre exit": Thomas, October carries EUR 61k of double-running cost (old data centre plus new cloud) that was budgeted as one lump in December. It stops after 15 November. Sofia
2026-10-22 · Hugo Lambert <hugo.lambert@kestrel.example> (Procurement) · "Filter supplier price increase": FYI our filter supplier raised prices 4% from October. Procurement should stay under the 5% threshold. Hugo
2026-11-02 · Thomas Petit <thomas.petit@kestrel.example> to Budget owners · "October variance commentary due 5 November": Please send one-line commentary for any line more than 5% over budget by Wednesday 5 November. Thomas