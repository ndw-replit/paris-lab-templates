APP_NAME: Prototype Studio
PROBLEM: Product ideas wait months before anyone can click through them, leaving building managers chasing arrivals and booking repairs by phone.
---
Pages:
1. Overview: site-type filter; KPI cards for 25 comments, top-three themes, linked backlog items and approved briefs; horizontal bar chart of feedback themes; click a bar to open its comments and change its backlog priority.
2. Feedback board: cards grouped by theme, ranked by comment count; filters for site type, satisfaction and linked/unlinked; table columns ID, comment, satisfaction, theme and backlog item. Drawer tabs Evidence and User story; edit theme, priority, owner and acceptance criteria; create a story from selected comments.
3. Booking journey: three-step Kestrel Fix flow: report a problem with category, description and photo attachment; select a morning/afternoon slot; track the assigned technician through Received, Scheduled, On the way and Completed. Back/Next preserves inputs; save a booking and advance its status from the tracking drawer.
4. Product brief: editable goal, top-three stories, scope, pilot sites, duration and success measure; link stories from the board; Save draft and Submit. Queue columns brief, author, version and approval status; detail tabs Brief and Evidence; approve or reject from the selected brief.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Sofia Rinaldi, IT & Digital Director: approves or rejects product briefs; reads feedback and booking journeys.
- Camille Roux, Product Manager: creates, edits and submits briefs; manages themes, stories and pilot scope; creates and updates bookings.
- Nadia Haddad, Customer Service Lead: classifies feedback, edits stories and bookings; drafts and submits briefs.
- Paul Girard, Internal Audit: read-only everywhere; can export the audit trail.

What gets approved: one versioned product brief for the Kestrel Fix pilot.

AI feature: "Draft product brief" turns selected feedback themes and linked stories into a one-page pilot brief with acceptance criteria. A maker edits the brief and submits it for Sofia's approval.

Integrations (simulated): Figma (journey designs), Jira (backlog), HubSpot (manager feedback), Microsoft 365 (pilot brief), Replit AI (brief drafting).

Before you finish, check the preview: all 25 comments are present; arrival visibility has 7 comments, receipt confirmation 5 and phone booking 4; the journey has 3 steps and retains an attached photo; the brief proposes 5 pilot sites for 2 weeks and halving phone bookings; every page opens; Paul Girard cannot edit, submit or approve; a maker cannot approve their own item. Fix anything that does not match.

=== Product / Building manager feedback survey.csv ===
id,site_type,comment,satisfaction_1_to_5
FB-21,office,I cannot see the repair history for each of my buildings – again this month,2
FB-11,station,I never know whether my repair request was received (school site),1
FB-01,office,I call three times before anyone tells me when the technician will arrive,2
FB-23,station,I would like to choose the time slot myself – again this month,1
FB-13,office,Booking a visit by phone takes ten minutes or more,2
FB-02,hospital,I call three times before anyone tells me when the technician will arrive – again this month,3
FB-15,station,"Booking a visit by phone takes ten minutes or more, which is frustrating",1
FB-17,office,Let me attach photos so the technician brings the right part,2
FB-20,school,I cannot see the repair history for each of my buildings,2
FB-04,school,I call three times before anyone tells me when the technician will arrive (school site),2
FB-19,station,"Let me attach photos so the technician brings the right part, which is frustrating",1
FB-03,station,"I call three times before anyone tells me when the technician will arrive, which is frustrating",1
FB-05,office,I call three times before anyone tells me when the technician will arrive (office site),2
FB-22,hospital,I would like to choose the time slot myself,3
FB-08,school,I never know whether my repair request was received,2
FB-25,office,Invoices arrive weeks after the repair – again this month,2
FB-10,hospital,"I never know whether my repair request was received, which is frustrating",3
FB-14,hospital,Booking a visit by phone takes ten minutes or more – again this month,3
FB-18,hospital,Let me attach photos so the technician brings the right part – again this month,3
FB-16,school,Booking a visit by phone takes ten minutes or more (school site),2
FB-24,school,Invoices arrive weeks after the repair,2
FB-09,office,I never know whether my repair request was received – again this month,2
FB-06,hospital,"I call three times before anyone tells me when the technician will arrive, please fix this",3
FB-12,school,I never know whether my repair request was received (office site),2
FB-07,station,I call three times before anyone tells me when the technician will arrive for urgent jobs,1

=== Product / Product idea - Kestrel Fix.md ===
# Product idea: Kestrel Fix
A self-service app where building managers book repairs, attach photos, pick a slot and track the technician. Goal: cut phone bookings by half. Owner: product team. Status: idea, no prototype yet.
