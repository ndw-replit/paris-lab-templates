# Visit Scheduler (Kestrel Facilities)

Enterprise web app for executive workshops: service schedulers match visit requests to technicians strictly by skill and area, surface coverage gaps, draft gap cover with AI, and route booking proposals through Draft → Submitted → Approved/Rejected with segregation of duties, an append-only audit trail, EN/FR UI and simulated integrations. Front end over built-in seed data (localStorage); no database, no sign-in.

## Rebrand / re-skin in minutes — where things live

- **Brand config (single file):** `artifacts/visit-scheduler/src/config/brand.ts` — company name, short name, logo initials, email domain, primary/accent/background colours, default language. Colours are applied to CSS variables at runtime from this file; do not hard-code brand hex values elsewhere.
- **Translations (single file, EN + FR):** `artifacts/visit-scheduler/src/i18n/translations.ts` — every UI string, including status, action, role, gap-reason and integration names used in audit entries.
- **Seed data (single file):** `artifacts/visit-scheduler/src/data/seed.ts` — "today" (Fri 27 Nov 2026), the 20 visit requests, 8 technicians, 4 operations requests, people/roles, integration cards, notifications, seeded audit entries and initial booking proposals. User changes persist in localStorage; "Reset workspace" (user menu) restores this seed.
- **AI route (the only server route):** `artifacts/api-server/src/routes/ai.ts` — `POST /api/ai/gap-resolution`, uses Replit AI Integrations (OpenAI, `gpt-5.4-mini`, no user API key). Contract in `lib/api-spec/openapi.yaml`; frontend calls the generated `useDraftGapResolution` hook.
- **Domain logic:** `artifacts/visit-scheduler/src/domain/` — matching rule, permission matrix, store/reducer.
- **Original brief:** `.local/briefs/visit-scheduler-brief.md` — client requirements verbatim plus binding implementation decisions.

## Run & Operate

- Web app workflow: `artifacts/visit-scheduler: web` (served at `/`)
- API workflow: `artifacts/api-server: API Server` (served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas after changing the OpenAPI spec
- Env (auto-provisioned): `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, Tailwind, shadcn/ui, wouter, recharts
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: `lib/integrations-openai-ai-server` (Replit AI Integrations proxy)

## Architecture decisions

- Matching = same area AND skill only; never widen the area. Out-of-area technicians appear only as explicit, approval-requiring cross-area cover.
- AM/PM is a preference window: multiple jobs for one technician in the same window are flagged tentative (no durations or travel data exist), never confirmed capacity.
- Approval only readies a proposal for customer confirmation; it never books a subcontractor or sends a reminder. Operations requests (RQ-xxx) are reference context, never approved spend.
- Audit entries store enumerated values as keys and translate at render, so EN/FR switching translates history too.
- AI failures surface the server error with Retry; there is no canned fallback text by design.

## Product

Pages: Overview, Requests, Schedule & gaps, Booking approvals, Audit trail, Admin (Integrations, Roles & permissions). Four roles via header switcher: Field Operations Lead (approves), Service Scheduler (matching, booking proposals, reminders), Procurement Coordinator (gap cover, AI draft, links ops requests), Internal Auditor (read-only, exports audit).

## Gotchas

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in UI text (client rule).
- Keep every seed number exact (20 requests, 17 matches, 3 gaps: VR-07, VR-14, VR-18).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
