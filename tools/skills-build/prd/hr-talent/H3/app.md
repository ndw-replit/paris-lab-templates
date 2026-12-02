APP_NAME: Candidate Shortlister
PROBLEM: Recruiters cannot read applications quickly enough, consuming screening time and delaying interviews for qualified technicians.
---
Pages:
1. Overview: role selector default HVAC technician, Lyon; KPI cards for 40 applications, 9 meeting every must-have, 3 of those with BR clearance and approved decisions; funnel chart from received to must-have match to BR match. Click a stage to filter applications; open the review queue.
2. Applications: table with ID, candidate, years HVAC, F-gas category 1, licence B, BR clearance, location, must-have result and decision status; filters for each criterion, location and status. Drawer tabs: Evidence (source values), Assessment (criterion-by-criterion pass/fail and editable explanation), and Decision (Include, Hold or Exclude recommendation, reason, submit). English evidence is Not provided; location is not a must-have. No candidate is contacted or automatically rejected.
3. Shortlist review: board grouped by proposed Include, Hold and Exclude, with approval-status filter; drag a Draft card to change recommendation, edit its rationale, submit, approve or reject the decision. Comparison panel selects candidates side by side against the published criteria; export only approved Include decisions as the shortlist.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Lea Garnier, HR Director: approves or rejects candidate decisions and exports the approved shortlist.
- Amelie Laurent, Recruiter: drafts, edits and submits assessments and candidate recommendations for every application.
- Claire Fontaine, Field Operations Hiring Manager: adds job-evidence notes, drafts and submits candidate recommendations; compares candidates.
- Paul Girard, Internal Audit: read-only across applications, evidence and decisions; exports the audit trail.

What gets approved: one candidate shortlist decision with its criteria assessment, recommendation and rationale.

AI feature: "Assess application" drafts a criterion-by-criterion assessment and explanation from the job description and selected application. Recruiters edit it before submission; deterministic must-have checks remain visible, and age, gender, nationality and inferred traits are never scoring inputs.

Integrations (simulated): Workday (applications), Microsoft 365 (job description), Gmail (recruiter inbox), Replit AI (evidence-based assessment drafting).

Before you finish, check the preview: 40 applications produce exactly 9 must-have matches; matching IDs are APP-06, APP-11, APP-12, APP-18, APP-23, APP-24, APP-30, APP-35 and APP-36; only APP-06, APP-11 and APP-36 among those have BR clearance; APP-16 has BR but fails F-gas; English is Not provided for all candidates and is not scored as absent; every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HR - people / Job description - HVAC technician.md ===
HVAC technician, Lyon.
Must have: F-gas certificate category 1, 3+ years of commercial HVAC, driving licence B. Nice to have: electrical clearance (habilitation BR), English. Based in Lyon with a call-out rota.

=== HR - people / Applications - HVAC technician.csv ===
application_id,candidate,years_hvac,f_gas_cat1,licence_b,br_clearance,location
APP-01,Candidate 01,0,no,no,yes,Lyon
APP-02,Candidate 02,1,yes,yes,no,Grenoble
APP-03,Candidate 03,2,yes,yes,no,Annecy
APP-04,Candidate 04,4,no,yes,no,Saint-Etienne
APP-05,Candidate 05,6,yes,no,no,Lyon
APP-06,Candidate 06,9,yes,yes,yes,Grenoble
APP-07,Candidate 07,0,no,yes,no,Annecy
APP-08,Candidate 08,1,yes,yes,no,Saint-Etienne
APP-09,Candidate 09,2,yes,no,no,Lyon
APP-10,Candidate 10,4,no,yes,no,Grenoble
APP-11,Candidate 11,6,yes,yes,yes,Annecy
APP-12,Candidate 12,9,yes,yes,no,Saint-Etienne
APP-13,Candidate 13,0,no,no,no,Lyon
APP-14,Candidate 14,1,yes,yes,no,Grenoble
APP-15,Candidate 15,2,yes,yes,no,Annecy
APP-16,Candidate 16,4,no,yes,yes,Saint-Etienne
APP-17,Candidate 17,6,yes,no,no,Lyon
APP-18,Candidate 18,9,yes,yes,no,Grenoble
APP-19,Candidate 19,0,no,yes,no,Annecy
APP-20,Candidate 20,1,yes,yes,no,Saint-Etienne
APP-21,Candidate 21,2,yes,no,yes,Lyon
APP-22,Candidate 22,4,no,yes,no,Grenoble
APP-23,Candidate 23,6,yes,yes,no,Annecy
APP-24,Candidate 24,9,yes,yes,no,Saint-Etienne
APP-25,Candidate 25,0,no,no,no,Lyon
APP-26,Candidate 26,1,yes,yes,yes,Grenoble
APP-27,Candidate 27,2,yes,yes,no,Annecy
APP-28,Candidate 28,4,no,yes,no,Saint-Etienne
APP-29,Candidate 29,6,yes,no,no,Lyon
APP-30,Candidate 30,9,yes,yes,no,Grenoble
APP-31,Candidate 31,0,no,yes,yes,Annecy
APP-32,Candidate 32,1,yes,yes,no,Grenoble
APP-33,Candidate 33,2,yes,no,no,Lyon
APP-34,Candidate 34,4,no,yes,no,Grenoble
APP-35,Candidate 35,6,yes,yes,no,Annecy
APP-36,Candidate 36,9,yes,yes,yes,Saint-Etienne
APP-37,Candidate 37,0,no,no,no,Lyon
APP-38,Candidate 38,1,yes,yes,no,Grenoble
APP-39,Candidate 39,2,yes,yes,no,Annecy
APP-40,Candidate 40,4,no,yes,no,Saint-Etienne
