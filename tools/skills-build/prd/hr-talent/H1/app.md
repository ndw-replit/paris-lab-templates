APP_NAME: Onboarding Hub
PROBLEM: New hires spend week one chasing information, delaying productive work and leaving buddy and safety gaps unresolved before arrival.
---
Pages:
1. Overview: December 2026 selector and site filter; KPI cards for 12 starters, 2 missing buddies, 2 safety courses not started and 8 without either gap; stacked bar chart of ready vs gaps by site; click a segment to filter the starters and open a manager reminder.
2. Starters: table with hire ID, name, role, site, start date, manager, buddy, safety training, checklist progress and plan status; filter by site, manager, start date and gap. Row drawer tabs: Checklist (assign buddy, record proposed safety date, tick induction tasks), Handbook (search sections and Ask), and Readiness plan (edit manager reminder, submit). Keep source hire records separate from proposed changes; approved plans do not overwrite HR records.
3. First-week planner: calendar grouped by start date, with buddy introductions, safety bookings and induction tasks; move proposed tasks, set owner and due date, save to a starter's plan. Queue beneath it shows starter, author, due date, readiness gaps and approval status; open, approve or reject a plan.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Lea Garnier, HR Director: approves or rejects readiness plans and handbook answers; views all starters and planner tasks.
- Amelie Laurent, Onboarding Coordinator: drafts, edits and submits plans and handbook answers for all starters; assigns proposed buddies and planner tasks.
- Zoe Chauvin, Lyon Team Manager: drafts, edits and submits plans only for NH-01; asks handbook questions and submits edited answers.
- Paul Girard, Internal Audit: read-only across starters, planner and answers; exports the audit trail.

What gets approved: a starter readiness plan, including its manager reminder, or a handbook answer draft.

AI feature: "Ask handbook" drafts an answer using only the handbook extract, citing its named section. The coordinator edits the answer and submits it for HR approval before attaching it to a readiness plan.

Integrations (simulated): Workday (starter records), Microsoft 365 (induction calendar), Gmail (manager reminders), Replit AI (cited handbook answers).

Before you finish, check the preview: all 12 December starters appear, with 4 on each start date; only Chloe Barbier and Adam Rolland lack buddies; only Emma Marchand and Sarah Brun have safety training not started; the overview shows 8 without either gap and 4 with gaps; handbook training budget is EUR 1,200 and remote work allows office roles up to 2 days a week; every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HR - people / New hires December 2026.csv ===
hire_id,name,role,site,start_date,manager,buddy,safety_training
NH-01,Camille Roussel,HVAC technician,Lyon,2026-12-01,Zoe Chauvin,Sarah Colin,done
NH-02,Louis Gauthier,Electrician,Grenoble,2026-12-08,Arthur Paris,Nathan Jacquet,done
NH-03,Chloe Barbier,Site supervisor,Annecy,2026-12-15,Mila Carpentier,,done
NH-04,Hugo Royer,Customer service agent,Saint-Etienne,2026-12-01,Paul Colin,Theo Vasseur,done
NH-05,Emma Marchand,HVAC technician,Lyon,2026-12-08,Eva Jacquet,Jade Fleury,not started
NH-06,Jules Lemaire,Electrician,Grenoble,2026-12-15,Noah Marchal,Lucas Picard,done
NH-07,Lina Arnaud,Site supervisor,Annecy,2026-12-01,Lou Vasseur,Lea Benoit,done
NH-08,Adam Rolland,Customer service agent,Saint-Etienne,2026-12-08,Ethan Fleury,,done
NH-09,Manon Leroux,HVAC technician,Lyon,2026-12-15,Rose Picard,Alice Gauthier,done
NH-10,Leo Morin,Electrician,Grenoble,2026-12-01,Tom Benoit,Raphael Barbier,done
NH-11,Sarah Brun,Site supervisor,Annecy,2026-12-08,Camille Delorme,Zoe Royer,not started
NH-12,Nathan Hubert,Customer service agent,Saint-Etienne,2026-12-15,Louis Renard,Arthur Marchand,done

=== HR - people / Training records.csv ===
employee,course,completed,expires
Noah Paris,Working at height,2024-09-10,2026-12-05
Chloe Hubert,Electrical clearance BR,2024-03-10,2026-12-12
Leo Perrin,F-gas renewal,2024-06-10,2026-12-19

=== HR - people / Employee handbook (extract).md ===
Annual leave: 25 days plus RTT; request 2 weeks ahead; the manager approves.
Work certificate (attestation employeur): HR issues it within 3 working days; no approval needed.
Payslips: in the HR portal; HR answers payslip questions within 2 working days; no approval needed.
Remote work: not available for field roles; office roles up to 2 days a week with manager approval.
Training budget: EUR 1,200 per person per year; above that needs HR director approval.

=== Onboarding checklist templates ===
All roles: buddy introduction, safety training, handbook review and manager welcome. Field roles also require equipment handover; customer service agents require service-desk induction. Buddy and safety tasks inherit the starter data; other tasks begin Not started, with no due date or owner. Plans begin Draft. Training records above are existing employees, not evidence of starter safety completion.
