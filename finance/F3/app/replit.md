# Cash-Flow & Scenario Planner (Kestrel Facilities)

Treasury workspace for 20-minute executive workshops: a 13-week cash forecast checked against a EUR 2.0M floor, scenario planning with goal seek, a Draft → Submitted → Approved/Rejected action-plan workflow with segregation of duties, an immutable audit trail, and an AI-drafted treasury brief. Bilingual EN/FR.

## Where things live

- **Branding config (single file):** `artifacts/cash-flow-planner/src/config/brand.ts` — company name, logo initials, email domain, colours, font, default language. Colours are applied at runtime by `src/lib/theme.ts`.
- **Translations (single file, EN + FR):** `artifacts/cash-flow-planner/src/i18n/translations.ts` (hook/helper in `src/i18n/`).
- **Seed data (single file):** `artifacts/cash-flow-planner/src/data/seed.ts` — people, forecast lines, evidence, scenarios, integrations, notifications, audit history. "Reset workspace" restores exactly this.
- **AI route:** `artifacts/api-server/src/routes/treasury-brief.ts` → `POST /api/treasury-brief` (contract in `lib/api-spec/openapi.yaml`, operation `draftTreasuryBrief`).
- Calculation engine: `artifacts/cash-flow-planner/src/domain/engine.ts`; permissions + segregation of duties: `src/domain/permissions.ts`; workspace store (localStorage, audit logging): `src/state/workspace.ts`; AI request builder: `src/domain/brief.ts`.

## Architecture decisions

- No database and no sign-in: all workspace state lives in the browser (localStorage). The only server call is the AI brief.
- The source forecast (Xero lines) is never mutated; scenarios hold drivers + per-line overrides and the engine recalculates all 13 weeks from source each time.
- Every state change goes through `src/state/workspace.ts`, which re-checks permissions and appends an immutable audit entry; the UI only disables/explains.
- Approval changes status only; it never draws on the facility or moves a payment.
- AI brief uses Replit AI Integrations (OpenAI `gpt-5.4-mini`, low reasoning effort, ~3–4 s). On failure the route returns 502 and the UI shows the error with Retry — never canned text.

## Product

- Overview (KPIs, 13-week chart with floor and base/downside overlays), Cash movements (table + drawer with Receipts/Payments/Evidence), Scenario planner (inputs, recalculate, goal seek, save, submit, review/approve/reject, AI brief), Audit trail (filters, CSV export), Admin (integrations, roles & permissions matrix).
- Roles: Thomas Petit (CFO), Camille Laurent (Treasury Analyst, default), Hugo Lambert (Procurement Lead), Paul Girard (Internal Audit, read-only).
- Planning date is fixed at Friday 27 Nov 2026; week 1 starts Monday 30 Nov 2026.

## User preferences

- Do not publish. No integrations other than Replit AI Integrations.
- Never use these words in the UI: demo, sample, synthetic, mock, fictional, dummy, placeholder.

## Run & Operate

- Web: workflow `artifacts/cash-flow-planner: web` (served at `/`). API: workflow `artifacts/api-server: API Server`.
- `pnpm run typecheck` — full typecheck; `pnpm --filter @workspace/api-spec run codegen` after editing the OpenAPI spec.

## Gotchas

- Changing the shape of the stored workspace requires bumping `STATE_VERSION` in `src/state/workspace.ts`, otherwise old browsers load incompatible state.
- Seed line items are chosen so weekly totals equal the Xero CSV exactly; if you change one line, rebalance the week.
- Seeded scenario names, descriptions, plan notes and audit notes carry translation keys (`nameKey`, `descriptionKey`, `submissionNoteKey`, `decisionNoteKey`, `noteKey`) so French mode has no English. Text people type later is stored as written. Renaming a scenario clears its `nameKey`.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
