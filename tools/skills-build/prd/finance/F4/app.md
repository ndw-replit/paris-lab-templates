APP_NAME: Close Tracker
PROBLEM: Month-end close runs on checklists and email, delaying reporting while late tasks and unresolved blockers go unchased.
---
Pages:
1. Overview: November close, explicitly today Day 3; owner and due-day selectors; KPI cards for 7/25 done, 28% complete, 3 late and 1 blocked; stacked task-status bars by due day and a completion progress bar. Click a status to open its tasks; create a daily status note from the current view.
2. Close calendar: Day 1–5 columns with task cards showing ID, owner, due day, status and blocker badge; switch to a table with the same fields and filters for owner, day, late and blocked. A drawer has Details, Evidence and Reminders tabs. Owners update their own task status and evidence; blocker changes require a note. Due-day and owner changes require a reason. Preserve late as a derived flag on unfinished tasks past their due day; a future blocked task is not late. Click Chase to draft a reminder, never to mark a task done.
3. Daily brief: queue of owner reminders and CFO status notes with close day, linked tasks, author and approval status; edit recipient, subject and body, submit, open evidence, approve or reject. Approved items appear in an approved outbox, without sending email. A status note shows completion share, late owners and the insurance blocker.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Thomas Petit, CFO: approves or rejects daily communications; updates only his own tasks and their blocker notes.
- Julie Moreau, Senior Accountant: updates only her own tasks; drafts, edits and submits reminders and daily status notes.
- Karim Benali, Management Accountant: updates only his own tasks; drafts, edits and submits reminders and daily status notes.
- Paul Girard, Internal Audit: read-only throughout; exports the audit trail.

What gets approved: a close reminder or daily CFO status note, moving Draft → Submitted → Approved/Rejected.

AI feature: "Draft with AI" writes either an owner reminder from the selected late/blocked task or a daily CFO status note from the checklist; a person edits and submits the text.

Integrations (simulated): Xero (close checklist), Gmail (reminder drafts), Microsoft 365 (close evidence), Replit AI (close communications).

Before you finish, check the preview: Day 3 starts with 7 of 25 done and 28% completion; CL-06, CL-08 and CL-10 are the only late tasks; CL-16 is blocked, due Day 4, and not late; CL-16 retains the insurer-confirmation note; Anne Leroy remains owner of CL-04, CL-09, CL-14, CL-19 and CL-24; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Xero - accounting / November close checklist (today is Day 3).csv ===
task_id,task,owner,due,status,note
CL-01,Bank reconciliation – main account,Thomas Petit,Day 1,done,
CL-02,Bank reconciliation – fleet card,Julie Moreau,Day 1,done,
CL-03,Accruals – utilities,Karim Benali,Day 1,done,
CL-04,Accruals – subcontractors,Anne Leroy,Day 1,done,
CL-05,Payroll journal,Julie Moreau,Day 1,done,
CL-06,Fixed asset depreciation,Thomas Petit,Day 2,late,
CL-07,Prepayments review,Julie Moreau,Day 2,done,
CL-08,Intercompany recharges,Karim Benali,Day 2,late,
CL-09,AP cut-off,Anne Leroy,Day 2,done,
CL-10,AR ageing review,Julie Moreau,Day 2,late,
CL-11,VAT return prep,Thomas Petit,Day 3,not started,
CL-12,Inventory count – Lyon,Julie Moreau,Day 3,not started,
CL-13,Inventory count – Grenoble,Karim Benali,Day 3,not started,
CL-14,Revenue recognition – contracts,Anne Leroy,Day 3,not started,
CL-15,WIP valuation,Julie Moreau,Day 3,not started,
CL-16,Fleet insurance claim accrual,Thomas Petit,Day 4,blocked,Waiting for the insurer to confirm the van claim amount
CL-17,Cost centre variance commentary,Julie Moreau,Day 4,not started,
CL-18,Management pack draft,Karim Benali,Day 4,not started,
CL-19,Cash forecast update,Anne Leroy,Day 4,not started,
CL-20,Credit note review,Julie Moreau,Day 4,not started,
CL-21,Provision review,Thomas Petit,Day 5,not started,
CL-22,Expense claims cut-off,Julie Moreau,Day 5,not started,
CL-23,Capex review,Karim Benali,Day 5,not started,
CL-24,Board pack review,Anne Leroy,Day 5,not started,
CL-25,Close sign-off,Julie Moreau,Day 5,not started,
