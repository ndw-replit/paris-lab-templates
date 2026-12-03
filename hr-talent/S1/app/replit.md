# Workforce Forecast · SLB

**Workforce Forecast / Prévision des effectifs** turns a six-location 2027 rig plan into quarterly headcount and Level 3+ capability requirements. The interface labels its figures **Illustrative figures / Chiffres illustratifs**. App date: Thursday 3 December 2026; current workforce snapshot: 30 November 2026.

## What and where

| What | Where |
| --- | --- |
| Brand config, colours, font, email domain, default language and versioned storage key | `artifacts/workforce-dashboard/src/config/brand.ts` |
| Every product label in English and French | `artifacts/workforce-dashboard/src/i18n/translations.ts` |
| Typed rig-plan, crew-model and headcount data; people, scenarios, plans, audit history and integrations | `artifacts/workforce-dashboard/src/data/seed.ts` |
| Pure business rules shared by browser, verification and AI server | `lib/api-zod/src/workforce-rules.ts` (frontend re-export: `artifacts/workforce-dashboard/src/lib/workforce.ts`) |
| Data-driven permission matrix and segregation of duties | `artifacts/workforce-dashboard/src/lib/permissions.ts` |
| Local state, frozen plans and append-only audit operations | `artifacts/workforce-dashboard/src/store/store.ts` |
| AI route: `POST /api/ai/leadership-summary` | `artifacts/api-server/src/routes/ai.ts`; contract: `lib/api-spec/openapi.yaml` |
| Executable PRD figure assertions | `scripts/check-figures.ts` |

## Run & Operate

- Keep the web artifact folder and package unchanged: `artifacts/workforce-dashboard`, `@workspace/workforce-dashboard`.
- Install with `pnpm install`. No database setup or sign-in is needed.
- Web: `PORT=3000 BASE_PATH=/ pnpm --filter @workspace/workforce-dashboard run dev`.
- API: `PORT=3001 pnpm --filter @workspace/api-server run dev`. The API is the only server artifact and mounts routes under `/api`; the preview router must forward `/api` to this process.
- Typecheck: `pnpm run typecheck`.
- Production web build: `PORT=3000 BASE_PATH=/ pnpm --filter @workspace/workforce-dashboard run build`.
- PRD arithmetic checks: `pnpm --filter @workspace/scripts exec tsx ./check-figures.ts`.
- API generation after contract changes: `pnpm --filter @workspace/api-spec run codegen`.
- AI uses the existing Replit AI Integrations OpenAI-compatible proxy and `gpt-5.4-mini`. Its automatically provisioned environment variables are `AI_INTEGRATIONS_OPENAI_BASE_URL` and `AI_INTEGRATIONS_OPENAI_API_KEY`. Do not add provider keys.
- Reset workspace is in the user menu. It restores scenarios, plans and sliders but retains the existing audit history and appends a reset entry.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9.
- React, Vite, Tailwind, shadcn/ui, wouter, recharts and framer-motion.
- Express 5, Zod, Orval-generated API client and schemas.
- OpenAI library through Replit AI Integrations only. No additional npm dependencies.

## Architecture decisions

- No database, authentication or external workforce-system calls. All business state and preferences persist in browser localStorage under the versioned key in `brand.ts`.
- `seed.ts` holds the three PRD data tables as typed records: six locations, five crew roles and thirty headcount rows.
- One pure arithmetic module computes all browser and server results. Required = ceiling to a person of rigs × (1 + activity change / 100) × seats per rig × rotation factor × 1.12. Round to six decimals before each ceiling. Level 3+ required = the same ceiling rule applied to required × senior share.
- Current headcount and current senior capability are fixed snapshots, not projections. The 12% cover is applied to demand only; no extra attrition or hiring forecast is added.
- Shortfall is the sum of negative location × role gaps, surplus the sum of positive gaps, net gap current minus required. Surplus never cancels the shortfall card.
- Plans capture all quarterly calculation cells and their scenario sliders at creation. Editing a leadership summary does not recalculate the frozen workforce plan; deleting a scenario does not change saved plans.
- The server recomputes every AI fact from raw frozen inputs with the same business rules, including senior gaps and the three largest role/location shortfalls. The model performs no arithmetic, names no people, separates rig input / forecast output / reported snapshot, and writes at most 150 words in the UI language.
- AI errors are explicit with Retry; there is no substitute response on failure. An over-length or disallowed response is rejected.
- Audit entries store action, role, status, location and integration codes and render them in the selected language. Authored summaries, custom scenario names and rejection comments remain authored content.
- `brand.ts` supplies runtime CSS variables. Outfit and square geometry apply throughout the enterprise shell; red means shortfall and green means surplus.

## Product

1. **Forecast**: quarter/location filters, headcount/Level 3+ switch, five reconciled KPIs, grouped location bars, quarterly trend, role-gap matrix and six live activity sliders with reset and named scenario saving.
2. **Locations**: rotation, adjusted rigs, workforce and senior gaps; location drawer with quarterly role figures, role charts, rig drivers, seats and the complete formula.
3. **Plans**: saved scenario loading/deletion and quarterly plan creation; frozen figures, editable leadership summary, AI drafting, submission and independent approval or rejection with a comment.
4. **Audit trail**: immutable history, action/person/date filters and translated CSV export.
5. **Admin**: locally simulated Rig activity plan, HR system, Competency records and Replit AI integrations; roles-and-permissions matrix driven by the same rules as all actions.

## Roles

| Person | Role | Scope / responsibility |
| --- | --- | --- |
| Sophie Marchand | Workforce Planning Manager | All locations; approve/reject plans, save scenarios |
| Arjun Nair | Workforce Analyst | All locations; draft, edit, submit, save scenarios |
| Faris Al-Otaibi | Operations Manager Saudi Arabia | Draft, edit, submit Saudi Arabia plans; adjust/save/load/delete Saudi Arabia scenarios only |
| Elena Rossi | Finance Business Partner | Read-only; audit CSV export |

Workflow: Draft → Submitted → Approved / Rejected. Both the maker and last editor are prohibited from approving; submitted and approved summaries are locked. Saving a rejected summary returns it to Draft.

## Numbers to keep

- Q4 base headcount: required **1,234**, current **1,005**, shortfall **−319**, surplus **+90**, net **−229**.
- Quarterly required totals: **1,005 / 1,101 / 1,156 / 1,234**. Q1 has matching total required/current but **−25 shortfall / +25 surplus**.
- Q4 Level 3+: required **474**, current **354**, shortfall **−147**, surplus **+27**, net **−120**.
- Saudi Arabia Q4: **338 required / 162 current / −176 gap**. Role gaps DD/MWD/Fluids/Field/Maintenance: **−47 / −47 / −23 / −47 / −12**.
- Saudi DD required Q1–Q4: **45 / 59 / 77 / 90**; Q4 senior DD: **45 required / 16 current / −29 gap**.
- Norway Q4: **+75**, by role **+15 / +15 / +15 / +23 / +7**. US Permian: **+15**.
- Saudi slider +20%: DD **108 required / −65 gap**; all-location Q4 **1,301 required / −386 shortfall / −296 net**; Level 3+ **501 required / −147 net**.
- `scripts/check-figures.ts` imports the typed seed and shared pure rules, asserts every value above and prints each result.

## Gotchas

- Changing seed data does not overwrite saved localStorage. Use Reset workspace or change the versioned storage key when deliberately changing the data contract.
- Location IDs, role IDs, permission codes and quarter IDs are stable; translate their labels, not their codes.
- Scenario sliders are percentages and apply to every quarter. They never modify the reported snapshot. A Saudi-only scenario captures no changes for other locations.
- The figures displayed on a saved plan are intentionally independent of live sliders and later scenario deletion. To use different assumptions, create a new plan.
- All API input arrays are checked for complete lengths and unique identifiers; senior snapshot counts may not exceed headcount.
- `PORT` and `BASE_PATH` are required for Vite builds. The API proxy is handled by the environment’s routing, not a second application server.
- Do not rename artifacts, modify artifact metadata, workflow definitions or `.replit`, introduce a real integration, publish, or push without explicit instruction.
