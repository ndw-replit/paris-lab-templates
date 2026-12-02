# Asset & Maintenance Tracker (Kestrel Facilities)

Front end for Kestrel Facilities' operations team to see overdue plant services across four sites, plan and approve service bookings, track equipment custody, print QR labels and review an append-only audit trail. Used as the starting template for live executive workshops.

## Run & Operate

- `pnpm --filter @workspace/asset-tracker run dev` — web app (preview path `/`)
- `pnpm --filter @workspace/api-server run dev` — API server (only the AI route)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (set by Replit AI Integrations). No database is used.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, Tailwind, shadcn/ui, wouter, recharts, qrcode.react, date-fns
- API: Express 5 (one route), OpenAI via Replit AI Integrations
- Validation: Zod (`zod/v4`); API codegen: Orval (from OpenAPI spec)

## Where things live

- **Branding config (single file):** `artifacts/asset-tracker/src/config/brand.ts` — company name, logo initials, product name, email domain, colours, font, default language. Applied to CSS variables by `src/config/apply-brand.ts`.
- **Translations (single file, full EN + FR):** `artifacts/asset-tracker/src/i18n/translations.ts`. Helpers (t, date formatting, audit value translation) in `src/i18n/index.ts`.
- **Seed data (single file):** `artifacts/asset-tracker/src/data/seed.ts` — the 60-asset register (verbatim), service history, people/roles, technicians, seed bookings, integrations, notifications and audit entries. "Today" is fixed to 2026-11-27 here.
- **Workspace state:** `artifacts/asset-tracker/src/lib/store.ts` — localStorage-backed store; every action checks the role and writes an audit entry. "Reset workspace" restores the seed.
- **Roles & permissions matrix:** `artifacts/asset-tracker/src/lib/permissions.ts` (also drives the Admin matrix and segregation-of-duties checks).
- **AI route:** `artifacts/api-server/src/routes/ai.ts` — `POST /api/ai/service-plan` ("Draft service plan"). Contract in `lib/api-spec/openapi.yaml`; frontend hook `useDraftServicePlan`.

## Architecture decisions

- No database and no sign-in: all mutable data lives in the browser (localStorage), seeded from `seed.ts`. The AI route is the only server call.
- Assets are static: bookings can never change last-service / next-due dates, so a booking never clears an overdue flag and no service is ever marked done. Overdue is computed against the fixed "today".
- Integrations (SAP, Microsoft 365, Gmail, Replit AI) are simulated status cards; Refresh spins ~2 s and writes an audit entry. Only Replit AI is a real connection.
- AI failures return HTTP 502 with an error message; the UI shows it with Retry and never substitutes canned text.

## Product

- Overview KPIs and site chart, asset register with drawer (service history, custody, labels, bookings), weekly service planner with drag-to-reschedule and AI plan drafting, booking approvals with segregation of duties, audit trail with filters and CSV export, Admin (integrations, roles & permissions).
- Four switchable people/roles: Claire Fontaine (Director, approves), Camille Laurent (Planner), Julien Roche (Coordinator, custody), Paul Girard (Auditor, read-only + audit export).

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.
- Do not publish this project.
- Use no integrations other than Replit AI Integrations.

## Gotchas

- Every new UI string must be added to both `en` and `fr` in `translations.ts` (French is type-checked against the English keys).
- After adding a new lib dependency to the API server, run `pnpm run typecheck:libs` so project references are built.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
