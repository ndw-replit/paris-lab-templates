# Training & Certification Tracker — Kestrel Facilities

Enterprise web app that tracks expiring training and certifications, plans renewals through a Draft → Submitted → Approved/Rejected workflow with segregation of duties, keeps an append-only audit trail, and drafts manager renewal briefs with AI. Used as the starting template for live executive workshops.

## Rebrand / re-skin in minutes (where things live)

| What | File |
| --- | --- |
| Branding config (company name, short name, logo initials, email domain, primary/accent/background colours, default language, storage key) | `artifacts/training-tracker/src/config/brand.ts` |
| Brand colours → CSS variables at startup | `artifacts/training-tracker/src/lib/theme.ts` (reads brand.ts) |
| All UI text, complete English + French | `artifacts/training-tracker/src/i18n/translations.ts` |
| Seed data (people/roles, training records, technicians, planning owners, providers, course calendar, renewal plans, integrations, audit seed, notifications, "today" = 2026-11-27) | `artifacts/training-tracker/src/data/seed.ts` |
| Business rules (expiry/alerts, technician matching, requirements policy, clashes, permission matrix, segregation of duties) | `artifacts/training-tracker/src/lib/domain.ts` |
| Workspace state (localStorage persistence, audit append, reset) | `artifacts/training-tracker/src/state/workspace.tsx` |
| AI route (the only server route): `POST /api/ai/renewal-brief` | `artifacts/api-server/src/routes/ai.ts` (contract in `lib/api-spec/openapi.yaml`) |

Rebrand = edit `brand.ts` (and, if the company name appears in copy, `translations.ts`). New scenario data = edit `seed.ts`; users get it after "Reset workspace" (or change `brand.storageKey` to force a fresh load).

## Run & Operate

- Web app workflow: `artifacts/training-tracker: web` (served at `/`)
- API workflow: `artifacts/api-server: API Server` (served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas after editing the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI, `gpt-5.4-mini`); env vars `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY` are provisioned automatically. No database is used.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, wouter, shadcn/ui, recharts, framer-motion
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI

## Architecture decisions

- Front end over built-in data: all records come from `seed.ts`; edits persist in localStorage only. No database, no sign-in, no external connections.
- Integrations on the Admin page (Workday, Microsoft 365, SAP, Replit AI) are simulated cards; Refresh only updates local state and writes an audit entry.
- Employee ↔ technician links use exact full-name matches only; with no match, coverage is shown as Unknown (never compliant).
- Audit entries store typed before/after values (status, role, integration status, date, text) so they translate at render time.
- The AI route returns an error (never canned text) when the model call fails; the UI shows the error with Retry.

## Product

- Overview: as-of date (default 27 Nov 2026), 30/60/90-day window, KPI cards, December expiries by course, weekly expiry histogram, earliest renewal.
- Certification register with filters and a drawer (Evidence, Requirements, Renewal) plus a Technician coverage view.
- Renewal planner: calendar of expiries, course sessions and proposed bookings; queue with submit/approve/reject; clash and after-expiry warnings.
- Audit trail with filters and CSV export (Internal Audit only).
- Admin: Integrations and the Roles & permissions matrix.
- Roles: Lea Garnier (HR Director, approves), Amelie Laurent (Training Coordinator), Claire Fontaine (Field Operations Director, operational plans only), Paul Girard (Internal Audit, read-only + audit export).

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder anywhere in the UI.
- Keep every number from the source data exactly (10 tracked records, 9 December expiries: 4 Working at height, 2 F-gas, 2 First aid, 1 BR).

## Gotchas

- An unrelated "Budget vs Actuals Cockpit" artifact registered from a hidden `.local/...` folder also claims preview path `/`; it is not part of this project.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
