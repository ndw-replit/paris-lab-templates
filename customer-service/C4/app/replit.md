# SLA & Backlog Dashboard (Kestrel Facilities)

Executive SLA and backlog dashboard for a facilities and field-services company: October 2026 queue SLA performance, current ticket risk, backlog planning with a storm scenario, an action-plan approval workflow with segregation of duties, an audit trail and an admin area. Used as a starting template for live executive workshops.

## Rebrand / re-skin in minutes (single-file sources of truth)

| What | File |
| --- | --- |
| Brand config (company name, short name, logo initials, email domain, primary/accent/background colours, default language, app name) | `artifacts/sla-dashboard/src/config/brand.ts` |
| All UI text, English + French (statuses, actions, roles, permissions, toasts, empty states) | `artifacts/sla-dashboard/src/i18n/translations.ts` |
| Seed data (queues + October SLA, current tickets, people/roles, technicians, planner assumptions, action plans, audit entries, notifications, integrations) | `artifacts/sla-dashboard/src/data/seed.ts` |
| Permission matrix (drives both behaviour and the Admin > Roles & permissions tab) | `artifacts/sla-dashboard/src/lib/permissions.ts` |
| SLA maths (headroom, overrun, hours remaining, risk, age buckets, storm demand/uncovered) | `artifacts/sla-dashboard/src/lib/sla.ts` |
| AI route (the only server route): `POST /api/ai/risk-note` | `artifacts/api-server/src/routes/ai.ts` (prompt + model in `artifacts/api-server/src/lib/riskNote.ts`) |
| AI API contract | `lib/api-spec/openapi.yaml` (run codegen after edits) |

Rebrand checklist: edit `brand.ts` (colours are applied at runtime to the theme), adjust company-specific strings in `translations.ts` if any, swap records in `seed.ts`, then users click user menu > "Reset workspace" to load the new seed (data is cached in the browser's localStorage).

## Run & Operate

- Frontend workflow: `artifacts/sla-dashboard: web` (Vite, served at `/`)
- API workflow: `artifacts/api-server: API Server` (Express, served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI-compatible, no user API key): env `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (auto-provisioned)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, wouter, Tailwind, shadcn/ui, recharts
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: `@workspace/integrations-openai-ai-server` (model `gpt-5.4-mini`, reasoning effort none, JSON output)

## Architecture decisions

- No database and no sign-in: all state lives in a client-side store seeded from `seed.ts` and persisted to localStorage; "Reset workspace" restores the seed.
- Audit entries, notifications and statuses store keys (not display text) so they render translated in the current language, including before/after values.
- Segregation of duties: the creator or last editor of an action plan can never approve or reject it; changing a plan's owner counts as an edit.
- Integrations (HubSpot, Microsoft 365, Jira, Replit AI) are simulated cards only; Refresh never calls an external system.
- "Today" is Friday 27 Nov 2026; current ticket clocks are frozen at the 09:00 snapshot.

## Product

- Overview (October 2026 / Current snapshot), Queue desk, Backlog planner (storm switch, capacity slider, on-call technician, save as plan), Action approvals, Audit trail (filter + CSV export), Admin (Integrations, Roles & permissions).
- Four roles via header switcher: Nadia Haddad (Customer Service Lead), Julien Mercier (Duty Manager), Claire Fontaine (Field Operations Planner), Paul Girard (Internal Auditor, read-only).
- AI "Draft risk note" drafts an editable queue action plan in the current UI language; errors show a Retry button, never canned text.

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder anywhere in the UI.
- Keep every given number exactly (October SLA table, current tickets, planner assumptions).

## Gotchas

- After changing `seed.ts`, existing browsers keep their localStorage copy until "Reset workspace" is clicked.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
