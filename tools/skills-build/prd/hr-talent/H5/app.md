APP_NAME: Workforce Dashboard
PROBLEM: Leaders see turnover and staffing gaps too late, increasing pressure on understaffed sites and delaying retention action.
---
Pages:
1. Overview: month selector Aug–Oct 2026, default Oct, and site filter; KPI cards for planned and actual headcount, gap, hires and leavers; grouped bar chart of actual vs plan by site and line chart of leavers Aug–Oct. Flag any site below plan and any strictly rising three-observation leaver trend; click a site to inspect it.
2. Sites: table with site, month, plan, actual, gap, gap %, hires, leavers and trend flag; filters for under-plan and rising leavers. Row drawer tabs: Trend (headcount and movement charts), Evidence (source snapshots and data-quality notes), and Leadership summary (Draft with AI, edit, submit). Snapshot headcounts are not reconciled movement balances; do not silently rebuild actuals from hires minus leavers.
3. Workforce planner: choose site, opening actual, monthly hires and leavers, and forecast horizon; show projected closing headcount by month and first month below a user-set threshold. Save named scenarios separately from reported snapshots. Summary queue lists month, scope, author and approval status; open, edit, submit, approve or reject a summary with its selected scenario.
4. Audit trail.
5. Admin (Integrations and Roles & permissions).

Roles:
- Lea Garnier, HR Director: approves or rejects leadership summaries; views all sites and saves workforce scenarios.
- Amelie Laurent, Workforce Analyst: drafts, edits and submits summaries for all sites; builds and saves scenarios.
- Claire Fontaine, Field Operations Director: drafts, edits and submits Grenoble and Lyon summaries; builds and saves scenarios for those sites.
- Thomas Petit, CFO: read-only across workforce figures, scenarios and summaries; exports the audit trail.

What gets approved: one monthly leadership summary for a selected site or all sites, optionally including a saved workforce scenario.

AI feature: "Draft leadership summary" writes a short site-level summary from the selected snapshots and scenario, citing the gaps and leaver trend without naming employees. The analyst edits it and submits it for HR approval; it must distinguish reported data from forecasts.

Integrations (simulated): Workday (headcount and movements), Xero (workforce planning reference), Microsoft 365 (leadership reporting), Replit AI (workforce summary drafting).

Before you finish, check the preview: October totals are 1,200 planned, 1,165 actual, gap −35, 16 hires and 20 leavers; Grenoble is 262 vs 280, gap −18, with leavers 5 → 7 → 9; Lyon is 509 vs 520, gap −11, with leavers 4 → 5 → 6 and is also trend-flagged; Annecy is 208 vs 210 and Saint-Etienne 186 vs 190, not on plan; opening Grenoble at 262 after October with 4 hires and 9 leavers monthly gives 257 in November, 252 in December and 247 in January, first below 250 in January 2027; every page opens; the read-only role cannot edit, submit or approve; the maker cannot approve their own item. Fix anything that does not match.

=== HR - people / Headcount by site.csv ===
site,month,planned_headcount,actual_headcount,hires,leavers
Lyon,2026-08,520,509,4,4
Lyon,2026-09,520,509,4,5
Lyon,2026-10,520,509,4,6
Grenoble,2026-08,280,262,4,5
Grenoble,2026-09,280,262,4,7
Grenoble,2026-10,280,262,4,9
Annecy,2026-08,210,208,4,2
Annecy,2026-09,210,208,4,2
Annecy,2026-10,210,208,4,3
Saint-Etienne,2026-08,190,186,4,3
Saint-Etienne,2026-09,190,186,4,2
Saint-Etienne,2026-10,190,186,4,2
