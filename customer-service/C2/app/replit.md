# Self-Service Portal (Kestrel Facilities)

Enterprise-style web app used as the starting template for live executive workshops: demand overview and adoption scenarios, customer desk (technician status, visit-change requests, invoice copies, agent handoffs), help content with AI drafting, review queue with approval workflow and segregation of duties, append-only audit trail, and admin (simulated integrations, permission matrix). Front end over built-in data; no database, no sign-in.

## Rebrand / re-skin in a few minutes

| What | Where |
| --- | --- |
| Branding config (company name, short name, logo initials, email domain, primary/accent/background colours, default language, product name) | `artifacts/self-service-portal/src/config/brand.ts` |
| All UI text, English + French (statuses, actions, roles, topics, permissions included) | `artifacts/self-service-portal/src/i18n/translations.ts` |
| Seed data (people, call reasons by month, bookings, invoices, alternative windows, articles, scope facts, change requests, handoffs, integrations, notifications, seed audit entries, "today") | `artifacts/self-service-portal/src/data/seed.ts` |
| Permission matrix and `can()` helper | `artifacts/self-service-portal/src/lib/permissions.ts` |
| AI route (the only server route besides health): `POST /api/ai/draft-help-article` | `artifacts/api-server/src/routes/ai.ts` (contract in `lib/api-spec/openapi.yaml`) |

Rebrand steps: edit `brand.ts` (name, initials, colours, email domain), then adjust company-specific strings in `seed.ts` (people, customers, sites, numbers). Colours are applied at runtime from `brand.ts` to the CSS variables, so `index.css` does not need editing. Changing seed data requires bumping the localStorage key version in the store (or clicking "Reset workspace" in the user menu) so browsers drop the old saved state.

## Run & Operate

- Web: workflow `artifacts/self-service-portal: web` (served at `/`)
- API: workflow `artifacts/api-server: API Server` (served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI proxy, no user API key): env `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` are auto-provisioned.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite + Tailwind + shadcn/ui, wouter, recharts
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: OpenAI SDK via `@workspace/integrations-openai-ai-server`, model `gpt-5.4-mini` (low reasoning effort, returns in ~2-3 s)

## Architecture decisions

- All workspace state (records, scenarios, audit trail, current person, language) lives in the browser's localStorage, seeded from `seed.ts`; "Reset workspace" restores the seed. There is no database.
- Enumerations (statuses, actions, roles, topics) are stored as codes and translated at render time, so audit-trail entries and before/after values switch language with the UI toggle.
- Every state change goes through one store whose actions also append the audit entry, so no action can bypass the audit trail. The audit trail is append-only (no edit/delete paths).
- Segregation of duties: whoever created or last edited an item cannot approve or reject it; the rule is shown on screen when it blocks someone.
- Approving a visit-change request only marks it ready for agent processing (the source booking never changes); approving an article never publishes it.
- Integrations on the Admin page are simulated (no external calls). The AI draft is the only server call; failures show the error and a Retry button, never fallback text.

## Product

- Overview: month selector (default October 2026), KPIs (10,050 calls; 7,510 in scope; 75% addressable; 628 h), call-reason bars that filter the table, adoption slider, saved scenarios.
- Customer desk: reference lookup, technician status, visit-change requests (from the two alternative windows), invoice copy download, agent handoffs.
- Help content: three topics, AI "Draft with AI", edit, submit; drawer with Source facts / Article / History.
- Review queue, Audit trail (filters + CSV export), Admin (Integrations, Roles & permissions).
- Roles: Nadia Haddad (Customer Service Lead), Elise Bernard (Service Agent), Camille Laurent (Knowledge Editor), Paul Girard (Internal Auditor, read-only).

## User preferences

- UI must never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder.
- Keep the given numbers exact (call reasons October 2026, BK-2601/BK-2602, INV-4471/INV-4472, HC-01..03).
- Do not publish; no integrations other than Replit AI Integrations.

## Gotchas

- Do not change the OpenAPI `info.title`; it controls generated file names.
- After editing `lib/api-spec/openapi.yaml`, rerun codegen before using new types.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
