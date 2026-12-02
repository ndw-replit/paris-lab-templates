# Prospect POC Studio

Kestrel Facilities' studio for assembling prospect proof-of-concept walkthroughs from reusable modules, routing each walkthrough pack through approval (with segregation of duties), and presenting approved guided walkthroughs in executive meetings. Front end over built-in data (localStorage), EN/FR, four switchable roles, one AI route.

## Run & Operate

- Web app: workflow `artifacts/prospect-poc-studio: web` (served at `/`)
- API (only the AI route): workflow `artifacts/api-server: API Server` (served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/prospect-poc-studio run typecheck` — web app only
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- No database is used. AI uses Replit AI Integrations (OpenAI proxy); env vars `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY` are auto-provisioned.

## Rebrand / re-skin in a few minutes (where things live)

- **Branding config** — `artifacts/prospect-poc-studio/src/config/branding.ts`: company name, short name, product name, logo initials, email domain, primary / accent / background colours, default language. Colours are applied as CSS variables at runtime from this file; every screen reads names, initials and emails from it.
- **Translations** — `artifacts/prospect-poc-studio/src/i18n/translations.ts`: every UI string, complete `en` and `fr` (statuses, actions, roles, modules, audit fields, toasts, tooltips, empty states, CSV headers).
- **Seed data** — `artifacts/prospect-poc-studio/src/data/seed.ts`: people/roles, prospects, preparation, configurations and versions, walkthrough packs, audit entries, notifications, integrations. It re-exports the permission matrix from `src/data/permissions.ts` and builds module templates (scenario metrics, widgets, tour steps) from `src/data/modules.ts`. Changes persist in localStorage under a versioned key; user menu → "Reset workspace" restores this seed.
- **AI route** — `artifacts/api-server/src/routes/talk-track.ts` (`POST /api/talk-track/draft`) with prompt + model in `artifacts/api-server/src/lib/talkTrack.ts`. Contract in `lib/api-spec/openapi.yaml`; the front end calls the generated `useDraftTalkTrack` hook.
- Full functional spec used for the first build: `.local/briefs/prospect-poc-studio-spec.md`.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, Tailwind, shadcn/ui, wouter, recharts, date-fns
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: Replit AI Integrations for OpenAI (`gpt-5.4-mini`, fast)

## Architecture decisions

- Front-end-only state: one store persisted to localStorage, seeded from `seed.ts`. The only server call is the AI talk-track draft; nothing is stored server-side.
- App clock is fixed to Friday 27 November 2026 (time of day from the real clock) so "upcoming" / "due within 2 days" and audit timestamps stay consistent with the seed.
- Audit entries store codes (action, status, role, field) and are translated at render/export time, so switching language translates history too. Entries are append-only.
- Segregation of duties: the creator or last editor of a walkthrough pack can never approve/reject it, on top of the role permission check.
- AI failures surface the error and a Retry button; there is no fallback text.

## Product

- Overview (KPIs, meeting calendar, packs-by-status chart), Prospect pipeline, POC builder (5 modules, per-prospect configurations and named versions, Screen and Guided tour previews), Walkthrough packs (Tour / Talk track / Review, approval workflow, full-screen guided walkthrough), Audit trail (filters, CSV export), Admin (simulated integrations, role permission matrix).

## User preferences

- No database, no sign-in, no real external integrations besides Replit AI Integrations.
- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI (nor French equivalents).
- Keep every seed number exactly as specified by the user (see the spec file).

## Gotchas

- `previewPath` of the web app is `/`; use `import.meta.env.BASE_URL` for links.
- After changing `lib/api-spec/openapi.yaml`, re-run codegen before using new types.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
