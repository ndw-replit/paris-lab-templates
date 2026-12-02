# HR Request Desk (Kestrel Facilities)

Enterprise front end where Kestrel Facilities HR triages 20 employee requests, routes them (handbook answer, manager decision, HR director decision, budget check), drafts cited replies with AI and approves response packets with segregation of duties. Used as the starting template for live executive workshops. All data is built in (seed file + localStorage); no database, no sign-in, no real external connections.

## Rebrand / reuse in a few minutes

| What | Where |
| --- | --- |
| Branding config (company name, short name, logo initials, email domain, primary/accent/background colours, default language, storage key prefix) | `artifacts/hr-request-desk/src/config/brand.ts` |
| All UI text, complete EN + FR (statuses, actions, roles, routes, tooltips, audit labels) | `artifacts/hr-request-desk/src/i18n/translations.ts` |
| Seed data (requests, handbook, people, packets, integrations, notifications, seed audit entries, app "today" = Fri 27 Nov 2026) | `artifacts/hr-request-desk/src/data/seed.ts` |
| Role permission matrix | `artifacts/hr-request-desk/src/lib/permissions.ts` |
| AI route (the only server route): `POST /api/draft-reply` | `artifacts/api-server/src/routes/draft-reply.ts` (contract in `lib/api-spec/openapi.yaml`) |

Rebrand steps: edit `brand.ts` (colours are applied at runtime as CSS variables), adjust names in `seed.ts` if the people/records change, then use the user menu "Reset workspace" in the app so localStorage picks up the new seed.

## Run & Operate

- Web app workflow: `artifacts/hr-request-desk: web` (preview path `/`)
- API workflow: `artifacts/api-server: API Server` (serves `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas after editing the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI proxy, env `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY`, auto-provisioned, no user key). Model: `gpt-5-mini` with minimal reasoning for speed.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, wouter, Tailwind, shadcn/ui, recharts
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- `lib/integrations-openai-ai-server` — OpenAI client wrapper for Replit AI Integrations

## Architecture decisions

- Client-only state: the seed is loaded into a store persisted in localStorage; "Reset workspace" restores the seed and appends a reset audit entry.
- Audit entries store before/after as typed values (status, route, role, etc.) and are translated at render time, so switching language translates history too.
- What gets approved is a response packet (wording + destination), never the employee's underlying leave, remote-work or training decision. Approved manager-route packets show "Awaiting manager decision".
- Segregation of duties is computed separately from role permissions: the packet's creator or last editor can never approve or reject it.
- AI failures surface the error with a Retry button; there is no canned fallback text.

## Product

- Overview (KPIs 20 / 8 / 9 / 2 / 1, route chart, bulk "prepare response packets"), Request desk (table + drawer with Request / Policy / Response packet tabs), Routing board (lanes + review queue), Audit trail (filters, CSV export), Admin (simulated integrations, permission matrix).
- Four switchable roles: Lea Garnier (HR Director), Amelie Laurent (HR Adviser), Lucie Perrin (HR Coordinator), Paul Girard (Internal Audit).

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.
- Keep every number from the brief exactly (20 requests = 8 handbook + 9 manager + 2 director + 1 budget; HR-15 EUR 600 budget check; HR-16 EUR 1,500 and HR-17 EUR 2,400 director; certificate target 3 working days, payslip 2).
- Receipt dates, manager names, leave dates, employee roles and cumulative training spend are "Not provided" — never invent them.

## Gotchas

- The API server does not use the database; do not add `@workspace/db` imports to its routes (it throws without `DATABASE_URL`).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
