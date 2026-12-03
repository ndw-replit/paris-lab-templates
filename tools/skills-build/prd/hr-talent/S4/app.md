APP_NAME: Workforce Cost Planner
PROBLEM: Each staffing need can be filled by hiring locally, training an employee, redeploying someone from another country or using contractors. Pay, allowances, one-off costs and lead times differ widely, so when decisions are made role by role, the cheapest mix that still meets senior-cover and in-country limits isn't obvious.
---
Context: SLB topic "Compensation and cost, as an optimization factor." Three 2027 staffing needs: 12 Directional Drillers in Saudi Arabia for 18 months, 8 MWD/LWD Engineers for Brazil offshore for 12 months, and 20 Field Specialists in Argentina (Vaca Muerta) for 12 months. For each need, the app costs four options over the whole assignment and finds the lowest-cost mix of whole seats that meets the need's limits. All amounts are in US dollars. Every number below is invented for the session; none is an SLB figure. The header shows "Illustrative figures" next to the app name. Brand from the /paris-slb config; square corners suit SLB's style. English and French like the other templates.

Pages:
1. Cost planner: need selector (default Saudi Arabia · Directional Drillers). Need summary: seats, duration, starts in, Level 3+ share, in-country minimum, contractor cap, training cap. Four option cards (Hire locally, Train an employee, Redeploy, Contractor), each with monthly pay, monthly allowances, one-off cost, lead time, months bridged by contractors and cost per seat over the assignment. Recommended mix: seats per option (stacked bar), total cost, cost per seat-month, and saving vs all-contractor in $ and %. Comparison bar chart: All contractor, All redeploy and Recommended mix (the first two ignore the limits; they are reference points). Binding limits shown as chips, for example "Senior cover: at most 6 local seats" or "Training capacity: 3 seats". Sliders: duration 6–24 months, starts in 0–6 months, in-country minimum 0–80% in 5% steps; the mix re-optimises as they move. If no mix meets the limits, show "No mix meets these limits" and name the limits that conflict.
2. Pay & cost rates: one table per need with each option's monthly pay, monthly allowances, one-off cost and lead time, plus what each covers: hire one-off = recruiting and onboarding; train one-off = courses and certification for an employee stepping up; redeploy allowances = assignment and rotation allowances, redeploy one-off = mobilization and relocation; contractor = all-in monthly rate, available immediately. Read-only.
3. Staffing decisions: approval queue with one decision per need: mix, total cost, saving vs all-contractor, author, status. Open a decision: Draft with AI, edit, Submit, Approve or Reject with a comment. A saved decision keeps the slider values it was made with.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Calculation (exact):
- Months bridged = max(0, lead time − starts in). Contractors cover those months.
- Cost per seat for Hire, Train and Redeploy = one-off + (pay + allowances) × (duration − months bridged) + contractor monthly rate × months bridged. Contractor cost per seat = contractor monthly rate × duration.
- Seat limits: local seats (Hire + Train) ≥ round up (in-country minimum × seats); local seats ≤ round down ((1 − Level 3+ share) × seats), because new hires and employees stepping up can't cover senior seats; Contractor ≤ round down (contractor cap × seats); Train ≤ round down (training cap × seats). Round to 6 decimals before rounding up or down.
- Enumerate every split of the seats into whole numbers across the four options, keep the splits that meet the limits, and pick the lowest total cost; on a tie, more local seats, then more Redeploy.
- Saving = all-contractor cost − recommended cost. Cost per seat-month = recommended cost ÷ seats ÷ duration.

Roles:
- Nadia Haddad, Compensation & Benefits Manager: approves or rejects staffing decisions for all needs.
- Arjun Nair, Workforce Analyst: adjusts the sliders; drafts, edits and submits decisions for all needs.
- Faris Al-Otaibi, Operations Manager Saudi Arabia: drafts, edits and submits the Saudi Arabia decision only.
- Elena Rossi, Finance Business Partner: read-only; exports the audit trail.
Approval: Draft → Submitted → Approved / Rejected; the maker or last editor cannot approve.

What gets approved: one staffing decision per need: the seats per option, total cost and saving vs all-contractor, with the slider values used.

Seeded records: Argentina decision Approved (drafted by Arjun, approved by Nadia); Saudi Arabia decision Submitted by Faris; Brazil decision Draft by Arjun; all at the default slider values. Seeded texts must quote the figures in the checks below.

AI feature: "Draft cost recommendation" writes at most 120 words for the Compensation & Benefits Manager from values the app has already computed: the recommended mix, total cost and saving vs all-contractor, the limits that bind and why, and the months bridged by contractors. The model does no arithmetic and names no individuals.

Integrations (simulated): Payroll and compensation (pay and allowance rates), Mobility (assignment and relocation costs), Contractor agreements (monthly rates), Replit AI (recommendation drafting).

Before you finish, check the preview:
- Saudi Arabia · Directional Drillers (default): cost per seat Hire $399,900 (1 month bridged), Train $390,000, Redeploy $480,000, Contractor $520,200. Limits: local seats 4–6, contractor ≤ 2, train ≤ 3. Recommended 3 Hire + 3 Train + 6 Redeploy = $5,249,700 ($24,304 per seat-month). All contractor $6,242,400, saving $992,700 (15.9%). All redeploy $5,760,000.
- Brazil offshore · MWD/LWD Engineers: cost per seat Hire $319,000 and Train $310,000 (both 1 month bridged), Redeploy $375,000, Contractor $396,000. Recommended 3 Hire + 1 Train + 4 Redeploy = $2,767,000. All contractor $3,168,000, saving $401,000 (12.7%).
- Argentina (Vaca Muerta) · Field Specialists: cost per seat Hire $126,500 (1 month bridged), Train $125,000 (0.5 month bridged), Redeploy $188,000, Contractor $162,000. Recommended 11 Hire + 4 Train + 5 Contractor = $2,701,500. All contractor $3,240,000, saving $538,500 (16.6%).
- The three needs together: $10,718,200 recommended vs $12,650,400 all contractor, saving $1,932,200 (15.3%).
- Saudi Arabia sliders: duration 6 months → 1 Hire + 3 Train + 8 Redeploy = $1,965,900 (all contractor $2,080,800). Starts in 0 → cost per seat Hire $429,600, Train $416,700, Redeploy $484,350; same mix, $5,445,000. In-country minimum 60% → "No mix meets these limits" (8 local seats needed, senior cover allows 6).
- Every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own decision. Fix anything that does not match.

=== Workforce plan / Staffing needs.csv ===
need,location,role,seats,duration_months,starts_in_months,level3_share,in_country_min,contractor_cap,training_cap
Saudi Arabia · Directional Drillers,Saudi Arabia,Directional Driller,12,18,3,0.50,0.30,0.20,0.25
Brazil offshore · MWD/LWD Engineers,Brazil offshore,MWD/LWD Engineer,8,12,2,0.40,0.50,0.25,0.20
Argentina (Vaca Muerta) · Field Specialists,Argentina (Vaca Muerta),Field Specialist,20,12,1,0.25,0.70,0.30,0.20

=== Compensation / Option rates USD.csv ===
need,option,monthly_pay,monthly_allowances,one_off,lead_time_months
Saudi Arabia · Directional Drillers,Hire locally,15000,4000,48000,4.0
Saudi Arabia · Directional Drillers,Train an employee,16000,4000,30000,3.0
Saudi Arabia · Directional Drillers,Redeploy,17000,9000,12000,1.5
Saudi Arabia · Directional Drillers,Contractor,28900,0,0,0
Brazil offshore · MWD/LWD Engineers,Hire locally,16000,5000,55000,3.0
Brazil offshore · MWD/LWD Engineers,Train an employee,17000,5000,35000,3.0
Brazil offshore · MWD/LWD Engineers,Redeploy,19000,11000,15000,1.0
Brazil offshore · MWD/LWD Engineers,Contractor,33000,0,0,0
Argentina (Vaca Muerta) · Field Specialists,Hire locally,7000,2000,14000,2.0
Argentina (Vaca Muerta) · Field Specialists,Train an employee,7500,2000,9000,1.5
Argentina (Vaca Muerta) · Field Specialists,Redeploy,10000,5000,8000,1.0
Argentina (Vaca Muerta) · Field Specialists,Contractor,13500,0,0,0
