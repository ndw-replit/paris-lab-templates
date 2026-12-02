APP_NAME: Payroll & Expense Audit Checker
PROBLEM: Manual compliance review consumes hours and leaves policy breaches unchecked, with 5 exceptions in October's 60 payroll and expense lines.
---
Pages:
1. Overview: October selector and Run checks button; KPI cards for 60 lines, 6 rules, 5 exceptions and review progress; horizontal exception-count bars by rule. Click a rule to filter results; show the latest run time and coverage.
2. Lines and evidence: table with line ID, employee, type, category, amount, date, receipt, approval reference, failed rule and review status; filters for employee, category, rule and exception only. A drawer has Source, Rule results and Review tabs; show Pass, Fail or Not applicable for all six rules. Preserve source fields; reviewers attach evidence, edit a proposed disposition and submit it. Link duplicate L024 to original L004 and receipt R-5521.
3. Review queue: table of exception, employee, rule, evidence, proposed action, author and status; actions Hold, Request evidence, Propose correction and Clear with evidence; approve or reject the proposal. Show gross flagged value separately from confirmed recoverable amounts; approval records a review decision, not an altered payroll line or payment. Export the filtered exception report.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Thomas Petit, CFO: approves or rejects exception review decisions.
- Lea Garnier, HR & Talent Lead: drafts, edits and submits payroll exception reviews.
- Julie Moreau, Expense Accountant: runs checks and drafts, edits and submits expense exception reviews.
- Paul Girard, Internal Audit: read-only throughout; exports reports and the audit trail.

What gets approved: an exception review decision, moving Draft → Submitted → Approved/Rejected.

AI feature: "Draft review note" explains the selected rule failure using the source line and evidence; a person edits the proposed note and disposition before submitting for approval.

Integrations (simulated): Xero (expense lines), Workday (payroll lines), Microsoft 365 (receipts), Replit AI (review notes).

Before you finish, check the preview: 60 lines receive all 6 rule evaluations; only L005, L012, L024, L038 and L051 fail; L005 is €245 in Grenoble, €85 over its €160 cap; L024 repeats L004's R-5521 and L004 is not flagged; L012 lacks approval, L038 includes wine and L051 has no receipt for €74; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Xero - accounting / Expense and payroll policy.md ===
1. Hotels: at most EUR 160 a night (EUR 210 in Paris).
2. Weekend overtime needs a manager approval reference.
3. The same receipt can be claimed only once.
4. Alcohol is never reimbursed.
5. Every claim over EUR 25 needs a receipt.
6. Meals: at most EUR 35 per person.

=== Xero - accounting / Payroll and expense lines October 2026.csv ===
line_id,employee,type,category,amount_eur,date,receipt,approval_ref,note
L001,Camille Marchand,expense,hotel,135,2026-10-01,yes,,
L002,Louis Lemaire,expense,meal,28,2026-10-02,yes,,
L003,Chloe Arnaud,payroll,overtime,180,2026-10-03,n/a,MGR-002,weekday
L004,Hugo Rolland,expense,meal,28,2026-10-04,yes,,receipt R-5521
L005,Emma Leroux,expense,hotel,245,2026-10-05,yes,,Grenoble
L006,Jules Morin,payroll,overtime,180,2026-10-06,n/a,MGR-005,weekday
L007,Lina Brun,expense,train,64,2026-10-07,yes,,
L008,Adam Hubert,expense,fuel,52,2026-10-08,yes,,
L009,Manon Dumont,payroll,overtime,180,2026-10-09,n/a,MGR-008,weekday
L010,Leo Delorme,expense,meal,28,2026-10-10,yes,,
L011,Sarah Renard,expense,train,64,2026-10-11,yes,,
L012,Nathan Leclerc,payroll,overtime,360,2026-10-11,n/a,,weekend
L013,Ines Masson,expense,hotel,135,2026-10-13,yes,,
L014,Theo Berthier,expense,meal,28,2026-10-14,yes,,
L015,Jade Perrin,payroll,overtime,180,2026-10-15,n/a,MGR-014,weekday
L016,Lucas Lacroix,expense,fuel,52,2026-10-16,yes,,
L017,Lea Chauvin,expense,hotel,135,2026-10-17,yes,,
L018,Gabriel Paris,payroll,overtime,180,2026-10-18,n/a,MGR-017,weekday
L019,Alice Carpentier,expense,train,64,2026-10-19,yes,,
L020,Raphael Colin,expense,fuel,52,2026-10-20,yes,,
L021,Zoe Jacquet,payroll,overtime,180,2026-10-21,n/a,MGR-020,weekday
L022,Arthur Marchal,expense,meal,28,2026-10-22,yes,,
L023,Mila Vasseur,expense,train,64,2026-10-23,yes,,
L024,Hugo Rolland,expense,meal,28,2026-10-04,yes,,receipt R-5521
L025,Eva Picard,expense,hotel,135,2026-10-25,yes,,
L026,Noah Benoit,expense,meal,28,2026-10-26,yes,,
L027,Lou Roussel,payroll,overtime,180,2026-10-27,n/a,MGR-026,weekday
L028,Ethan Gauthier,expense,fuel,52,2026-10-28,yes,,
L029,Rose Barbier,expense,hotel,135,2026-10-01,yes,,
L030,Tom Royer,payroll,overtime,180,2026-10-02,n/a,MGR-029,weekday
L031,Camille Berthier,expense,train,64,2026-10-03,yes,,
L032,Louis Perrin,expense,fuel,52,2026-10-04,yes,,
L033,Chloe Lacroix,payroll,overtime,180,2026-10-05,n/a,MGR-032,weekday
L034,Hugo Chauvin,expense,meal,28,2026-10-06,yes,,
L035,Emma Paris,expense,train,64,2026-10-07,yes,,
L036,Jules Carpentier,payroll,overtime,180,2026-10-08,n/a,MGR-035,weekday
L037,Lina Colin,expense,hotel,135,2026-10-09,yes,,
L038,Adam Jacquet,expense,meal,32,2026-10-09,yes,,includes wine
L039,Manon Marchal,payroll,overtime,180,2026-10-11,n/a,MGR-038,weekday
L040,Leo Vasseur,expense,fuel,52,2026-10-12,yes,,
L041,Sarah Fleury,expense,hotel,135,2026-10-13,yes,,
L042,Nathan Picard,payroll,overtime,180,2026-10-14,n/a,MGR-041,weekday
L043,Ines Benoit,expense,train,64,2026-10-15,yes,,
L044,Theo Roussel,expense,fuel,52,2026-10-16,yes,,
L045,Jade Gauthier,payroll,overtime,180,2026-10-17,n/a,MGR-044,weekday
L046,Lucas Barbier,expense,meal,28,2026-10-18,yes,,
L047,Lea Royer,expense,train,64,2026-10-19,yes,,
L048,Gabriel Marchand,payroll,overtime,180,2026-10-20,n/a,MGR-047,weekday
L049,Alice Lemaire,expense,hotel,135,2026-10-21,yes,,
L050,Raphael Arnaud,expense,meal,28,2026-10-22,yes,,
L051,Zoe Rolland,expense,fuel,74,2026-10-21,no,,
L052,Arthur Leroux,expense,fuel,52,2026-10-24,yes,,
L053,Mila Morin,expense,hotel,135,2026-10-25,yes,,
L054,Paul Brun,payroll,overtime,180,2026-10-26,n/a,MGR-053,weekday
L055,Eva Hubert,expense,train,64,2026-10-27,yes,,
L056,Noah Dumont,expense,fuel,52,2026-10-28,yes,,
L057,Lou Delorme,payroll,overtime,180,2026-10-01,n/a,MGR-056,weekday
L058,Ethan Renard,expense,meal,28,2026-10-02,yes,,
L059,Rose Leclerc,expense,train,64,2026-10-03,yes,,
L060,Tom Masson,payroll,overtime,180,2026-10-04,n/a,MGR-059,weekday
