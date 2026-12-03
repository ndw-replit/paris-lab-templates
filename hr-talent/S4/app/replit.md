# Workforce Cost Planner — SLB

English: **Workforce Cost Planner**. French: **Pilotage des coûts des effectifs**. An executive staffing-cost planner with illustrative figures, prepared for the private SLB leadership lab on Thursday 3 December 2026. It compares four ways to fill three 2027 assignment needs and approves the saved whole-seat staffing decision.

## What and where

| What | Where |
| --- | --- |
| Single brand configuration, colours, font, storage key | `artifacts/workforce-dashboard/src/config/brand.ts` |
| Complete English and French UI, roles, statuses, audit labels and seeded memo templates | `artifacts/workforce-dashboard/src/i18n/translations.ts` |
| Typed staffing-needs and option-rates CSV data; people, decisions, audit and integrations | `artifacts/workforce-dashboard/src/data/seed.ts` |
| Single pure business-rules module, used by the UI, API and figure-check script | `lib/api-zod/src/business-rules.ts` |
| Data-driven permissions and segregation of duties | `artifacts/workforce-dashboard/src/lib/permissions.ts` |
| Local state and guarded mutations | `artifacts/workforce-dashboard/src/store/store.ts` |
| Only AI route: `POST /api/ai/leadership-summary` | `artifacts/api-server/src/routes/ai.ts` |
| Shared AI brief and drafting function, also used by direct integration checks | `artifacts/api-server/src/lib/cost-recommendation.ts` |
| API contract | `lib/api-spec/openapi.yaml` |
| Exact PRD figure assertions | `scripts/check-figures.ts` |

## Run & Operate

- Web artifact folder: **`artifacts/workforce-dashboard`**. Package: **`@workspace/workforce-dashboard`**. Preserve both names.
- Web workflow: `artifacts/workforce-dashboard: web`, served at `/`.
- API workflow: `artifacts/api-server: API Server`, served at `/api`.
- `pnpm run typecheck` checks the workspace.
- `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/workforce-dashboard run build` builds the web artifact.
- `pnpm --filter @workspace/api-server run build` builds the API server.
- `pnpm --filter @workspace/scripts run check-figures` imports the seed and shared rules, asserts and prints every PRD calculation.
- `pnpm --filter @workspace/scripts run check-recommendations` checks singular/plural forms and all six selected-option briefs, then drafts all three needs in English and French directly through the route's drafting function when Replit AI is available; no server is started.
- After changing the API contract: `pnpm --filter @workspace/api-spec run codegen`.
- AI uses the existing Replit AI Integrations environment variables `AI_INTEGRATIONS_OPENAI_BASE_URL` and `AI_INTEGRATIONS_OPENAI_API_KEY`; no additional keys are needed.
- User menu → Reset workspace restores all initial planning values and seeded decisions; it preserves the selected person and language.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9.
- React, Vite, Tailwind, shadcn/ui, wouter and recharts.
- Express 5, Zod v4 and Orval-generated API clients and validation.
- OpenAI-compatible Replit AI Integrations client; model **`gpt-5.4-mini`**.
- No database, sign-in, additional server, new external integration or added npm dependency.

## Architecture decisions

- Local state is versioned under the key in `brand.ts`: `slb-workforce-cost-planner:prd-v2`. Nothing is sent to a database.
- `brand.ts` supplies CSS variables at runtime. Outfit is loaded in `index.html`; all cards, controls, badges and chart bars have square corners.
- One pure rules module enumerates every whole-seat split. Cost ties prefer more local seats, then more redeployed seats.
- Seat limits are rounded to six decimals before ceiling/floor. Local = Hire + Train. Only redeployed staff and contractors provide senior cover.
- Bridge months equal `max(0, lead − starts in)`. Contractor bridge costs are included in the other options; the contractor seat cap concerns assigned seats, not temporary bridging.
- A decision stores its slider values, computed mix, total, references and savings. Moving the live planner sliders cannot change a saved, submitted or approved decision.
- Draft → Submitted → Approved / Rejected. Submitted/approved records are locked; rejection requires a saved revision before resubmission. Approval and rejection require a comment. The maker or last editor cannot decide.
- Audit entries store action, field and status codes; renderers and CSV exports translate those codes. Existing entries are never edited.
- Refreshing an integration changes local state and appends an audit entry only; it does not call the named external system.
- The AI route validates raw rates and assignment parameters, recomputes the optimisation with the same rules, and provides all numerical facts to the model. The model performs no arithmetic, names no individuals, writes in the selected UI language, distinguishes rate data from estimated assignment costs, and is limited to 120 words. Empty, overlength or non-compliant output produces an error with Retry, never substitute text.

## Product

1. **Cost planner**: Saudi Arabia selected initially; need selector, seven-part need summary, four detailed option cards, recommended whole-seat mix, assignment total, cost per seat-month, savings, comparison chart, binding limits and live sliders.
2. **Pay & cost rates**: one read-only table for each need and the exact cost coverage of each option.
3. **Staffing decisions**: one decision per need, status filtering, saved inputs and cost mix, translated initial recommendation, AI drafting and governed approvals.
4. **Audit trail**: action, person and date filters; translated before/after values; Finance CSV export.
5. **Admin**: local Payroll and compensation, Mobility, Contractor agreements and Replit AI integrations; role-permission matrix.

The header displays “Illustrative figures” / “Chiffres illustratifs” next to the app name. All assignment costs are USD planning estimates, not SLB expenditure. Assignment durations can extend beyond December 2027.

## Roles

- **Nadia Haddad — Compensation & Benefits Manager**: approve or reject submitted staffing decisions for all needs.
- **Arjun Nair — Workforce Analyst**: adjust sliders, draft, edit, request AI recommendations and submit all decisions.
- **Faris Al-Otaibi — Operations Manager Saudi Arabia**: the same drafting and submission capabilities for Saudi Arabia only.
- **Elena Rossi — Finance Business Partner**: read-only costs and decisions, with audit CSV export.

All four can switch person and reset the workspace. Nadia and Arjun can refresh local integrations.

## Numbers to keep

- Saudi Arabia: 12 Directional Drillers, 18 months, starts in 3 months; Level 3+ 50%, in-country minimum 30%, contractor cap 20%, training cap 25%.
  - Costs per seat: Hire **$399,900**, Train **$390,000**, Redeploy **$480,000**, Contractor **$520,200**.
  - Local seats **4–6**, contractor **≤2**, train **≤3**.
  - Mix **3 Hire + 3 Train + 6 Redeploy**, **$5,249,700**, **$24,304 per seat-month**.
  - All contractor **$6,242,400**; saving **$992,700 (15.9%)**; all redeploy **$5,760,000**.
- Brazil offshore: 8 MWD/LWD Engineers, 12 months, starts in 2 months.
  - Costs per seat **$319,000 / $310,000 / $375,000 / $396,000**.
  - Mix **3 Hire + 1 Train + 4 Redeploy**, **$2,767,000**.
  - All contractor **$3,168,000**; saving **$401,000 (12.7%)**.
- Argentina (Vaca Muerta): 20 Field Specialists, 12 months, starts in 1 month.
  - Costs per seat **$126,500 / $125,000 / $188,000 / $162,000**.
  - Hire bridges **1 month**, Train bridges **0.5 month**.
  - Mix **11 Hire + 4 Train + 5 Contractor**, **$2,701,500**.
  - All contractor **$3,240,000**; saving **$538,500 (16.6%)**.
- Portfolio: **$10,718,200** recommended vs **$12,650,400** all contractor; saving **$1,932,200 (15.3%)**.
- Saudi duration 6: **1 Hire + 3 Train + 8 Redeploy**, **$1,965,900** vs **$2,080,800** all contractor.
- Saudi starts in 0, other defaults: Hire **$429,600**, Train **$416,700**, Redeploy **$484,350**; default mix costs **$5,445,000**.
- Saudi in-country minimum 60%: infeasible, **8 local seats required** versus **6 allowed** by senior cover.
- Initial decisions: Argentina approved by Nadia after Arjun drafted it; Saudi submitted by Faris; Brazil draft by Arjun. All use default assignment inputs.

## Gotchas

- Changing seed data does not replace already-persisted browser state. Use Reset workspace or change the versioned brand storage key.
- Saudi starts with a submitted decision, so exploring sliders is allowed for authorised people but saving a revision requires rejection first. Brazil starts as a draft and supports the full drafting exercise immediately.
- Reference mixes intentionally ignore limits. They are not alternative eligible recommendations.
- Compare each slider scenario from restored defaults; changes are cumulative until reset.
- All three staffing needs remain readable for every role; Faris's write scope is Saudi Arabia only.
- User-authored recommendations and decision comments remain in the language in which they were written. Interface labels and seeded recommendations switch fully between English and French.
- The web build needs both `PORT` and `BASE_PATH`, even though production build does not start a server.
