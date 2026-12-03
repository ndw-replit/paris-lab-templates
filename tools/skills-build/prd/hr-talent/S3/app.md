APP_NAME: Internal Talent Match
PROBLEM: When new work opens field roles, hiring or training is the easy default, because there's no quick view of who elsewhere in the company could move to the role, or be shared for a period, in time for the start date.
---
Context: SLB topic "Talent deployment: redeploying or sharing existing people rather than automatically hiring or training." Eight roles open in 2027: six for the Saudi Arabia ramp-up, one in Argentina and one in Brazil offshore. Sixteen employees in other countries are coming free as rigs finish their campaigns, or can be shared for a window. For each role, in start-date order, the app proposes Redeploy, then Share, then Train & redeploy, and Hire only when nobody fits. Every person and number below is invented for the session; none is SLB data. The header shows "Illustrative figures" next to the app name. Brand from the /paris-slb config; square corners suit SLB's style. English and French like the other templates. Short labels: DD = Directional Driller, MWD/LWD = MWD/LWD Engineer, Fluids = Drilling Fluids Engineer, Maintenance = Maintenance Technician. Certifications: IWCF = well control, H2S = H2S safety, RAD = radiation safety, BOSIET = offshore safety and survival.

Pages:
1. Deployment plan: KPI cards: Open roles, Filled internally (split into Redeploy / Share / Train & redeploy), External hires, Hires avoided, Hiring cost avoided. Donut of decisions. Table of roles in processing order: ID, role, level, location, start, decision chip, person, score and a note (for example "Share ends 31 May 2027: backfill needed from 1 Jun 2027" or "Needs Level 2 sign-off before the start"). Row drawer (role): ranked eligible candidates with a score breakdown bar (skill, timing, coverage, certifications, mobility, rotation, language) and a Qualified / Gap label, then everyone excluded, each with the reason.
2. People: the 16 employees: name, role, level, home country, availability (Permanent move from a date, or Share window from–until), certifications, languages, mobility, preferred rotation and status (Matched to R-0x, or Available). Filters for role, country and status. Row drawer: the roles this person was considered for, with the score or the exclusion reason.
3. Proposals: approval queue with one proposal per role: decision, person or hire request, author, status. Open a proposal: Draft with AI, edit, Submit, Approve or Reject with a comment.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Matching rules (exact):
- Eligible: same role; level at least the required level minus 1; Home-based people only for roles in their home country (Rotator and Will relocate: any country); available no later than 60 days after the start; a share window must run at least 30 days past the start (share_until − start ≥ 30 days); not already matched to an earlier role.
- Score (max 100): skill 40 if level ≥ required, 20 if one level below; timing 20 if available by the start, 10 if up to 30 days late, 5 if up to 60 days late; coverage 10 for a permanent move, 5 for a share window; certifications 15 minus 5 per missing required certification (minimum 0); mobility 5 for every eligible person; rotation 5 if the preferred rotation is Any or equals the role's rotation; language 5 if the role needs none or the person speaks it.
- Qualified = level ≥ required and no missing certifications.
- Decision for each role: Redeploy (best qualified permanent move); else Share (best qualified share window); else Train & redeploy (best permanent move who is one level below or missing certifications); else Hire. Best = highest score, then earliest availability, then person ID.
- Roles are processed by start date, then role ID; a matched person is unavailable for later roles.
- Hires avoided = Redeploy + Train & redeploy (a share is temporary, so its role still needs a backfill). Hiring cost avoided = hires avoided × $40,000, an assumption stated on the KPI card.

Roles:
- Marcus Webb, Workforce Manager: approves or rejects proposals and hire requests for all locations.
- Priya Raman, Talent Deployment Partner: runs matching; drafts, edits and submits proposals for all roles.
- Faris Al-Otaibi, Operations Manager Saudi Arabia: drafts, edits and submits proposals for Saudi Arabia roles only.
- Helena Berg, People Productivity Manager: read-only; exports the audit trail.
Approval: Draft → Submitted → Approved / Rejected; the maker or last editor cannot approve.

What gets approved: one proposal per open role: Redeploy, Share (with its backfill date), Train & redeploy (with the gap to close before the start) or a Hire request.

Seeded records: R-01 Approved (drafted by Priya, approved by Marcus); R-02 and R-03 Submitted by Faris; the other five Draft by Priya. Seeded proposal texts must quote the figures in the checks below.

AI feature: "Draft move proposal" writes at most 120 words for the releasing and receiving managers from values the app has already computed: why this person (score breakdown), dates, rotation and language fit, and what must happen first (a missing certification, a level sign-off, or the backfill after a share). The model does no arithmetic and never mentions pay.

Integrations (simulated): HR system (people, levels, home country, availability), Competency records (levels and certifications), Resourcing plan (open roles), Replit AI (proposal drafting).

Before you finish, check the preview:
- KPI cards: 8 open roles; 7 filled internally (Redeploy 5, Share 1, Train & redeploy 1); 1 external hire; 6 hires avoided; $240,000 hiring cost avoided.
- Decisions in processing order:
  R-01 DD Saudi Arabia 1 Apr → Redeploy Jake Morrison 95 (ranked: Jake Morrison 95, Liam O'Brien 90, Hassan Al-Mansoori 90, Saad Al-Shehri 80 Gap)
  R-03 MWD/LWD Saudi Arabia 1 Apr → Share Emily Chen 95, backfill needed from 1 Jun 2027 (Carlos Ruiz 75 Gap)
  R-06 Maintenance Saudi Arabia 1 Apr → Train & redeploy Abdullah Al-Zahrani 80 (Level 1, needs Level 2)
  R-02 DD Saudi Arabia 1 May → Redeploy Hassan Al-Mansoori 100
  R-05 Fluids Saudi Arabia 1 May → Hire: Ingrid Larsen excluded (home-based in Norway), Yousef Al-Amri excluded (available 106 days after the start)
  R-04 MWD/LWD Saudi Arabia 1 Jun → Redeploy Nur Aisyah Rahman 100 (Carlos Ruiz 95 Gap, missing H2S; Lars Eriksen 80 Gap)
  R-07 DD Argentina 1 Jul → Redeploy Erik Nilsen 90 (Santiago Herrera 80 Gap)
  R-08 Field Specialist Brazil 1 Jul → Redeploy Ole Johansen 95 (João Pereira 75 Gap)
- Every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own proposal. Fix anything that does not match.

=== Resourcing / Open roles.csv ===
id,role,level,location,start,certifications,language,rotation
R-01,Directional Driller,3,Saudi Arabia,2027-04-01,IWCF;H2S,Arabic,28/28
R-02,Directional Driller,3,Saudi Arabia,2027-05-01,IWCF;H2S,Arabic,28/28
R-03,MWD/LWD Engineer,3,Saudi Arabia,2027-04-01,H2S;RAD,,28/28
R-04,MWD/LWD Engineer,2,Saudi Arabia,2027-06-01,H2S;RAD,,28/28
R-05,Drilling Fluids Engineer,3,Saudi Arabia,2027-05-01,H2S,Arabic,28/28
R-06,Maintenance Technician,2,Saudi Arabia,2027-04-01,H2S,,28/28
R-07,Directional Driller,3,Argentina,2027-07-01,IWCF,Spanish,14/14
R-08,Field Specialist,2,Brazil,2027-07-01,BOSIET,Portuguese,14/21

=== HR / Talent pool.csv ===
id,name,role,level,home_country,availability,available_from,share_until,certifications,languages,mobility,preferred_rotation
P01,Jake Morrison,Directional Driller,3,United States,Permanent move,2027-03-01,,IWCF;H2S,English,Rotator,Any
P02,Erik Nilsen,Directional Driller,4,Norway,Permanent move,2027-07-01,,IWCF;BOSIET,Norwegian;English,Rotator,14/28
P03,Hassan Al-Mansoori,Directional Driller,4,United Arab Emirates,Permanent move,2027-04-15,,IWCF;H2S,Arabic;English,Will relocate,28/28
P04,Liam O'Brien,Directional Driller,3,Canada,Share window,2027-04-01,2027-05-31,IWCF;H2S,English,Rotator,Any
P05,Emily Chen,MWD/LWD Engineer,3,Canada,Share window,2027-04-01,2027-05-31,H2S;RAD,English;Mandarin,Rotator,Any
P06,Carlos Ruiz,MWD/LWD Engineer,2,United States,Permanent move,2027-03-01,,RAD,English;Spanish,Rotator,Any
P07,Nur Aisyah Rahman,MWD/LWD Engineer,3,Malaysia,Permanent move,2027-06-01,,H2S;RAD,Malay;English,Rotator,28/28
P08,Lars Eriksen,MWD/LWD Engineer,4,Norway,Permanent move,2027-07-01,,BOSIET;RAD,Norwegian;English,Rotator,14/28
P09,Ingrid Larsen,Drilling Fluids Engineer,3,Norway,Permanent move,2027-07-01,,BOSIET,Norwegian;English,Home-based,14/28
P10,Yousef Al-Amri,Drilling Fluids Engineer,2,United Arab Emirates,Permanent move,2027-08-15,,H2S,Arabic;English,Will relocate,28/28
P11,Abdullah Al-Zahrani,Maintenance Technician,1,Saudi Arabia,Permanent move,2027-03-01,,H2S,Arabic,Home-based,28/28
P12,Mike Brennan,Maintenance Technician,2,Canada,Share window,2027-04-01,2027-05-31,H2S,English,Home-based,14/7
P13,Santiago Herrera,Directional Driller,2,Argentina,Permanent move,2027-06-01,,IWCF,Spanish;English,Home-based,14/14
P14,Ole Johansen,Field Specialist,2,Norway,Permanent move,2027-07-01,,BOSIET;H2S,Norwegian;English,Rotator,Any
P15,João Pereira,Field Specialist,1,Brazil,Permanent move,2027-04-01,,,Portuguese,Home-based,14/21
P16,Saad Al-Shehri,Directional Driller,2,Saudi Arabia,Permanent move,2027-03-15,,IWCF;H2S,Arabic;English,Home-based,28/28
