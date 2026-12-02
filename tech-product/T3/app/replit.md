# Legacy Rebuilder

A job-costing cockpit for Kestrel Facilities that replaces a fragile 2014 Excel/VBA workbook: it recomputes every job from its inputs, reconciles against the workbook, runs a Draft → Submitted → Approved/Rejected workflow on monthly site cost packs, and supports the decision on the €48,000/yr reporting add-on renewal (31 Jan 2027). Used as a starting template for live executive workshops.

## Run & Operate

- Web app: workflow `artifacts/legacy-rebuilder: web` (served at `/`)
- API server: workflow `artifacts/api-server: API Server` (served at `/api`); only route used by the app is the AI note
- `pnpm --filter @workspace/legacy-rebuilder run typecheck` — typecheck the web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (set automatically by Replit AI Integrations). No database is used.

## Where things live

- **Brand config (rebrand = one file):** `artifacts/legacy-rebuilder/src/config/brand.ts` — app name, company name, initials, email domain, colours, default language, localStorage keys
- **Translations (EN/FR):** `artifacts/legacy-rebuilder/src/i18n/translations.ts` — `fr` is typed against `en`, so a missing key fails typecheck
- **Seed data:** `artifacts/legacy-rebuilder/src/data/seed.ts` — people, sites, jobs, rates, packs, audit, notifications, integrations, renewal; "today" is 2026-11-27
- **AI route:** `artifacts/api-server/src/routes/ai.ts` — `POST /api/ai/reconciliation-note` ("Explain differences"), model `gpt-5.4-mini`
- API contract: `lib/api-spec/openapi.yaml`
- Client state + audit writes: `artifacts/legacy-rebuilder/src/store/store.tsx` (persisted to localStorage)
- Costing rules, rate lookup, CSV export checks: `artifacts/legacy-rebuilder/src/lib/costing.ts`
- Role matrix and segregation of duties: `artifacts/legacy-rebuilder/src/lib/permissions.ts`

## Architecture decisions

- No database and no sign-in: all state lives in the browser (localStorage) and is restored from the seed file by user menu → "Reset workspace".
- Integrations on the Admin page (Microsoft 365, Xero, Jira, Replit AI) are simulated status cards; Refresh waits about 2 s and writes an audit entry. Only the AI note makes a real call.
- Segregation of duties is checked before role, so a maker or last editor always sees the SoD reason on Approve.
- Approved packs export from their submitted snapshot, so later rate changes never alter an approved CSV.
- The AI route returns 502 with an error message on failure; the UI shows it with Retry and never substitutes canned text.

## Product

- Pages: Overview, Job costing (jobs + cost packs), Rates & export planner, Audit trail, Admin.
- Roles: Thomas Petit (CFO, approves), Lucie Mercier (Financial Controller), Claire Fontaine (Field Ops Lead, Lyon only), Paul Girard (Internal Audit, read-only).
- Job edits save as new versions; earlier versions are kept.

## User preferences

- Do not publish. Use no integrations other than Replit AI Integrations.
- Never show these words in the UI: demo, sample, synthetic, mock, fictional, dummy, placeholder.

## Gotchas

- After editing `seed.ts`, existing browsers keep their saved state until "Reset workspace" is used.
- Bump `storageKey` in `brand.ts` if the State shape changes incompatibly.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
