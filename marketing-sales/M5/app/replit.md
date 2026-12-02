# Content & SEO Studio (Kestrel Facilities)

Content & SEO Studio is an enterprise web app where Kestrel Facilities' marketing team diagnoses website traffic losses (Sep → Oct 2026), plans and drafts content refreshes (with an AI "Draft refresh" button), routes them through a governed approval workflow and keeps an append-only audit trail. It is used as the starting template for live executive workshops.

## Run & Operate

- Web app workflow: `artifacts/content-studio: web` (served at `/`)
- API workflow: `artifacts/api-server: API Server` (served at `/api`; only route used by the app is the AI draft route)
- `pnpm run typecheck`: full typecheck across all packages
- `pnpm --filter @workspace/content-studio run typecheck`: typecheck the web app only
- `pnpm --filter @workspace/api-spec run codegen`: regenerate API hooks and Zod schemas from the OpenAPI spec
- AI env (auto-provisioned by Replit AI Integrations, never set by hand): `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`

## Rebrand in a few minutes (key files)

- **Brand config (one file):** `artifacts/content-studio/src/config/brand.ts`. It holds the company name, short name, logo initials, email domain, primary/accent/background colours and default language. Colours are applied at runtime by `src/lib/theme.ts`, so editing `brand.ts` rebrands every screen. `index.css` only holds fallback tokens.
- **Translations (one file):** `artifacts/content-studio/src/i18n/translations.ts`. It holds the complete English and French UI text, including status, action, role and permission names. Every key must exist in both languages.
- **Seed data (one file):** `artifacts/content-studio/src/data/seed.ts`. It holds the people, website pages and traffic, editorial checklists, live baseline content, refresh items, integrations, notifications, seeded audit entries and `TODAY` (2026-11-27). Changes persist in localStorage. The user menu's "Reset workspace" restores this seed.
- **AI route (the only server route used):** `artifacts/api-server/src/routes/ai.ts` handles `POST /api/ai/draft-refresh`. Its contract is in `lib/api-spec/openapi.yaml` (`draftRefresh`), and the frontend calls it through the generated `useDraftRefresh` hook. The AI prompt mentions the company's cities, so update it when rebranding.
- **Permissions matrix:** `artifacts/content-studio/src/lib/permissions.ts`. Every gated button and the Admin page's "Roles & permissions" tab read from it.
- **Client store and audit writer:** `artifacts/content-studio/src/store/workspace.tsx` and `src/lib/audit.ts`. Workflow rules, including segregation of duties, live in `src/lib/workflow.ts`.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, wouter, Tailwind, shadcn/ui, recharts, framer-motion
- API: Express 5 with one AI route through Replit AI Integrations (OpenAI, `gpt-5.4-mini`, JSON-schema output)
- No database and no sign-in. All app state is client-side in localStorage.

## Architecture decisions

- Pure front end over built-in data. The integration cards (HubSpot, Google Analytics, Search Console, Microsoft 365, Replit AI) only show status. Their Refresh buttons don't connect to any external system.
- The editorial SEO score is always computed as 20 × the number of criteria met, never stored. Changing the checklist never touches traffic or rank.
- Audit entries store codes (action, status, field), not text. They are translated when shown, so EN/FR switching also translates history and before/after values.
- Segregation of duties: the creator or last editor of a refresh can never approve or reject it. When both rules apply, the screen shows the segregation-of-duties reason because it is more specific than the role reason.
- The AI route never returns fallback text. Failures return 502 with an error message, and the UI shows a Retry button.

## Product

- Overview: KPIs (8,000 → 5,480 visits, −2,520, −31.5%, 3 pages over 20%), grouped and ranked charts, and a drop-threshold preview
- Page performance: sortable and filterable table. The drawer has Traffic, Checklist and Evidence tabs (measured facts vs hypothesis).
- Refresh editor: content editing, preview, versions, submit, AI draft, and an approval drawer with a version comparison
- Editorial planner: Backlog, Draft, Submitted and Approved board plus a calendar. Ines can export an approved content pack.
- Audit trail: filters and CSV export (Internal Audit only). Entries can't be edited or deleted.
- Admin: integration cards and the roles & permissions matrix

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI (nor French equivalents).
- Keep every given traffic number and score exact; invented records must not contradict them.
- No live publishing action; no external integrations other than Replit AI Integrations.

## Gotchas

- In `openapi.yaml`, quote any description that contains `#`; otherwise YAML treats the rest as a comment and truncates it.
- Do not change the OpenAPI `info.title` (it controls generated file names).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
