# Spreadsheet-to-App Factory (Kestrel Facilities)

Executive workshop app for finding the critical spreadsheets that only one person understands, scoring their risk, turning the riskiest into reviewed rebuild requests (app spec, named owners, success measures) with segregation of duties, and tracking the hours freed once apps go live. Front end over built-in data (localStorage), EN/FR, four switchable roles, one AI feature ("Draft app spec").

## Rebrand in a few minutes (where things live)

- **Brand config (one file):** `artifacts/app-factory/src/config/brand.ts` — app name, company name, short name, logo initials, email domain, primary/accent/background colours, default language, storage key prefix. Colours are applied at runtime to the CSS variables, so do not hard-code brand colours in `index.css`.
- **Translations (EN + FR, one file):** `artifacts/app-factory/src/i18n/translations.ts` — all UI text, including role, department, status, risk factor, action and audit labels. French is typed against English, so a missing key fails typecheck.
- **Seed data (one file):** `artifacts/app-factory/src/data/seed.ts` — people, staff list, 14 spreadsheets (structure, macros, issues, usage, live apps), rebuild requests RB-01..RB-03, integrations, audit and notification seed, and the app "today" date (27 Nov 2026).
- **Risk rules:** `artifacts/app-factory/src/lib/risk.ts` — the five factor weights (30/20/15/15/20), medium floor 40; the high threshold (default 70) is editable on Overview by the IT & Digital Director.
- **Permissions:** `artifacts/app-factory/src/lib/permissions.ts` — single action→roles map used for runtime checks and the Admin permission matrix. Request gates (state, spec, backup owner, segregation of duties) are in `src/lib/request-rules.ts`.
- **State store:** `artifacts/app-factory/src/store/store.tsx` — localStorage persistence; "Reset workspace" restores the seed (audit trail is kept and a reset entry appended).
- **AI route (only server route):** `artifacts/api-server/src/routes/ai.ts` — `POST /api/ai/app-spec-draft`, Replit AI Integrations (OpenAI, `gpt-5.4-mini`), contract in `lib/api-spec/openapi.yaml`.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — API server (AI route)
- `pnpm --filter @workspace/app-factory run typecheck` — frontend typecheck
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (set by Replit AI Integrations). Without them the server still starts and the AI route returns a clear 503 error. No database is used.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind + shadcn, wouter, recharts, framer-motion
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: `lib/integrations-openai-ai-server` (Replit AI Integrations proxy, no user API key), imported lazily by the route

## Architecture decisions

- No database and no sign-in by design: every record lives in the seed file and localStorage so workshops can reset to a known state.
- Risk score and band are computed from the record at render time, never stored; editing backup owner, users, errors, hours or criticality recalculates and audits the score change.
- Live spreadsheets (replaced by an app) are excluded from in-use counts and risk totals.
- Enumerated values (departments, statuses, criticality, actions) are stored as codes and translated at render time, including audit before/after values and CSV export.
- Segregation of duties: whoever created or last edited a rebuild request cannot approve or reject it; the UI names that person when it blocks. Approval authorises the build only; go-live needs a live date and measured hours.
- The AI route never returns canned text; on failure the UI shows the error and a Retry button. AI drafts are stamped with the app clock (27 Nov 2026), not the server date, and must be reviewed and saved by a person.
- Browser storage key is versioned (`:state:v1` in the store). Bump it whenever the seed changes so existing browsers pick up the new seed. If storage is full, the app shows an error toast instead of failing silently.
- Integrations (Microsoft 365, Entra ID, Jira, Replit AI cards) are simulated; Refresh only updates local state and the audit trail.

## Product

- Overview, Spreadsheet inventory, Rebuild queue, Hours freed, Audit trail, Admin (Integrations, Roles & permissions).
- Roles: Sofia Rinaldi (IT & Digital Director, approver, sets threshold), Camille Roux and Hugo Lefebvre (makers), Paul Girard (Internal Audit, read-only, exports).

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.
- Keep every seeded number exact: 12 spreadsheets in use (5 high, 4 medium, 3 low at threshold 70; 1 high at 90), 7 without a backup owner, 200 h/month upkeep, SS-01 scores 100, live apps 18→4 and 14→3 h/month = 25 h/month freed.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
