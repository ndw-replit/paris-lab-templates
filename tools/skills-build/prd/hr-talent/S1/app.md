APP_NAME: Workforce Forecast
PROBLEM: Field activity is ramping up fast in some markets and slowing in others, but the headcount and senior capability each location needs is worked out separately from the rig plan, so shortfalls of experienced crews show up after the work is already contracted.
---
Context: SLB topic "Workforce: forecasting the headcount and capability needed from business activity." The app turns a 2027 rig plan for six locations into the field headcount and Level 3+ (senior) capability each location needs by role and quarter, and compares it with today's team. Every number below is invented for the session; none is an SLB figure. The header shows "Illustrative figures" next to the app name. Brand from the /paris-slb config; square corners suit SLB's style. English and French like the other templates.

Pages:
1. Forecast: quarter selector Q1–Q4 2027 (default Q4), location filter (All or one), Headcount / Level 3+ toggle. Scenario panel: one slider per location, "Change in rig activity", −30% to +30% in 5% steps (default 0), applied to all four quarters, with Reset and Save scenario (name). KPI cards: Required, Current (30 Nov 2026), Shortfall, Surplus, Net gap. Grouped bar chart of required vs current by location for the quarter; line chart of total required Q1–Q4 against current. Gap table: locations × the five roles plus a total column, shortfall cells red, surplus cells green; click a location to open it on page 2. Everything updates as soon as a slider moves.
2. Locations: table of location, type, rotation, rigs in the quarter, required, current, gap and Level 3+ gap. Row drawer tabs: By role (each role × Q1–Q4: required, current, gap, and the same for Level 3+, with a line chart per role) and Drivers (rigs by quarter, seats per rig, rotation factor, 12% cover and the formula in words).
3. Plans: saved scenarios (load, delete) and the approval queue: quarter, scope (one location or all), scenario, author, status. Open a plan to see its figures frozen at save time, Draft with AI, edit, Submit, Approve or Reject with a comment.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Calculation (exact):
- Required for a location, role and quarter = round up (rigs × (1 + slider) × seats per rig for the location's type × rotation factor × 1.12). The 1.12 covers leave, training and attrition.
- Level 3+ required = round up (required × the role's Level 3+ share).
- Round to 6 decimals before rounding up, so floating-point noise never adds a person.
- Gap = current − required (negative = shortfall). Shortfall = sum of the negative location × role gaps in scope; Surplus = sum of the positive ones; Net gap = current − required. A surplus in one location never reduces the Shortfall card.
- Current headcount is a snapshot taken on 30 Nov 2026 and is the same in every quarter.

Roles:
- Sophie Marchand, Workforce Planning Manager: approves or rejects plans; sees all locations; saves scenarios.
- Arjun Nair, Workforce Analyst: drafts, edits and submits plans for any scope; saves scenarios.
- Faris Al-Otaibi, Operations Manager Saudi Arabia: drafts, edits and submits Saudi Arabia plans; saves Saudi Arabia scenarios only.
- Elena Rossi, Finance Business Partner: read-only; exports the audit trail.
Approval: Draft → Submitted → Approved / Rejected; the maker or last editor cannot approve.

What gets approved: one quarterly workforce plan for one location or all locations, with its scenario and its required, current and gap figures by role.

Seeded records: scenarios "Base plan" (all sliders 0) and "Saudi Arabia +20%". Plans: "Q2 2027 · All locations · Base plan" Approved (drafted by Arjun, approved by Sophie); "Q4 2027 · Saudi Arabia · Saudi Arabia +20%" Submitted by Faris; "Q4 2027 · All locations · Base plan" Draft by Arjun. Seeded summary texts must quote the figures in the checks below.

AI feature: "Draft plan summary" writes a leadership summary of at most 150 words from figures the app has already computed for the plan: scope, quarter, scenario, required, current, shortfall, surplus, the three largest shortfalls by location and role, and the Level 3+ gaps. It names locations and roles, never people; it keeps the rig plan (input), the forecast (output) and the 30 Nov headcount (snapshot) apart; the model does no arithmetic. The analyst edits it before submitting.

Integrations (simulated): Rig activity plan (rigs by location and quarter), HR system (headcount by role, 30 Nov snapshot), Competency records (Level 3+ status), Replit AI (summary drafting).

Before you finish, check the preview (Q4 2027, all locations, sliders at 0 unless stated):
- Headcount: required 1,234, current 1,005, shortfall −319, surplus +90, net −229. Total required by quarter: 1,005 / 1,101 / 1,156 / 1,234.
- Q1 2027: required 1,005 and current 1,005, yet shortfall −25 and surplus +25.
- Level 3+: required 474, current 354, shortfall −147, surplus +27, net −120.
- Saudi Arabia: required 338 vs current 162, gap −176 (DD −47, MWD/LWD −47, Fluids −23, Field Specialist −47, Maintenance −12). DD required by quarter 45 / 59 / 77 / 90. Level 3+ DD required 45 vs 16, gap −29.
- Norway offshore: surplus +75 (DD +15, MWD/LWD +15, Fluids +15, Field Specialist +23, Maintenance +7). US Permian +15.
- Saudi Arabia slider at +20%: Saudi DD Q4 required 108, gap −65; all locations Q4 required 1,301, shortfall −386, net −296; Level 3+ required 501, net −147.
- Every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own plan. Fix anything that does not match.

=== Activity plan / Rigs by location and quarter.csv ===
location,type,rotation,rotation_factor,Q1_2027,Q2_2027,Q3_2027,Q4_2027
Saudi Arabia,Land,28/28,2.0,10,13,17,20
US Permian,Land,14/14,2.0,18,18,17,18
Argentina (Vaca Muerta),Land,14/14,2.0,7,8,9,10
Brazil offshore,Offshore,14/21,2.5,6,7,8,8
Guyana offshore,Offshore,21/21,2.0,3,3,4,4
Norway offshore,Offshore,14/28,3.0,5,5,3,3

=== Crew model / Seats per rig.csv ===
role,short_label,land_seats_per_rig,offshore_seats_per_rig,level3_share
Directional Driller,DD,2,2,0.50
MWD/LWD Engineer,MWD/LWD,2,2,0.40
Drilling Fluids Engineer,Fluids,1,2,0.40
Field Specialist,Field Specialist,2,3,0.25
Maintenance Technician,Maintenance,0.5,1,0.30

=== HR / Headcount 30 Nov 2026.csv ===
location,role,headcount,level3_plus
Saudi Arabia,Directional Driller,43,16
Saudi Arabia,MWD/LWD Engineer,43,13
Saudi Arabia,Drilling Fluids Engineer,22,7
Saudi Arabia,Field Specialist,43,8
Saudi Arabia,Maintenance Technician,11,2
US Permian,Directional Driller,85,43
US Permian,MWD/LWD Engineer,85,34
US Permian,Drilling Fluids Engineer,43,17
US Permian,Field Specialist,85,21
US Permian,Maintenance Technician,22,7
Argentina (Vaca Muerta),Directional Driller,30,13
Argentina (Vaca Muerta),MWD/LWD Engineer,30,10
Argentina (Vaca Muerta),Drilling Fluids Engineer,15,5
Argentina (Vaca Muerta),Field Specialist,30,6
Argentina (Vaca Muerta),Maintenance Technician,8,2
Brazil offshore,Directional Driller,32,16
Brazil offshore,MWD/LWD Engineer,32,13
Brazil offshore,Drilling Fluids Engineer,32,13
Brazil offshore,Field Specialist,48,12
Brazil offshore,Maintenance Technician,16,5
Guyana offshore,Directional Driller,14,7
Guyana offshore,MWD/LWD Engineer,14,6
Guyana offshore,Drilling Fluids Engineer,14,6
Guyana offshore,Field Specialist,21,5
Guyana offshore,Maintenance Technician,7,2
Norway offshore,Directional Driller,36,18
Norway offshore,MWD/LWD Engineer,36,14
Norway offshore,Drilling Fluids Engineer,36,14
Norway offshore,Field Specialist,54,14
Norway offshore,Maintenance Technician,18,5
