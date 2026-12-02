# Figma-to-Flow (Kestrel Facilities)

Workshop-ready web app that turns the static Kestrel Fix booking-flow designs into a clickable flow, tracks missing interaction states (readiness checklist) and runs research packs through a Draft → Submitted → Approved/Rejected workflow with segregation of duties and an append-only audit trail.

## Run & Operate

- Web app workflow: `artifacts/figma-to-flow: web` (served at `/`)
- API workflow: `artifacts/api-server: API Server` (served at `/api`) — only hosts the AI route
- `pnpm --filter @workspace/figma-to-flow run typecheck` — typecheck the web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- AI env (auto-provisioned by Replit AI Integrations, no key needed): `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`
- No database is used. All business data lives in the browser (localStorage) and is seeded from one file.

## Rebrand / re-skin in a few minutes

| What | File |
|---|---|
| Company name, short name, logo initials, email domain, primary / accent / background colours, font, default language, sites, the prototyped product's design-file brand | `artifacts/figma-to-flow/src/config/brand.ts` |
| Every UI string, complete English + French (statuses, actions, roles, audit values included) | `artifacts/figma-to-flow/src/i18n/translations.ts` |
| Seed data (people, sites, bookings, screens, gap groups, checklist rows, participants, research packs, integrations, notifications, historical audit entries, releases) | `artifacts/figma-to-flow/src/data/seed.ts` |
| "Today" for the whole app (Friday 27 November 2026) | `artifacts/figma-to-flow/src/lib/clock.ts` |
| Role → permission map (also drives the Admin permission matrix) | `artifacts/figma-to-flow/src/lib/permissions.ts` |
| AI route "Draft research script" (model, prompt) | `artifacts/api-server/src/routes/research.ts` |
| AI API contract | `lib/api-spec/openapi.yaml` (`POST /api/research/draft-script`) |

Colours in `brand.ts` are applied at runtime as CSS variables, so changing the hex values restyles the whole app without touching CSS. After changing seed data, users must click user menu → "Reset workspace" (or clear localStorage) to see it, because changes persist in the browser under a versioned key.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite + Tailwind + shadcn/ui, wouter, recharts
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: Replit AI Integrations (OpenAI-compatible), fast model `gpt-5.4-mini`, JSON-schema structured output

## Architecture decisions

- Frontend-only state: one store persisted to localStorage; "Reset workspace" restores the seed. The audit trail is append-only and survives reset (a reset entry is appended instead).
- Audit entries and before/after values store enum codes; labels are translated at render so switching EN/FR also translates history.
- Permissions are checked both on buttons (disabled + tooltip with the reason) and inside store mutations. Segregation of duties: the creator or last editor of a research pack can never approve/reject it.
- The AI route is the only server route; failures return `{ error }` with HTTP 502 and the UI shows the error with Retry — no canned fallback text.
- Integrations (Figma, Jira, Microsoft 365, Replit AI) on the Admin page are simulated; no external calls.

## Product

- Overview: release selector, KPIs, open gaps by group chart, assign owner / change severity
- Booking flow: 4-screen Kestrel Fix journey, bookings table with Details/Tracking drawer, cancel/move
- Readiness checklist: gap rows, evidence editing, per-screen accessibility checks, large text / high contrast preview
- Research pack: 6 participant slots, 3 tasks (AI draft), results, submit/approve/reject queue
- Audit trail: filters + CSV export; Admin: integrations + permission matrix

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.
- Today's date in the app is Friday 27 November 2026.
- Keep the numbers from the brief exactly (4 screens, 4 gap groups, 10 working days, 3 photos, 6 participants, 3 tasks, BKG-201..203).

## Gotchas

- Do not use root-relative `/api` URLs in the web app other than via the generated client.
- Re-run codegen after any OpenAPI change.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
