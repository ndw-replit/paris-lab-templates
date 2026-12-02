APP_NAME: Campaign Launchpad
PROBLEM: Schools can't see the energy savings before they talk to sales, so generic campaign decks fail to turn interest into qualified meetings and waste the €25k campaign budget.
---
Pages:
1. Overview: campaign selector, KPI cards for 20 leads, call requests, meetings booked against the 40-meeting goal and budget €25k; horizontal bars by intent and a regional lead-count chart; click a segment to filter the call queue and assign an owner.
2. Leads: sortable table with lead ID, organisation, pupils, last action, region, score, reason, owner, next call date and meeting outcome; filter by region, intent, owner and unassigned. A drawer has Profile, Activity and Opener tabs; edit the owner, call date and outcome (Not contacted, Call queued, Meeting booked, Not qualified); create a lead through the campaign form.
3. Campaign builder: editable headline, offer, audience and call-to-action with a live landing-page walkthrough; tabs for Page and Calculator. Calculator inputs are pupils, annual energy cost per pupil, saving percentage and improvement cost; show annual savings and payback in months, label assumptions and save a named scenario. Default to 600 pupils; a call-request form feeds Leads without contacting anyone.
4. Call queue: weekly top-five ranking with score breakdown, editable opener, owner and due date; filter by week and approval status. Open an outreach pack to edit and submit its five openers; an approval drawer shows the landing-page copy and accepts or rejects the pack. Record meetings separately from approval.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Ines Morel, Sales & Marketing Director: approves or rejects outreach packs; reads leads and saved scenarios.
- Camille Roux, Campaign Manager: edits campaign copy, creates leads, assigns calls, saves scenarios and drafts, edits and submits outreach packs.
- Julien Faure, School Sales Executive: updates lead activities and meeting outcomes; drafts, edits and submits assigned openers and saves calculator scenarios.
- Paul Girard, Internal Audit: read-only everywhere; can export the audit trail.

What gets approved: one weekly outreach pack containing the campaign copy and top-five call openers.

AI feature: "Draft call openers" writes a short opener for each of the five ranked leads from the campaign offer, pupil count and intent. The maker edits the pack before submitting it.

Integrations (simulated): HubSpot (leads and meetings), Gmail (outreach history), Google Analytics (campaign traffic), Microsoft 365 (call calendar), Replit AI (call-opener drafting).

Before you finish, check the preview: all 20 leads load and exactly 3 requested a call; Ecole Brun, Groupe scolaire Delorme and College Rolland rank first in that order; the goal is 40 meetings by 31 January 2027 and budget is €25k; the 600-pupil calculator gives €12,000 annual savings and 24-month payback with the stated assumptions; the saved top-five pack contains five editable openers; every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HubSpot - CRM and service / Campaign brief - schools HVAC.md ===
# Campaign brief: Warm classrooms, lower bills
Audience: facility managers of private schools and school groups in Auvergne-Rhone-Alpes.
Offer: free energy audit plus a 3-year HVAC maintenance contract with guaranteed response times.
Goal: 40 qualified meetings by 31 January. Budget: EUR 25k.

=== HubSpot - CRM and service / Leads October 2026.csv ===
lead_id,organisation,pupils,last_action,region
LD-01,Ecole Marchand,180,downloaded audit guide,Lyon
LD-02,College Delorme,450,visited pricing,Grenoble
LD-03,Lycee Carpentier,900,webinar,Annecy
LD-04,Groupe scolaire Gauthier,1600,downloaded audit guide,Saint-Etienne
LD-05,Ecole Brun,2400,requested call,Lyon
LD-06,College Lacroix,450,webinar,Grenoble
LD-07,Lycee Picard,900,downloaded audit guide,Annecy
LD-08,Groupe scolaire Rolland,1600,visited pricing,Saint-Etienne
LD-09,Ecole Masson,180,webinar,Lyon
LD-10,College Marchal,450,downloaded audit guide,Grenoble
LD-11,Lycee Marchand,900,visited pricing,Annecy
LD-12,Groupe scolaire Delorme,1600,requested call,Saint-Etienne
LD-13,Ecole Carpentier,180,downloaded audit guide,Lyon
LD-14,College Gauthier,450,visited pricing,Grenoble
LD-15,Lycee Brun,900,webinar,Annecy
LD-16,Groupe scolaire Lacroix,1600,downloaded audit guide,Saint-Etienne
LD-17,Ecole Picard,180,visited pricing,Lyon
LD-18,College Rolland,900,requested call,Grenoble
LD-19,Lycee Masson,900,downloaded audit guide,Annecy
LD-20,Groupe scolaire Marchal,1600,visited pricing,Saint-Etienne

=== Campaign planning assumptions ===
Intent points: requested call 100, visited pricing 60, webinar 40, downloaded audit guide 20. Size points: pupils / 100; score = intent + size; ties by lead ID ascending. Top five: LD-05, LD-12, LD-18, LD-08, LD-20. Meetings booked initially 0; owner and call date initially unassigned.
Calculator assumptions: EUR 200 annual energy cost per pupil, 10% savings, EUR 24,000 improvement cost. Annual savings = pupils × cost per pupil × saving rate; payback = improvement cost / annual savings × 12. A free audit does not imply free improvements. Campaign deadline: 31 January 2027.
