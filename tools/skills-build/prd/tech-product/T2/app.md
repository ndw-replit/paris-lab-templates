APP_NAME: Figma-to-Flow
PROBLEM: Booking designs stay static in Figma, so missing interaction states are found late and usability research waits for engineering time.
---
Pages:
1. Overview: release selector; KPI cards for 4 designed screens, 4 missing-state groups, resolved groups and approved research packs; horizontal bar chart of open gaps by group; click a group to assign an owner or change severity.
2. Booking flow: four-step journey with searchable site list, category/description and up to 3 photos, morning/afternoon slots over the next 10 working days, then reference, technician and Add to calendar. Save a booking; drawer tabs Details and Tracking; cancel with a reason or move to an available slot. Exercise required-field errors, unavailable slots and attachment failures; correct inputs and retry.
3. Readiness checklist: table columns screen, gap group, severity, owner, Open/In progress/Resolved and evidence; filters for screen, group and status. Edit error copy and evidence; toggle large text and high contrast; record keyboard focus, labels and contrast checks per screen. Reopen failed checks.
4. Research pack: builder with 6 participant slots and 3 editable tasks: book, reschedule/cancel, track. Capture task success, notes and linked gaps; tabs Script and Results. Save and submit the pack; queue columns version, author, date and approval status; selected pack supports approve or reject.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Sofia Rinaldi, IT & Digital Director: approves or rejects research packs; reads flows, checks and results.
- Elise Bernard, Product Designer: edits the booking flow, gap evidence and accessibility checks; drafts and submits research packs.
- Julien Perrin, User Researcher: edits participant slots, tasks and results; creates or updates bookings; drafts and submits research packs.
- Paul Girard, Internal Audit: read-only everywhere; can export the audit trail.

What gets approved: one research pack containing the flow version, readiness checklist and three-task script.

AI feature: "Draft research script" writes three tasks and success criteria from the brief and recorded gaps. The researcher edits the script before submitting the pack for approval.

Integrations (simulated): Figma (design brief), Jira (gap tracking), Microsoft 365 (research calendar), Replit AI (research-script drafting).

Before you finish, check the preview: the flow has exactly 4 screens; a fourth photo is rejected without losing the first 3; slots span the next 10 working days with morning/afternoon choices; error states, cancellation/moving, tracking and accessibility appear as 4 gap groups; the research pack has 6 participant slots and 3 tasks; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Product / Design brief - booking flow.md ===
# Design brief: Kestrel Fix booking flow
Screen 1 Choose site: list of the manager's buildings with search.
Screen 2 Describe the problem: category, free text, up to 3 photos.
Screen 3 Pick a slot: next 10 working days, morning or afternoon.
Screen 4 Confirmation: reference number, technician name, add to calendar.
Brand in the design file: teal #0F5257, amber #F2A541, rounded cards, Inter font.
Not designed yet: error states, cancelling or moving a booking, tracking the technician, accessibility notes.

=== Research / Booking records and plan ===
site,reference,category,technician,slot,status
Lycee Montclair,BKG-201,Heating,Luc Faure,2026-11-30 morning,Scheduled
Clinique Serenval,BKG-202,Electrical,Emma Laurent,2026-11-30 afternoon,On the way
Parc Lumen,BKG-203,Plumbing,Luc Faure,2026-12-01 morning,Received
Initial checklist: all four missing-state groups Open; no research pack approved. Research plan: 6 building managers, 3 tasks.
