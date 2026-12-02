APP_NAME: Visit Scheduler
PROBLEM: Phone-tag booking delays service visits and hides skill or area gaps, leaving three of twenty requests without suitable technician cover.
---
Pages:
1. Overview: week selector default 23–27 Nov 2026; KPI cards for requests (20), skill-and-area matches (17), coverage gaps (3) and approved booking proposals; stacked bars of matched versus gap requests by area. Click Lyon or Annecy to filter requests; Run matching recalculates suggestions without confirming visits.
2. Requests: table with ID, site, area, skill, preferred slot, suggested technician, match reason and proposal status; filters by area, skill, gap and status. Drawer tabs: Request, Match and Communication; choose a candidate, record a gap fix, edit a proposed time and submit a booking proposal. Show VR-07 and VR-14 as missing lift skills and VR-18 as no electrician in Annecy; never silently widen the area.
3. Schedule and gaps: Monday–Friday AM/PM board with request cards and technician lanes; select a card to edit its proposed sequence and time. AM/PM is a preference window, not one exclusive appointment: multiple same-window jobs are tentative until durations and travel are confirmed. Gap panel records proposed lift subcontractor cover or Annecy electrical cover; reminder queue shows booking, planned day-before date and message, with an editable draft and Prepare reminder action.
4. Booking approvals: queue with request, technician or cover proposal, proposed slot, gap reason, maker and status; filter by gap or status; inspect matching evidence, approve or reject. Approval readies a proposal for customer confirmation; it neither books a subcontractor nor sends a reminder. Reference operations requests in a related-record drawer without treating them as approved spend.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Claire Fontaine, Field Operations Lead: approves or rejects booking and gap-cover proposals; records manager review of cover.
- Camille Laurent, Service Scheduler: runs matching, edits and submits booking proposals, sequences visits and prepares reminder drafts.
- Hugo Lambert, Procurement Coordinator: drafts, edits and submits gap-cover proposals; links relevant operations requests without placing orders.
- Paul Girard, Internal Auditor: read-only across requests, schedule and cover proposals; exports the audit trail.

What gets approved: one visit booking proposal, including its proposed gap cover where internal matching fails.

AI feature: "Draft gap resolution" writes an editable cover request and customer-update draft from the unmatched visit, technician skills and area. The maker checks feasibility and submits the combined proposal to the field lead.

Integrations (simulated): HubSpot (visit requests), Microsoft 365 (technician calendar), SAP (cover requests), Gmail (reminder handoff), Replit AI (gap-resolution drafting).

Before you finish, check the preview: all 20 visits appear and 17 match by skill and area only; exactly VR-07, VR-14 and VR-18 remain gaps; Nathan Picard covers Lyon HVAC and Lucas Barbier covers Annecy HVAC; Jade Gauthier in Grenoble cannot automatically cover VR-18; same-window matches remain tentative rather than claiming confirmed capacity; every page opens; Paul Girard cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HubSpot - CRM and service / Visit requests this week.csv ===
request_id,site,area,skill_needed,preferred_slot
VR-01,Site Marchand,Lyon,HVAC,Mon AM
VR-02,Site Berthier,Annecy,HVAC,Tue PM
VR-03,Site Roussel,Lyon,HVAC,Wed AM
VR-04,Site Delorme,Annecy,HVAC,Thu PM
VR-05,Site Vasseur,Lyon,HVAC,Fri AM
VR-06,Site Morin,Annecy,HVAC,Mon AM
VR-07,Site Carpentier,Lyon,lift,Tue PM
VR-08,Site Lemaire,Annecy,HVAC,Wed AM
VR-09,Site Perrin,Lyon,HVAC,Thu PM
VR-10,Site Gauthier,Annecy,HVAC,Fri AM
VR-11,Site Renard,Lyon,HVAC,Mon AM
VR-12,Site Fleury,Annecy,HVAC,Tue PM
VR-13,Site Brun,Lyon,HVAC,Wed AM
VR-14,Site Colin,Annecy,lift,Thu PM
VR-15,Site Arnaud,Lyon,HVAC,Fri AM
VR-16,Site Lacroix,Annecy,HVAC,Mon AM
VR-17,Site Barbier,Lyon,HVAC,Tue PM
VR-18,Site Leclerc,Annecy,electrical,Wed AM
VR-19,Site Picard,Lyon,HVAC,Thu PM
VR-20,Site Hubert,Annecy,HVAC,Fri AM

=== Operations / Technicians.csv ===
tech_id,name,area,skills
TECH-1,Nathan Picard,Lyon,HVAC
TECH-2,Ines Benoit,Lyon,electrical
TECH-3,Theo Roussel,Lyon,plumbing
TECH-4,Jade Gauthier,Grenoble,HVAC;electrical
TECH-5,Lucas Barbier,Annecy,HVAC
TECH-6,Lea Royer,Annecy,plumbing
TECH-7,Gabriel Marchand,Saint-Etienne,electrical;plumbing
TECH-8,Alice Lemaire,Saint-Etienne,HVAC

=== Operations / Operations requests inbox.csv ===
request_id,type,amount_eur,safety_related,site,status
RQ-701,Subcontractor booking,450,no,Grenoble,open
RQ-704,Overtime request,2600,no,Lyon,open
RQ-707,Subcontractor booking,450,no,Saint-Etienne,open
RQ-710,Overtime request,2600,no,Annecy,open

=== Planning conventions ===
Mon–Fri refers to 23–27 Nov 2026; AM 09:00–12:00, PM 14:00–17:00. Past slots show retrospective planning, never an outgoing reminder. No durations or travel times are supplied, so matching establishes skill and area eligibility only. Future reminder dates follow an edited proposed date minus one day. All proposals start Draft; communication drafts start blank. Operations rows are reference context, not evidence that any of the three gap visits has funded cover.
