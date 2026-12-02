# Campaign Launchpad

Enterprise campaign workspace for Kestrel Facilities (Lyon): scores school leads from the "Warm classrooms, lower bills" HVAC campaign, builds the landing page and savings calculator, ranks the weekly top-five call queue, and routes a weekly outreach pack through Draft → Submitted → Approved/Rejected with a full audit trail. Front end over built-in data (browser localStorage); the only server route is the AI "Draft call openers".

## Rebrand / reuse in a few minutes

| What | Where |
| --- | --- |
| Brand config (company name, short name, logo initials, email domain, primary/accent/background colours, default language, app name) | `artifacts/campaign-launchpad/src/config/brand.ts` |
| Translations (complete EN + FR, every UI string incl. statuses, actions, roles) | `artifacts/campaign-launchpad/src/i18n/translations.ts` |
| Seed data (people, campaigns, leads, activities, packs, scenarios, integrations, notifications, initial audit trail) | `artifacts/campaign-launchpad/src/data/seed.ts` |
| AI route (`POST /api/ai/call-openers`, Replit AI Integrations / OpenAI, model `gpt-5.4-mini`) | `artifacts/api-server/src/routes/ai.ts` |
| API contract for the AI route | `lib/api-spec/openapi.yaml` (run codegen after changes) |
| Permission matrix (single source for role checks) | `artifacts/campaign-launchpad/src/lib/permissions.ts` |
| Lead scoring / calculator maths | `artifacts/campaign-launchpad/src/lib/scoring.ts`, `src/lib/calculator.ts` |

To rebrand: edit `brand.ts` (theme colours are applied at runtime from it), then adjust names/records in `seed.ts`. Bump the localStorage key version in the store if the seed shape changes, or use "Reset workspace" in the user menu.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm --filter @workspace/campaign-launchpad run typecheck` — typecheck the web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (Replit-managed, set automatically). No database is used.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, wouter, Tailwind, shadcn/ui, recharts
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: `@workspace/integrations-openai-ai-server` (Replit AI Integrations)

## Architecture decisions

- No database and no sign-in: all state lives in localStorage, seeded from `seed.ts`; "Reset workspace" restores the seed.
- The app clock is fixed to Friday 27 November 2026 (real time-of-day) so dates, weeks (W48 = 23–29 Nov) and days-left stay consistent with the brief.
- Audit entries store codes (action, role, status, outcome) and are translated at render time, so switching EN/FR also translates history.
- Segregation of duties: the creator or last editor of an outreach pack can never approve/reject it, on top of the role check.
- Integrations (HubSpot, Gmail, Google Analytics, Microsoft 365, Replit AI) are simulated status cards; only Replit AI is actually called.

## Product

- Overview KPIs (20 leads, 3 call requests, meetings vs 40-meeting goal by 31 Jan 2027, €25k budget), intent and region charts that filter an inline call queue.
- Leads table with filters and a drawer (Profile, Activity, Opener).
- Campaign builder with live landing-page preview, call-request form that creates leads, and savings calculator (600 pupils → €12,000/yr, 24-month payback).
- Call queue: weekly top-five ranking, outreach-pack editor with AI-drafted openers, approval drawer, separate meeting recording.
- Audit trail (filter + CSV export, append-only) and Admin (Integrations, Roles & permissions).

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.
- Keep every number from the brief exact (scores, top five, calculator, goal, budget).

## Gotchas

- Do not add canned fallback text for AI output; failures must show the error and a Retry button.
- Pointers: see the `pnpm-workspace` skill for workspace structure and package details.
