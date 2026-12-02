APP_NAME: Self-Service Portal
PROBLEM: Customers call for simple status, booking and invoice requests, tying up agents for nearly 628 hours in October and delaying complex cases.
---
Pages:
1. Overview: month selector default October 2026; KPI cards for calls (10,050), in-scope calls (7,510), rounded addressable share (75%) and addressable handling hours (628); horizontal bars by call reason. Click a bar to filter the reasons table; an adoption slider (0–100%) recalculates calls and hours potentially freed, and Save scenario records its name and assumptions.
2. Customer desk: reference lookup with selectable records; tabs Technician status, Visit request and Invoice copy. Show technician, visit window and status; let a maker choose a new slot and save a change request, not alter the source booking. Invoice rows show reference, customer and copy availability with a working Download action. New faults, contract questions and complaints open an agent-handoff form with reason, reference and message; invoice disputes also go to an agent.
3. Help content: searchable table with question, topic, author, review status and review date; filters by topic and status. Detail drawer has Source facts, Article and History tabs; create an article, draft with AI, edit and submit. Three starting topics: technician status, moving a visit and downloading an invoice.
4. Review queue: help articles and visit-change requests with type, reference, author, requested window and status; filter by type or status; open details, approve or reject. Approval marks a request ready for agent processing; it never changes a customer booking or publishes an article.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Nadia Haddad, Customer Service Lead: approves or rejects articles and visit-change requests; saves adoption scenarios.
- Elise Bernard, Service Agent: looks up records, drafts and submits visit-change requests and agent handoffs; downloads invoice copies.
- Camille Laurent, Knowledge Editor: creates, edits and submits help articles; saves adoption scenarios.
- Paul Girard, Internal Auditor: read-only across demand, customer records and reviews; can download available copies and export the audit trail.

What gets approved: one help article or one requested visit change.

AI feature: "Draft help article" writes a short answer from the selected portal topic and its approved scope facts. The editor corrects the draft and submits it for review.

Integrations (simulated): HubSpot (call reasons and handoffs), Microsoft 365 (visit calendar), Xero (invoice copies), Replit AI (help drafting).

Before you finish, check the preview: all six call reasons total 10,050; the first three total 7,510 and 74.73%, displayed as 75% rounded; their handling time totals 37,687 minutes, shown as 628 hours rounded; 100% adoption cannot include the 1,650 new-fault calls; BK-2601 finds Nathan Picard and invoice INV-4471 downloads; every page opens; Paul Girard cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HubSpot - CRM and service / Call reasons October 2026.csv ===
call_reason,calls,avg_handle_minutes
Where is my technician?,4120,4.2
Book or move a visit,2210,6.5
Invoice copy or question,1180,5.1
New fault report,1650,7.8
Contract question,420,9.4
Complaint,470,11.2

=== HubSpot - CRM and service / Self-service portal - phase 1 scope.md ===
# Customer self-service portal: phase 1 scope
Phase 1 lets customers do three things without calling: see where their technician is, book or move a visit, and download invoice copies. New fault reports, contract questions and complaints stay with agents.

=== Portal working records ===
reference,customer,technician,visit_window,status,invoice,copy_available
BK-2601,Site Marchand,Nathan Picard,2026-11-30 09:00–11:00,Scheduled,INV-4471,yes
BK-2602,Site Berthier,Lucas Barbier,2026-12-01 14:00–16:00,Scheduled,INV-4472,yes
Selectable alternative windows: 2026-12-02 09:00–11:00; 2026-12-03 14:00–16:00. These are request preferences, not confirmed capacity. Invoice downloads contain the reference and customer, without adding unsupported amounts.
Initial articles: HC-01 Where is my technician?; HC-02 How do I move a visit?; HC-03 How do I download an invoice? All Draft, author Camille Laurent, review date 2026-11-27, body blank.
The 1,180 invoice calls combine copies and questions: treat their whole category as the addressable upper bound used in the 75% headline, not a guaranteed deflection rate.
