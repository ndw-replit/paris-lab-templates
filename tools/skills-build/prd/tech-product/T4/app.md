APP_NAME: Spreadsheet-to-App Factory
PROBLEM: Critical work runs on spreadsheets only one person understands, so one absence can stop rotas, supplier payments or compliance checks, and errors surface only after customers notice.
---
Pages:
1. Overview: department filter; KPI cards for 12 spreadsheets in use, 5 high risk, 7 with a single owner, 200 hours a month of manual upkeep, and 25 hours a month freed by 2 live apps; stacked bar of upkeep hours by department split into high, medium and low risk; click a segment to open the inventory filtered. A "Top risks" list shows the five highest scores with their next action. Change the high-risk threshold from the default 70 and see the counts update.
2. Spreadsheet inventory: table columns ID, spreadsheet, department, owner, backup owner, users, macros or links, errors (last 90 days), hours a month, risk score, risk band and status (Inventoried, Request drafted, Submitted, Approved for build, Live as app). Filters for department, risk band, single owner and status; export CSV. Drawer tabs Risk (score broken down by the five factors below), Structure (tabs, columns and macros), Issues (dated log with impact) and Usage (teams and how often). Edit backup owner, users, errors, hours and criticality; the score recalculates on save. "Start rebuild request" creates a Draft request linked to the spreadsheet.
3. Rebuild queue: requests ordered by risk score, then hours a month. Each request holds the source spreadsheet, the app spec (purpose, pages, roles, data fields, approval step, checks before the spreadsheet is retired), a named data owner and backup owner, and success measures (hours a month before → target, errors per quarter before → target). Draft → Submitted → Approved or Rejected; approval authorises the build, not go-live. An approved request can be marked live with a live date and measured hours after, which moves its spreadsheet to Live as app.
4. Hours freed: one row per live app with the spreadsheet it replaced, live date, hours a month before → after, hours freed, errors before → since go-live, users and owner; a bar chart of hours freed per month (actual) and the projection if every submitted or approved request meets its target. Makers update measured hours each month.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Risk score (0–100, shown factor by factor): no backup owner 30; macros or linked workbooks 20; more than 10 users 15; 3 or more errors in the last 90 days 15; feeds payroll, payments, compliance or customer commitments 20. High is 70 or more, medium 40–69, low under 40.

Roles:
- Sofia Rinaldi, IT & Digital Director: approves or rejects rebuild requests; changes the high-risk threshold; reads the inventory, queue and hours freed.
- Camille Roux, Product Manager: edits every inventory field including criticality; drafts app specs with AI; creates, edits and submits rebuild requests; marks approved requests live and records hours.
- Hugo Lefebvre, Planning Coordinator: edits users, errors, issues and hours (not criticality or backup owner); drafts app specs with AI; creates, edits and submits rebuild requests; records hours after go-live.
- Paul Girard, Internal Audit: read-only everywhere; can export the audit trail and the inventory CSV.

What gets approved: one rebuild request per spreadsheet containing the reviewed app spec, a named data owner and backup owner, and success measures for hours and errors.

AI feature: "Draft app spec" turns the spreadsheet's recorded structure, macros, users, issues and hours into a one-page app spec: purpose, three to five pages, roles, data fields, the approval step and the checks to pass before the spreadsheet is retired. A maker edits the spec before submitting the request for Sofia's approval.

Integrations (simulated): Microsoft 365 (SharePoint and OneDrive spreadsheet discovery), Microsoft Entra ID (owners and users), Jira (rebuild backlog), Replit AI (app-spec drafting).

Before you finish, check the preview: exactly 12 spreadsheets are in use, 5 high risk, 4 medium and 3 low; 7 have no backup owner; upkeep totals 200 hours a month; SS-01 Technician rota scores 100; raising the threshold to 90 leaves 1 high-risk spreadsheet; the 2 live apps show 25 hours a month freed (18 → 4 and 14 → 3); RB-02 shows Approved and RB-01 waits for Sofia Rinaldi; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== IT / Critical spreadsheet inventory.csv ===
id,spreadsheet,department,owner,backup_owner,users,macros_or_links,errors_90d,feeds_critical_process,hours_month,status
SS-01,Technician rota 2026.xlsm,Field Operations,Hugo Lefebvre,none,38,yes,4,yes (customer visits),32,Submitted
SS-02,Subcontractor invoice tracker.xlsm,Finance,Lucie Mercier,none,6,yes,3,yes (supplier payments),28,Approved for build
SS-03,Statutory inspections register.xlsx,Compliance,Sophie Garnier,none,22,yes (linked site workbooks),2,yes (legal inspections),22,Request drafted
SS-04,Contract renewal calendar.xlsx,Sales,Romain Gauthier,none,14,no,3,yes (customer contracts),14,Inventoried
SS-05,Overtime and on-call claims.xlsm,HR,Elodie Fabre,none,9,yes,5,yes (payroll),20,Inventoried
SS-06,Customer complaints log.xlsx,Customer Service,Nadia Haddad,none,16,no,1,no,18,Inventoried
SS-07,Training certificates.xlsx,HR,Elodie Fabre,none,5,no,0,yes (staff certification),10,Inventoried
SS-08,Supplier price list.xlsm,Procurement,Pauline Leroy,Marc Dubois,12,yes,3,no,14,Inventoried
SS-09,Monthly KPI pack.xlsx,Finance,Karim Benali,Lucie Mercier,7,yes (linked workbooks),2,yes (board reporting),24,Inventoried
SS-10,Meeting room and van bookings.xlsx,Office Administration,Chloe Perrin,Nadia Haddad,30,no,1,no,8,Inventoried
SS-11,Key safe register.xlsx,Field Operations,Hugo Lefebvre,Marc Dubois,8,no,0,yes (site access),4,Inventoried
SS-12,PPE issue log.xlsm,Health & Safety,Bastien Henry,Elodie Fabre,9,yes,1,no,6,Inventoried
Scores: SS-01 100; SS-02 85; SS-03 85; SS-04 80; SS-05 85; SS-06 45; SS-07 50; SS-08 50; SS-09 40; SS-10 15; SS-11 20; SS-12 20.

=== IT / Live apps from the October pilot ===
spreadsheet_replaced,app,owner,live_date,users,hours_before,hours_after,errors_90d_before,errors_since_live
Spare parts stock.xlsm (SS-13),Parts Stock,Marc Dubois,2026-10-12,24,18,4,4,0
Vehicle fleet mileage.xlsx (SS-14),Fleet Log,Yanis Roussel,2026-11-09,41,14,3,3,0
The two retired spreadsheets stay in the inventory with status Live as app and are excluded from the in-use counts. Pilot result: 25 of 32 hours a month freed (78%).

=== IT / Rebuild requests ===
RB-01,SS-01 Technician rota,"Rota Planner",Submitted by Hugo Lefebvre on 2026-11-25,backup owner Marc Dubois,target 32 → 8 hours a month and 4 → 0 errors a quarter,awaiting Sofia Rinaldi
RB-02,SS-02 Subcontractor invoice tracker,"Subcontractor Invoices",submitted by Camille Roux on 2026-11-18 and approved by Sofia Rinaldi on 2026-11-20,backup owner Karim Benali,target 28 → 7 hours a month and 3 → 0 errors a quarter,planned live 2026-12-18
RB-03,SS-03 Statutory inspections register,"Inspection Register",Draft by Camille Roux,no app spec yet,backup owner not named

=== IT / Structure of the three spreadsheets in the queue ===
SS-01 tabs Rota, Leave, Skills, Sites; columns technician, skill, site, date, shift, visit_ref; macros "CopyWeek" (copies last week's rota) and "Clash" (colours double bookings). The rota is emailed as a PDF every Friday. Issue 12–16 Oct 2026: the owner was on leave, the rota was not updated, 37 visits were rescheduled by phone and 6 were missed.
SS-02 tabs Invoices, PO match, Paid; columns supplier, invoice_no, po_no, amount_eur, approver, due_date; macro "Match" looks up PO numbers in a weekly ERP export. Issue Oct 2026: one invoice paid twice (EUR 4,800, recovered).
SS-03 one tab per site (Lyon, Grenoble, Annecy, Saint-Etienne) plus a linked Summary; columns asset, inspection_type (fire alarm, lift, gas, electrical), last_done, due_date, contractor, certificate_link. Issue Sep 2026: a lift inspection at Grenoble was found overdue by 9 days.
For the other spreadsheets, invent tabs, columns and issues that match their counts above.
