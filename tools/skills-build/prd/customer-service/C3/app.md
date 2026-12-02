APP_NAME: QA Scorer
PROBLEM: QA reviews only 2% of conversations, leaving weak service habits undetected and team leads without timely coaching evidence.
---
Pages:
1. Overview: week selector default week ending 27 Nov 2026; KPI cards for conversations (5), fully scored reviews, approved reviews and priority coaching cases (2); horizontal bars of mean approved score by the five criteria, with an explicit unscored state initially. Click a criterion to filter the review table; toggle All / Priority coaching and assign a review owner.
2. Conversation reviews: table with conversation ID, assigned agent, reviewer, five scores, total out of 25, evidence flags and review status; filters for agent, status and missing scores. Drawer tabs: Transcript, Scorecard and Coaching; edit each 1–5 score with a supporting quote and rationale, draft with AI, edit the coaching note and submit only when all five scores and the note are complete. QA-02 and QA-04 carry source-based priority flags before numeric scoring.
3. Coaching planner: board with Planned, Scheduled and Complete columns; cards show agent, conversation, focus criterion, owner and due date. Create or edit a coaching action from an approved review, set a session date and move its delivery stage. Keep delivery stage separate from review approval; scores support coaching, not pay or discipline.
4. Review approvals: queue with conversation, author, total, priority flag and status; compare transcript and scorecard side by side; filter by author or status, approve or reject. Approved reviews feed the overview; returning a review to Draft excludes it from approved-score averages.
5. Audit trail.
6. Admin (Integrations and Roles & permissions).

Roles:
- Nadia Haddad, Customer Service Lead: approves or rejects completed scorecards and coaching notes; schedules coaching sessions.
- Camille Laurent, QA Analyst: scores conversations, edits evidence and notes, submits reviews and creates coaching actions.
- Julien Mercier, Support Team Coach: edits and submits reviews; schedules and completes coaching actions.
- Lea Garnier, HR & Talent Observer: read-only across transcripts, scorecards and coaching; exports the audit trail.

What gets approved: one conversation scorecard with five scores, evidence and its coaching note.

AI feature: "Score and draft coaching" proposes five 1–5 scores with transcript evidence and a short coaching note. A reviewer edits and submits the combined review; missing evidence must be stated, not invented.

Integrations (simulated): HubSpot (conversations), Microsoft 365 (coaching calendar), Workday (team directory), Replit AI (scoring and coaching drafts).

Before you finish, check the preview: exactly five conversations QA-01 through QA-05 appear; QA-02 and QA-04 flag missing empathy, a timed next step and a reference; the rubric has exactly five criteria and scores total at most 25; QA-03 retains credit note CN-221 and QA-05 retains Tuesday 9–11am and TK-5031; incomplete reviews cannot be submitted and no scores are prefilled as approved; every page opens; Lea Garnier cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HubSpot - CRM and service / QA rubric.md ===
# QA rubric
Score each conversation 1–5 on: greeting and empathy, correct diagnosis, clear next step with a time, accurate information, and closing with a reference number.

=== HubSpot - CRM and service / Support conversations for QA.md ===
# Support conversations for QA
## QA-01
Customer: heating off in the school. Agent: Sorry to hear that! A technician will come today between 2 and 4pm, reference TK-5005.

## QA-02
Customer: where is my technician? Agent: Not sure, call back later.

## QA-03
Customer: the invoice is wrong. Agent: I checked, the travel fee was charged twice; I have issued credit note CN-221 and emailed it to you.

## QA-04
Customer: leak in the kitchen. Agent: OK. Customer: when will someone come? Agent: Soon.

## QA-05
Customer: please move my visit. Agent: Done, moved to Tuesday 9–11am, reference TK-5031. Anything else I can help with?

=== Review assignments and interpretation ===
conversation,agent,reviewer,status
QA-01,Elise Bernard,Camille Laurent,Draft
QA-02,Mathieu Roux,Camille Laurent,Draft
QA-03,Elise Bernard,Julien Mercier,Draft
QA-04,Mathieu Roux,Julien Mercier,Draft
QA-05,Sarah Perrin,Camille Laurent,Draft
Scores and coaching notes start blank. QA-01, QA-03 and QA-05 show useful service behaviours, not automatic perfect scores on every criterion. Do not infer an unrecorded greeting or timed commitment; transcripts alone cannot verify external facts. Initial coaching planner is empty, with Create action available after approval.
