# Triage Desk

Triage Desk is a bilingual (EN/FR) support-triage workspace for Kestrel Facilities: agents, a problem coordinator, a customer service lead and an internal auditor sort the retained ticket extract, group repeated E14 boiler faults into one problem record, draft replies with AI and move them through an approval workflow with a full audit trail.

## Rebrand / localise in a few minutes

| What | Where |
| --- | --- |
| Brand config (company name, short name, logo initials, email domain, primary/accent/background colours, font, default language) | `artifacts/triage-desk/src/config/brand.ts` |
| All UI text, complete English + French (statuses, actions, roles included) | `artifacts/triage-desk/src/i18n/translations.ts` |
| Seed data (tickets, people, problem record, integrations, seed audit entries, snapshot date) | `artifacts/triage-desk/src/data/seed.ts` |
| Role permission matrix (used by UI checks and the Admin matrix) | `artifacts/triage-desk/src/lib/permissions.ts` |
| AI "Draft reply" route (the only server route) | `artifacts/api-server/src/routes/ai.ts` (`POST /api/ai/draft-reply`) |
| AI route contract | `lib/api-spec/openapi.yaml` (run codegen after changes) |

To rebrand: edit `brand.ts` only. To change wording: edit `translations.ts` (keep the `en` and `fr` keys in sync). To change the data: edit `seed.ts`, then use "Reset workspace" in the user menu (or clear localStorage) so the browser picks up the new seed.

## Run & Operate

- Web app workflow: `artifacts/triage-desk: web` (served at `/`)
- API workflow: `artifacts/api-server: API Server` (served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI, Replit-managed, no API key): env `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY` are provisioned automatically.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, Tailwind, shadcn/ui, recharts, wouter
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: OpenAI SDK via `lib/integrations-openai-ai-server`

## Architecture decisions

- No database and no sign-in: all state is seeded from `seed.ts` and persisted in the browser's localStorage; "Reset workspace" restores the seed.
- The only server call is the AI draft. Integrations (HubSpot, Jira, Gmail, Replit AI) on the Admin page are simulated in the browser; nothing is sent to external systems.
- Waiting hours are a fixed source snapshot (27 Nov 2026 15:30), never a running clock. New actions are timestamped with an app clock that starts at the snapshot time and advances with real elapsed time since the last reset.
- State stores raw keys (status, role, action); text is translated at render time so audit entries switch language too.
- AI drafts use a fast model (`gpt-5.4-mini`); drafts in non-Latin script are regenerated once, then surfaced as an error (the UI shows the error with Retry, never canned text).

## Product

- Overview, Ticket desk, Problems (PR-E14), Reply approvals, Audit trail, Admin (Integrations, Roles & permissions).
- Four roles (Nadia Haddad lead, Camille Laurent agent, Julien Mercier coordinator, Paul Girard auditor) with role switcher; disabled actions show a tooltip.
- Draft → Submitted → Approved/Rejected with segregation of duties (maker cannot approve).

## Gotchas

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in UI text.
- Keep the queue numbers exact: source queue 60, 16 retained tickets, 7 over 4 hours, 9 E14 schools.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
