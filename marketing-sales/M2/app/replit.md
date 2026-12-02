# Custom CRM & Pipeline (Kestrel Facilities)

An executive CRM workspace for Kestrel Facilities (Lyon, 4 sites). It is used in live workshops: pipeline overview, accounts and deals, pipeline board, stale-deal recovery queue with approvals and a weekly digest, audit trail, and admin (simulated integrations and permission matrix). All data is built in and kept in the browser. The only server call is the AI "Draft next step".

## Rebrand / reuse in a few minutes

| What | Where |
| --- | --- |
| Branding config (company name, short name, logo initials, email domain, primary/accent/background colours, default language) | `artifacts/crm/src/config/brand.ts` |
| All UI text, complete EN + FR (statuses, actions, roles, permissions included) | `artifacts/crm/src/i18n/translations.ts` |
| Seed data (deals, activity log, accounts, people, notifications, integrations, seeded audit entries, TODAY date) | `artifacts/crm/src/data/seed.ts` |
| Workspace state + localStorage persistence + "Reset workspace" | `artifacts/crm/src/lib/store.tsx` |
| Role permission rules (used by every action) | `artifacts/crm/src/lib/permissions.ts` |
| AI route (the only server route) | `artifacts/api-server/src/routes/ai.ts` (`POST /api/ai/draft-next-step`), contract in `lib/api-spec/openapi.yaml` |

To rebrand: edit `brand.ts` (colours are applied at runtime as CSS variables), then swap names/records in `seed.ts`. After changing `seed.ts`, bump the localStorage version key in the store so browsers drop the old saved state.

## Run & Operate

- Frontend workflow: `artifacts/crm: web` (preview path `/`)
- API workflow: `artifacts/api-server: API Server` (serves `/api`)
- `pnpm --filter @workspace/crm run typecheck` — frontend typecheck
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas after editing `openapi.yaml`
- AI: Replit AI Integrations (OpenAI proxy, no user key). Env `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY` are auto-provisioned. Model `gpt-5-mini` with minimal reasoning (about 3 s per draft).

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind, shadcn/ui, Recharts, wouter
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- No database and no sign-in (by design)

## Architecture decisions

- No database: the workshop template must reset instantly; state is seeded from one file and persisted in localStorage.
- Audit entries store codes (action, status, role, stage) and are translated at render time, so FR/EN switches also translate past entries and before/after values.
- Date maths uses date-only strings in UTC. "Today" is fixed to 2026-11-27 (in seed data); stale means more than 30 days since the last dated customer activity.
- Only dated activities change "last activity". Tasks, next steps, digests and plan approvals never do.
- Integrations (HubSpot, Gmail, Microsoft 365, Replit AI) are simulated cards; nothing external is called except the AI route.

## Product

- Roles: Thomas Petit (CFO, approver), Ines Morel (Sales & Marketing, 3 deals), Nadia Haddad (Customer Service, Clinique Serenval), Paul Girard (Internal Audit, read-only + audit export).
- Recovery plans: Draft → Submitted → Approved/Rejected (reason required); segregation of duties blocks the creator/last editor from approving.

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.
- Do not publish; no integrations other than Replit AI Integrations.

## Gotchas

- Do not run `pnpm dev` at the root; use the workflows.
- Keep the four deal figures exact: €4.13M total, stale €1.55M (Grenoble 46 days, Clinique 58 days on 27 Nov 2026).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
