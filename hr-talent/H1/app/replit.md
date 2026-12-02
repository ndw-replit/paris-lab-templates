# Onboarding Hub (Kestrel Facilities)

A web workspace where HR, onboarding coordinators, team managers and internal audit prepare the December 2026 new starters: readiness, buddies, safety training, a first-week planner, an approval workflow with segregation of duties, an audit trail, and AI-drafted handbook answers that cite their sources. Used as the starting template for live executive workshops.

## Run & Operate

- Web app workflow: `artifacts/onboarding-hub: web` (served at `/`)
- API workflow: `artifacts/api-server: API Server` (serves `/api`, only used for the AI handbook route)
- `pnpm --filter @workspace/onboarding-hub run typecheck` — typecheck the web app (also fails if a French translation key is missing)
- `pnpm --filter @workspace/api-server run typecheck` — typecheck the API server
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas after editing `lib/api-spec/openapi.yaml`
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (set by Replit AI Integrations). No database, no sign-in.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, Tailwind, shadcn/ui, wouter, Recharts, date-fns, sonner
- API: Express 5, OpenAI via Replit AI Integrations (`lib/integrations-openai-ai-server`)
- API codegen: Orval (from OpenAPI spec) → `@workspace/api-client-react` hook `useAskHandbook`, `@workspace/api-zod` schemas

## Where things live

All web paths are under `artifacts/onboarding-hub/src/`.

- **Brand config (single source):** `config/brand.ts` — company name, short name, logo initials, email domain, HQ, the three brand colours, font, default language. `lib/theme.ts` turns these into CSS variables, chart colours and the page title at startup. No colour or company name is hard-coded anywhere else.
- **Translations (EN/FR):** `i18n/translations.ts` — `en` and `fr` dictionaries (`fr` is typed against `en`), plus `VALUE_LABELS_FR` for French labels of job titles and course names. Provider and date formatting: `i18n/index.tsx`.
- **Seed data:** `data/seed.ts` — the 12 starters (HR records from Workday, read-only), people and roles, staff pool, handbook extract (5 sections), safety sessions, staff certifications, notifications, integration statuses, `TODAY` (2026-11-27) and `buildSeed()` for plans and the initial audit trail.
- **Workspace state and actions:** `state/store.tsx` (browser localStorage; every action writes an audit entry), types in `state/types.ts`.
- **Permissions and segregation of duties:** `lib/permissions.ts` — the role × action matrix and `check()`, used by both the UI and the store.
- **Derived numbers (KPIs, by-site chart):** `lib/derive.ts` — computed from HR records only.
- **Pages:** `pages/overview.tsx`, `starters.tsx`, `planner.tsx`, `audit.tsx`, `admin.tsx`; starter drawer tabs in `components/starter/`.
- **AI route:** contract in `lib/api-spec/openapi.yaml` (`POST /api/handbook/ask`); handler `artifacts/api-server/src/routes/handbook.ts`; prompt, model (`gpt-5.4-mini`, low reasoning effort, JSON output, 25 s timeout) and citation clean-up in `artifacts/api-server/src/lib/handbook-ai.ts`.

## Rebrand in a few minutes

1. Edit `config/brand.ts` (name, initials, email domain, HQ, colours, font, default language).
2. Edit people, sites, starters, handbook sections and staff in `data/seed.ts`.
3. Adjust wording in `i18n/translations.ts` if the industry or roles change (search for job titles in `VALUE_LABELS_FR`).
4. Optional: rename the localStorage key prefix `kestrel-onboarding-hub:` in `state/store.tsx`, `i18n/index.tsx` and `components/layout/app-shell.tsx`, and bump the `workspace:vN` suffix so browsers load the new seed.
5. Run the web typecheck, then click through every page in EN and FR.

The server holds no company name: the browser sends the handbook sections with each question, so the seed file stays the single source.

## Architecture decisions

- Front end over built-in data: no database and no sign-in. A role switcher selects the acting person; "Reset workspace" (user menu) restores the seed.
- HR records are never modified. Buddy and safety fixes are stored as proposals on the readiness plan; KPIs and the by-site chart always reflect the HR record.
- Segregation of duties: the creator or last editor of a plan or answer can never approve it, and the check runs before the role check so the maker sees why on screen.
- Integrations (Workday, Microsoft 365, Gmail) are simulated status cards; Refresh only writes an audit entry. The only live call is the AI handbook route.
- AI output is never replaced with canned text: on failure the UI shows the server error with a Retry button.

## Product

- Overview: KPIs (12 starters, missing buddies, safety not started, ready vs gaps), ready/gaps by site chart that filters starters and opens a manager reminder, plans by status, start dates, expiring staff certifications, recent activity.
- Starters: sortable, filterable table; drawer with Checklist (HR record vs proposed changes, task statuses), Handbook (search, Ask with cited AI draft, answer approval), Readiness plan (manager reminder, submit, approve/reject, history).
- First-week planner: three arrival weeks, drag or set date/owner, staged until "Save to plan"; approval queue for plans and answers.
- Audit trail: append-only, filters, CSV export (HR Director and Internal Audit).
- Admin: integration cards with refresh, permission matrix, people with "Act as".

## User preferences

- Do not publish. Use no integrations other than Replit AI Integrations.
- No words demo/sample/synthetic/mock/fictional/dummy/placeholder anywhere in the UI (EN or FR).
- The app must look and behave like a finished enterprise product for 20-minute executive click-throughs.

## Gotchas

- Workspace state is cached in the browser. After changing `data/seed.ts`, use Reset workspace or bump `DATA_KEY` in `state/store.tsx`.
- Handbook section titles are sent to the AI and must match exactly for citations to show; keep them in one language.
- The starter context sent to the AI says "field role" or "office role" (from `FIELD_ROLES` in the seed), which the remote-work rule depends on.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
