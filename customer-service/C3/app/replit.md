# QA Scorer (Kestrel Facilities)

Conversation quality-review workspace: score support conversations on a five-criterion rubric, draft scores and coaching with AI, route scorecards through approval, plan coaching sessions and keep an append-only audit trail. Used as the starting template for live executive workshops.

## Rebrand / adapt in a few minutes

| What | Where |
| --- | --- |
| Brand config (company name, short name, product name, logo initials, email domain, primary/accent/background colours, default language) | `artifacts/qa-scorer/src/config/brand.ts` |
| All UI text, complete English + French (statuses, actions, roles, criteria included) | `artifacts/qa-scorer/src/i18n/translations.ts` |
| Seed data (people, conversations/transcripts, review assignments, integrations, notifications, initial audit entries) | `artifacts/qa-scorer/src/data/seed.ts` |
| Role permission matrix | `artifacts/qa-scorer/src/lib/permissions.ts` |
| AI route ("Score and draft coaching") — rubric prompt, model, evidence guard | `artifacts/api-server/src/routes/ai.ts` (`POST /api/ai/score-draft`) |
| AI request/response contract | `lib/api-spec/openapi.yaml` (run codegen after edits) |

Theme colours are applied at runtime from the brand config onto the CSS variables, so changing the hex values in `brand.ts` recolours every screen. `src/index.css` only holds the base theme.

## Run & Operate

- Frontend workflow: `artifacts/qa-scorer: web` (served at `/`)
- API workflow: `artifacts/api-server: API Server` (served at `/api`; only the AI route plus `/healthz`)
- `pnpm --filter @workspace/qa-scorer run typecheck` — frontend typecheck
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI-compatible, Replit-managed; env `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY` set automatically). No database, no sign-in.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind, shadcn/ui, recharts, wouter
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: `@workspace/integrations-openai-ai-server` (model `gpt-5.4-mini`, JSON-schema output)

## Architecture decisions

- All app state is client-side: seeded from `seed.ts`, persisted to localStorage; "Reset workspace" in the user menu restores the seed. The AI route is the only server call.
- App clock is fixed to Friday 27 November 2026 (real time of day) so timestamps match the scenario.
- Segregation of duties: whoever last edited or submitted a review cannot approve/reject it; checked before the role check so the screen explains it.
- The AI route drops any evidence quote that is not found verbatim in the transcript and marks that criterion as "evidence missing" — evidence must never be invented. On failure the UI shows the error with Retry; there is no canned fallback text.
- Audit entries store enum keys (status, action, role) and are translated at render time, so EN/FR switching also translates history.

## Product

- Overview: KPIs (conversations, fully scored, approved, priority cases), mean approved score per criterion, criterion and priority filters, review owner assignment.
- Conversation reviews: table + drawer (Transcript / Scorecard / Coaching), AI draft, save and submit with completeness checks.
- Coaching planner: Planned / Scheduled / Complete board, created from approved reviews only.
- Review approvals: side-by-side transcript and scorecard, approve / reject (reason) / return to draft.
- Audit trail (filters, CSV export, append-only) and Admin (simulated integrations with refresh, role permission matrix).

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.
- Keep every number from the brief exact (5 conversations, 2 priority cases, five criteria, total out of 25).
- Integrations are simulated; only Replit AI Integrations is real. Do not publish without being asked.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
