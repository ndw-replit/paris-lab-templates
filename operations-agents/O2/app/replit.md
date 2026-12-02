# Dispatch Board — Kestrel Facilities

A dispatch control web app for Kestrel Facilities: review tomorrow's crew schedule, catch crew/skill/vehicle conflicts, draft and approve dispatch change proposals (with segregation of duties), keep an immutable audit trail, and view simulated integrations. Built-in data only (localStorage), EN/FR, no sign-in.

## Rebrand / customise in minutes

| What | Where |
| --- | --- |
| Brand config (company name, short name, logo initials, email domain, primary/accent/background colours, default language, app name) | `artifacts/dispatch-board/src/config/brand.ts` — the only file to change for a rebrand; colours are pushed into CSS variables at startup |
| All UI text, complete English + French (incl. status, action, role names) | `artifacts/dispatch-board/src/i18n/translations.ts` |
| Seed data (jobs, crews, vehicles, assets, external options, people/roles, proposals, audit seed, integrations) | `artifacts/dispatch-board/src/data/seed.ts` |
| Workspace store (localStorage key `kestrel-dispatch-board:workspace:v1`, all write actions + audit entries) | `artifacts/dispatch-board/src/store/index.ts` |
| Bell notifications (3–5, derived live from conflicts, proposals and integrations) | `Notifications` in `artifacts/dispatch-board/src/components/app-shell.tsx` |
| Constraint checks (area, skill, vehicle, overlap) | `artifacts/dispatch-board/src/lib/checks.ts` |
| Permission matrix (role x action) | `artifacts/dispatch-board/src/lib/permissions.ts` |
| App clock ("today" = Fri 27 Nov 2026 + real time of day) | `artifacts/dispatch-board/src/lib/clock.ts` |
| AI route (the only server route): `POST /api/ai/suggest-fix` | `artifacts/api-server/src/routes/ai.ts` (contract in `lib/api-spec/openapi.yaml`) |

After changing `lib/api-spec/openapi.yaml`, run `pnpm --filter @workspace/api-spec run codegen`.

## Run & Operate

- Workflows: `artifacts/dispatch-board: web` (frontend at `/`), `artifacts/api-server: API Server` (`/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/dispatch-board run typecheck` — frontend typecheck
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (set automatically by Replit AI Integrations; no user key). No database is used.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind, shadcn/ui, wouter, recharts, TanStack Query (generated hooks)
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: Replit AI Integrations (OpenAI-compatible), model `gpt-5.4-mini` with low reasoning effort for fast drafts

## Architecture decisions

- Front end over built-in data: all workspace state lives in a client store persisted to localStorage; "Reset workspace" restores `seed.ts`. No database.
- Conflicts are always derived from state by the constraint engine, never stored, so every change is rechecked.
- Drag/edit never changes the approved schedule: they create Draft proposals; approval applies only changes whose rechecked constraints all pass. Fixes relying on unconfirmed external resources (rental van, subcontractor) stay red until confirmed and approved.
- Audit entries are stored as structured keys/values and translated at render time, so the EN/FR toggle also translates past entries.
- The AI route validates model output: unknown resource ids are dropped and any external option used is always listed as an explicit dependency. Failures return an error (never canned text).

## Product

- Overview KPIs and conflicts-by-reason chart, Dispatch board with crew lanes and drag-to-draft, Resources proposals, Fix approvals with compare view, Audit trail with CSV export, Admin (integrations + permission matrix).
- Four roles (Director approves; Dispatcher drafts/submits and updates progress; Fleet manager drafts vehicle allocations; Auditor read-only + export).

## Gotchas

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI (both languages).
- The seed for 28 Nov 2026 must yield exactly 20 jobs, 6 crews, 3 conflicts (JOB-906, JOB-912, JOB-913), 17 clear.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
