# Account Brief Builder (Kestrel Facilities)

Executive web app where sales, operations and finance leaders assemble an evidence-backed, one-page account brief before a renewal meeting, route it through approval, and keep a full audit trail. Front end over built-in data (no database, no sign-in); the only server call is AI brief drafting.

## Rebrand / reconfigure in a few minutes

| What | Where |
| --- | --- |
| Branding config (company name, short name, logo initials, email domain, primary/accent/background colours, default language) | `artifacts/account-brief-builder/src/config/brand.ts` |
| Translation file (all UI text, complete `en` + `fr`) | `artifacts/account-brief-builder/src/i18n/translations.ts` |
| Seed data (people, accounts, deals, evidence, meetings, briefs, integrations, notifications, audit history, `TODAY`) | `artifacts/account-brief-builder/src/data/seed.ts` |
| Permission matrix (also rendered on Admin > Roles & permissions) | `artifacts/account-brief-builder/src/lib/permissions.ts` |
| AI route (`POST /api/briefs/draft`) | `artifacts/api-server/src/routes/briefs.ts` (route) and `artifacts/api-server/src/lib/brief-drafter.ts` (prompt, model, JSON schema) |
| API contract | `lib/api-spec/openapi.yaml` (run codegen after changes) |

Rebrand = edit `brand.ts` only (colours are applied to CSS variables at runtime). New customer scenario = edit `seed.ts` (+ any new UI strings in `translations.ts`). Workspace state lives in browser localStorage; the user menu's "Reset workspace" restores the seed.

## Run & Operate

- Web app workflow: `artifacts/account-brief-builder: web` (served at `/`)
- API workflow: `artifacts/api-server: API Server` (served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI, Replit-managed, no API key): env `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, Tailwind, shadcn/ui, wouter, recharts
- API: Express 5, Zod validation from OpenAPI (Orval codegen)
- AI: `gpt-5.4-mini` via `@workspace/integrations-openai-ai-server`, structured JSON output

## Architecture decisions

- No database by design: all records are seeded from one file and persisted per browser in localStorage, so workshop attendees each get an isolated workspace.
- The app's "today" is the `TODAY` constant in seed data (Friday 27 November 2026), not the system clock; new audit timestamps use that date with the current time of day.
- Audit entries store codes (action, status, role, person ids, ISO dates) and are translated at render time, so EN/FR switches apply inside audit history and before/after values.
- The AI route never returns fallback text: on failure it returns 502 `{ error }` and the UI shows the error with Retry. The server drops evidence ids that were not supplied and forces uncited points to `unresolved`.

## Product

Overview, Accounts, Brief builder, Meeting planner, Audit trail, Admin (Integrations, Roles & permissions). Four roles (CFO, Sales & Marketing Director, Field Operations Director, Internal Audit) with permission-checked actions and segregation of duties on brief approval.

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder anywhere in the UI.
- Keep every seeded business number exactly as supplied by the customer.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
