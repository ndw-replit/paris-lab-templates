APP_NAME: Cash-Flow & Scenario Planner
PROBLEM: Forecasts depend on one fragile spreadsheet, leaving a €160k cash-floor shortfall hidden until treasury has little time to act.
---
Pages:
1. Overview: scenario selector (Current forecast, On-time payment, saved scenarios); KPI cards for minimum cash, first breach, weeks below floor and required facility draw; a 13-week closing-cash line chart with a €2.0M floor and base/downside overlays. Click a week to inspect movements or open a breach in the planner.
2. Cash movements: table with week, opening cash, receipts, payments, closing cash, floor headroom and cause; filters for week and breach only. A detail drawer has Receipts, Payments and Evidence tabs; edit scenario movements, customer payment week, payroll adjustment or supplier-run amount without overwriting the source forecast.
3. Scenario planner: compare saved base and downside side by side; inputs for Rhone Metro payment week and amount, supplier amount/from-week/to-week, payroll adjustments and facility draw week/amount/rate. Moving a receipt removes it from its former week. Recalculate all 13 balances, goal-seek the smallest draw that protects the floor, name and save a scenario, then submit its treasury action plan. A review panel lists author, breach, action, financing cost and decision status; approve or reject. Approval never draws funds or moves a payment.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Thomas Petit, CFO: approves or rejects treasury action plans; compares scenarios.
- Camille Laurent, Treasury Analyst: edits forecast drivers and drafts, saves and submits plans.
- Hugo Lambert, Procurement Lead: edits supplier-run proposals and submits related plans.
- Paul Girard, Internal Audit: read-only throughout; exports the audit trail.

What gets approved: a scenario's treasury action plan, moving Draft → Submitted → Approved/Rejected.

AI feature: "Draft treasury brief" explains the selected scenario's breaches, evidence and mitigation choices in an editable brief for CFO approval.

Integrations (simulated): Xero (cash forecast), Gmail (receivables updates), Microsoft 365 (treasury plans), Replit AI (treasury brief drafting).

Before you finish, check the preview: current forecast breaches only weeks 7 and 8 at €1.86M and €1.84M; Rhone Metro's €1.1M is in week 9, not week 7; opening cash is €3.10M and week-13 closing cash €2.93M; goal seek draws €160k in week 7 and leaves weeks 7/8 at €2.02M/€2.00M before financing costs; the CFO decision is due by week 5; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Xero - accounting / 13-week cash forecast (EUR k).csv ===
week,receipts_eur_k,payments_eur_k,closing_cash_eur_k
1,1500,1520,3080
2,1450,1560,2970
3,1600,1480,3090
4,1450,1700,2840
5,1500,1560,2780
6,1450,1520,2710
7,400,1250,1860
8,1500,1520,1840
9,2650,1560,2930
10,1550,1500,2980
11,1500,1700,2780
12,1600,1480,2900
13,1550,1520,2930

=== Xero - accounting / Treasury policy.md ===
Keep closing cash at or above EUR 2.0M every week. If the forecast drops below it, the CFO decides on the revolving credit facility at least two weeks ahead.

=== Gmail - shared mailboxes / 2026-11-20 Rhone Metro payment slips two weeks.txt ===
From: Receivables <ar@kestrel.example>
To: Thomas Petit <thomas.petit@kestrel.example>
Date: 2026-11-20 16:30
Subject: Rhone Metro payment slips two weeks
Thomas, Rhone Metro Authority told us their EUR 1.1M payment will arrive in week 9 instead of week 7 because of their year-end approval cycle. The forecast now reflects this. AR team

=== Scenario assumptions ===
Current forecast already includes the delay. On-time payment moves EUR 1,100k from week 9 to week 7. Facility option: draw EUR 160k in week 7, repay in week 9, annual interest 6%, no fee; show EUR 369.23 interest separately, paid in week 9. Supplier option: defer EUR 160k from week 7 to week 9 at EUR 800 cost in week 9, subject to supplier agreement. Collection option: move EUR 1,100k back to week 7 at EUR 500 chase cost in week 9, subject to customer confirmation. These are editable planning assumptions, not confirmed actions.
