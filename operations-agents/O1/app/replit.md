# Request Router (Kestrel Facilities)

Web app that routes Kestrel Facilities' operations requests: standard requests go straight to booking, requests over €5,000 or safety-related ones go to a site manager for approval. Front end runs on built-in data (no database, no sign-in); the only server call is the AI "Classify request" route.

## Rebrand / re-skin in a few minutes

| What | Where |
| --- | --- |
| Brand config (company name, short name, app name, logo initials, email domain, primary / accent / background colours, font, default language, localStorage key) | `artifacts/request-router/src/config/brand.ts` |
| Translation file (all UI text, complete EN + FR: statuses, actions, roles, tooltips, audit labels) | `artifacts/request-router/src/i18n/translations.ts` |
| Seed data (people/roles, 50 requests RQ-700–RQ-749 with emails, approvals, bookings, integrations, audit history, notifications, TODAY, RULES) | `artifacts/request-router/src/data/seed.ts` |
| Routing rules (€5,000 threshold, safety rule, 1-working-day booking SLA) | `artifacts/request-router/src/domain/rules.ts` (constants in `RULES` in seed.ts) |
| Role permission matrix + action checks (incl. segregation of duties) | `artifacts/request-router/src/domain/permissions.ts` |
| AI route (POST `/api/classify-request`, model `gpt-5-mini` via Replit AI Integrations) | `artifacts/api-server/src/routes/classify.ts` |
| API contract for the AI route | `lib/api-spec/openapi.yaml` (run codegen after changes) |

Rebrand checklist: edit `brand.ts` (name, initials, domain, colours) → adjust names in `seed.ts` if people/sites change → update any company-specific wording in `translations.ts` → restart the web workflow. Browsers keep the old workspace in localStorage until "Reset workspace" (user menu) or a new `storageKey`.

## Run & Operate

- Web app workflow: `artifacts/request-router: web` (preview path `/`)
- API workflow: `artifacts/api-server: API Server` (serves `/api`)
- `pnpm --filter @workspace/request-router run typecheck` — typecheck the web app
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (Replit-managed, set automatically)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, Tailwind, shadcn/ui, wouter, recharts
- API: Express 5, Zod (`zod/v4`), Orval codegen, OpenAI SDK via Replit AI Integrations
- State: React context persisted to localStorage; "Reset workspace" restores `seed.ts`

## Architecture decisions

- Route (standard / value / safety) is always derived from classification via `rules.ts`, never stored, so KPI counts can't drift from the rules.
- Source status (Gmail open), routing approval status and booking state are three independent fields.
- Audit entries store enum codes (statuses, roles, actions) and are translated at render time, so switching EN/FR re-translates history including before/after values.
- The app clock is pinned to Friday 27 November 2026 (`TODAY` in seed.ts); new timestamps use that date with the current time of day.
- Integrations (Gmail, Microsoft 365, SAP, Replit AI cards) are simulated in the front end; only the AI classification makes a real call.

## Product

- Overview (KPIs, stacked bar by site and route, click-through to filtered inbox), Request inbox (table + drawer with Request / Rule evidence / Routing tabs and AI classification), Routing queue (manager approval, standard booking), Audit trail (filters, CSV export), Admin (integrations, roles & permissions).
- Four switchable people: Claire Fontaine (site manager, approves), Camille Laurent (ops coordinator), Julien Roche (Lyon site coordinator), Paul Girard (auditor, read-only).

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.
- Keep every number from the source CSV exactly (50 requests; RQ-703/717/729 value rule; RQ-708/736/744 safety rule; 6 approvals, 44 standard).
- No external connections other than Replit AI Integrations; no database; no sign-in.

## Gotchas

- Seed changes don't show for a browser that already has saved state: use "Reset workspace" or change `brand.storageKey`.
- `artifacts/api-server` does not use `@workspace/db`; don't import it (it requires `DATABASE_URL`).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
