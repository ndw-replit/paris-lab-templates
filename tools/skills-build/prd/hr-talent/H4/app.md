APP_NAME: Training & Certification Tracker
PROBLEM: Training and certifications expire unnoticed, putting qualified staffing and service continuity at risk when renewals are booked too late.
---
Pages:
1. Overview: as-of date default 27 November 2026 and expiry-window selector 30/60/90 days; KPI cards for tracked records, 9 December expiries, 2 F-gas renewals, 1 BR clearance and approved renewal plans; bar chart of December expiries by course and weekly expiry histogram. Click a bar to filter the register; open the earliest renewal.
2. Certification register: table with employee, course, completion date, expiry, days remaining, alert status, planning owner and renewal status; filters for course, expiry month, 60-day alerts and owner. Drawer tabs: Evidence (read-only training record), Requirements (skills-to-course policy), and Renewal (proposed course date, provider, owner, notes, submit). Show missing employee-to-technician links explicitly; never join different names or claim technician coverage from unmatched records.
3. Renewal planner: calendar of expiries and proposed course dates; add or move a proposed booking, choose a planning owner and save. Queue columns: employee, course, expiry, proposed date, owner and approval status; approve or reject. Show clashes and dates after expiry; approval means permission to arrange a booking, not course completion. Team filter includes Unassigned until a manager is recorded.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Lea Garnier, HR Director: approves or rejects renewal plans; views all certification evidence and requirements.
- Amelie Laurent, Training Coordinator: drafts, edits and submits renewal plans; assigns planning owners and proposed course dates.
- Claire Fontaine, Field Operations Director: drafts, edits and submits operational renewal plans and planning-owner assignments; reviews skills requirements.
- Paul Girard, Internal Audit: read-only across register, requirements and planner; exports the audit trail.

What gets approved: one renewal plan per employee and expiring course.

AI feature: "Draft renewal brief" proposes a short manager briefing from the selected expiry, course and proposed booking, identifying missing evidence. The coordinator edits and submits it with the renewal plan.

Integrations (simulated): Workday (training records), Microsoft 365 (course calendar), SAP (technician skills), Replit AI (renewal brief drafting).

Before you finish, check the preview: December has exactly 9 expiries, including 4 Working at height, 2 F-gas, 2 First aid and 1 BR; earliest expiry is 5 December for Noah Paris, Paul Barbier and Hugo Leroux; Chloe Hubert expires 12 December and Leo Perrin 19 December; all 9 trigger the 60-day alert on 27 November, while Zoe Masson does not; none of the 8 technician names matches a retained training record, so coverage is Unknown rather than compliant; every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HR - people / Training records.csv ===
employee,course,completed,expires
Zoe Masson,Electrical clearance BR,2024-03-10,2027-03-10
Noah Paris,Working at height,2024-09-10,2026-12-05
Chloe Hubert,Electrical clearance BR,2024-03-10,2026-12-12
Leo Perrin,F-gas renewal,2024-06-10,2026-12-19
Gabriel Vasseur,F-gas renewal,2024-03-10,2026-12-26
Paul Barbier,Working at height,2024-06-10,2026-12-05
Louis Colin,Working at height,2024-09-10,2026-12-12
Alice Brun,First aid,2024-06-10,2026-12-19
Lou Perrin,First aid,2024-03-10,2026-12-26
Hugo Leroux,Working at height,2024-06-10,2026-12-05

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

=== Renewal planning rules ===
Retained register: all December expiries plus Zoe Masson as a later-expiry comparison; label KPI totals Tracked records, not company totals. HVAC work requires F-gas; electrical work requires BR. Height and first-aid requirements depend on assigned duties, which are not provided. Do not infer plumbing requirements. Planning owners and proposed dates begin Unassigned; plans begin Draft. Training evidence stays unchanged.
