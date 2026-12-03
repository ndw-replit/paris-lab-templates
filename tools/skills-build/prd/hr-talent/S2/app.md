APP_NAME: Skills Gap Tracker
PROBLEM: When a crew is staffed for new work, each person's gap against the role's requirements is tracked by hand, so leaders can't see early who will be ready for mobilization, or whether a course or supervised field experience will close each gap.
---
Context: SLB topic "Skills and learning: identifying the gap between requirements and current capability, and whether training or experience closes it." Twelve people are joining the Saudi Arabia land drilling crew for a 2027 ramp-up: four Directional Drillers (DD), four MWD/LWD Engineers (MWD) and four Field Specialists (FS). Their readiness plan starts on Monday 4 Jan 2027, the crew mobilizes on 1 Apr 2027, and the planning horizon ends on 30 Jun 2027. Every number below is invented for the session; none is an SLB figure. The header shows "Illustrative figures" next to the app name. Brand from the /paris-slb config; square corners suit SLB's style. English and French like the other templates.

Pages:
1. Cohort: KPI cards: Ready for mobilization (x of 12), Ready by 30 Jun, Not ready by 30 Jun, Training spend, and Gaps split into Training / Experience / Training + experience. Timeline chart: one row per person, a training bar (weeks) followed by a supervised-experience bar (months), with vertical lines at 1 Apr 2027 (mobilization) and 30 Jun 2027. Table: name, role, joining from, gaps, course days, training cost, experience months, ready date, status chip; filters for role, joining from and status. Row drawer (person): competency matrix (competency, type, required, current, gap, closed by Training / Experience / Training + experience, and the action: course name with days and cost, or N supervised jobs ≈ M months), the person's timeline and ready date, and the rule behind each line in words.
2. Requirements: one tab per role: competency, type (certification, skill level or experience count), required, course days, course cost, levels a course closes, supervised jobs per level, and the crew's supervised job rate per month. Read-only.
3. Readiness plans: approval queue with one plan per role group (DD, MWD, FS) showing people, ready dates, statuses and training spend. Open a plan: Draft with AI, edit, Submit, Approve or Reject with a comment.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Rules (exact):
- Certification gap (current 0, required 1): closed by Training; the course adds its days and cost.
- Skill gap (levels): if the skill has a course, the course closes 1 level and adds its days and cost; every remaining level needs the skill's supervised jobs per level. A skill without a course is closed only by supervised jobs.
- Experience gap: supervised jobs needed = required − current.
- Months for each supervised-jobs line = jobs ÷ the role's job rate per month (DD 4, MWD 5, FS 8). Supervised lines run in parallel after training, so experience months = the largest line.
- Courses run back to back before field experience: training weeks = round up (total course days ÷ 5).
- Ready date = 4 Jan 2027 + training weeks × 7 days + round up (experience months × 30.4) days, rounding to 6 decimals before rounding up.
- Status: Ready for mobilization if the ready date is on or before 1 Apr 2027; Ready by 30 Jun if on or before 30 Jun 2027; otherwise Not ready by 30 Jun.
- Each gap is labelled Training (courses alone close it), Experience (supervised jobs alone) or Training + experience (a course, then supervised jobs).

Roles:
- Claire Dubois, Learning & Competency Manager: approves or rejects readiness plans and their training spend; sees everyone.
- Hamza Qureshi, Training Coordinator: drafts, edits and submits plans for all three role groups.
- Majed Al-Shammari, Drilling Superintendent Saudi Arabia: drafts, edits and submits the DD and MWD plans only.
- Helena Berg, People Productivity Manager: read-only; exports the audit trail.
Approval: Draft → Submitted → Approved / Rejected; the maker or last editor cannot approve.

What gets approved: one readiness plan per role group: each person's courses, supervised jobs, ready date and status, and the group's training spend.

Seeded records: FS plan Approved (drafted by Hamza, approved by Claire); DD plan Submitted by Majed; MWD plan Draft by Majed. Seeded note texts must quote the figures in the checks below.

AI feature: "Draft readiness note" writes at most 120 words for a person or a plan from values the app has already computed: which gaps courses close (names, days, cost), which need supervised jobs (count, months), the ready date against the 1 Apr 2027 mobilization, and the single line that sets the date. The model does no arithmetic.

Integrations (simulated): Learning management system (courses and completions), Competency records (levels and sign-offs), HR system (cohort and joining dates), Replit AI (readiness notes).

Before you finish, check the preview:
- KPI cards: 10 Ready for mobilization, 1 Ready by 30 Jun, 1 Not ready by 30 Jun; training spend $48,600; 45 gaps = 28 Training, 11 Experience, 6 Training + experience.
- Per person, course days / training weeks / training cost / experience months → ready date:
  Omar Al-Harbi 2 / 1 / $600 / 0.5 → 27 Jan 2027
  Lucía Fernández 13 / 3 / $7,450 / 0 → 25 Jan 2027
  Faisal Al-Qahtani 18 / 4 / $9,850 / 6.0 → 3 Aug 2027, Not ready by 30 Jun (rotary steerable 0 → 3 needs 24 supervised jobs)
  Daniel Okafor 2 / 1 / $600 / 2.0 → 13 Mar 2027
  Aisha Rahman 2 / 1 / $600 / 0 → 11 Jan 2027
  Mateus Silva 11 / 3 / $6,150 / 1.2 → 3 Mar 2027
  Noura Al-Dossary 14 / 3 / $7,350 / 2.4 → 8 Apr 2027, Ready by 30 Jun (real-time QC 0 → 2 needs 12 supervised jobs)
  Ivan Petrov 5 / 1 / $1,800 / 0 → 11 Jan 2027
  Khalid Al-Mutairi 14 / 3 / $4,650 / 1.875 → 23 Mar 2027
  Grace Mensah 4 / 1 / $1,000 / 0 → 11 Jan 2027
  Tariq Hassan 11 / 3 / $3,900 / 1.25 → 4 Mar 2027
  Yusuf Al-Ghamdi 14 / 3 / $4,650 / 1.875 → 23 Mar 2027
- Every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own plan. Fix anything that does not match.

=== Learning / Competency requirements.csv ===
role,code,competency,type,required,course_days,course_cost_usd,course_closes_levels,supervised_jobs_per_level
DD,H2S,H2S safety,certification,1,1,350,,
DD,IND,Saudi Arabia site induction,certification,1,2,600,,
DD,IWCF,IWCF well control,certification,1,5,2400,,
DD,DIRPLAN,Directional well planning,skill,3,10,6500,1,8
DD,RSS,Rotary steerable operation,skill,3,,,0,8
DD,RUNS,Runs as lead directional driller,experience,6,,,,
MWD,H2S,H2S safety,certification,1,1,350,,
MWD,IND,Saudi Arabia site induction,certification,1,2,600,,
MWD,RAD,Radiation safety,certification,1,3,1200,,
MWD,TOOL,MWD/LWD tool operation,skill,3,8,5200,1,8
MWD,RTQC,Real-time data quality control,skill,2,,,0,6
MWD,JOBS,Jobs as lead MWD/LWD engineer,experience,10,,,,
FS,H2S,H2S safety,certification,1,1,350,,
FS,IND,Saudi Arabia site induction,certification,1,2,600,,
FS,DRIVE,Desert driving,certification,1,2,400,,
FS,RIGUP,Rig-up and pressure testing,skill,2,5,1800,1,10
FS,PUMP,Pumping operations,skill,2,4,1500,1,10
FS,JOBS,Field jobs completed,experience,15,,,,

=== Learning / Supervised job rate.csv ===
role,supervised_jobs_per_month
DD,4
MWD,5
FS,8

=== HR / Cohort DD.csv ===
name,joining_from,H2S,IND,IWCF,DIRPLAN,RSS,RUNS
Omar Al-Harbi,Internal transfer (UAE),1,0,1,3,3,4
Lucía Fernández,Internal transfer (Argentina),0,0,1,2,3,6
Faisal Al-Qahtani,Graduate hire,0,0,0,1,0,0
Daniel Okafor,Experienced hire,1,0,1,3,2,3

=== HR / Cohort MWD.csv ===
name,joining_from,H2S,IND,RAD,TOOL,RTQC,JOBS
Aisha Rahman,Internal transfer (Malaysia),1,0,1,3,2,14
Mateus Silva,Internal transfer (Brazil),0,0,1,2,1,10
Noura Al-Dossary,Graduate hire,0,0,0,1,0,0
Ivan Petrov,Experienced hire,1,0,0,3,3,40

=== HR / Cohort FS.csv ===
name,joining_from,H2S,IND,DRIVE,RIGUP,PUMP,JOBS
Khalid Al-Mutairi,Graduate hire,0,0,0,0,1,0
Grace Mensah,Internal transfer (US Permian),1,0,0,2,2,30
Tariq Hassan,Experienced hire,1,0,1,1,0,5
Yusuf Al-Ghamdi,Graduate hire,0,0,0,0,0,0
