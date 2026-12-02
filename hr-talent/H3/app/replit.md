# Candidate Shortlister (Kestrel Facilities)

Screening desk for HVAC technician applications. Recruiters check applications against the published must-have criteria, draft evidence-based assessments with AI, and send each candidate shortlist decision through Draft → Submitted → Approved/Rejected, with segregation of duties and a full audit trail. Built as the starting template for live executive workshops.

## Run & Operate

- Web app: workflow `artifacts/candidate-shortlister: web` (preview path `/`)
- API server (AI route only): workflow `artifacts/api-server: API Server` (served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- No database, no sign-in. AI uses Replit AI Integrations (OpenAI, env vars `AI_INTEGRATIONS_OPENAI_*` are provisioned automatically; no API key).

## Rebrand / re-skin in a few minutes (source-of-truth files)

| What | File |
| --- | --- |
| Branding config (company name, short name, logo initials, email domain, primary/accent/background colours, default language, "today") | `artifacts/candidate-shortlister/src/config/brand.ts` |
| All UI text, complete English + French (statuses, actions, roles, audit labels included) | `artifacts/candidate-shortlister/src/i18n/translations.ts` |
| Seed data (job description, 40 applications, people/roles, permission matrix, decisions, notes, notifications, integrations, initial audit entries) | `artifacts/candidate-shortlister/src/data/seed.ts` |
| AI route "Assess application" (prompt, model, deterministic criteria checks) | `artifacts/api-server/src/routes/assessments.ts` |
| API contract for the AI route | `lib/api-spec/openapi.yaml` (then run codegen) |

Rebrand steps: edit `brand.ts` (colours are applied at runtime as CSS variables, emails are built from the email domain), adjust company-specific copy in `translations.ts` if needed, swap people/job/applications in `seed.ts`. Browsers keep the old workspace in localStorage until the user clicks user menu → "Reset workspace" (or the storage key version in the store is bumped).

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, Tailwind, shadcn/ui, wouter, recharts
- API: Express 5, OpenAI SDK via Replit AI Integrations (`gpt-5-mini`, minimal reasoning, JSON output)
- API codegen: Orval (React Query hook `useDraftAssessment`, Zod `DraftAssessmentBody`)

## Architecture decisions

- All workspace state (decisions, notes, audit trail, integrations, role, language) lives in browser localStorage, seeded from `seed.ts`. "Reset workspace" restores the seed and appends a reset audit entry.
- Must-have checks (3+ years HVAC, F-gas cat. 1, licence B) are a pure function computed from the data, never stored. The AI route recomputes them server-side and only asks the model for explanations, so AI cannot change a pass/fail.
- English evidence is "Not provided" for every application and is never scored as absent; location is context only.
- Audit entries store codes (action, status, role, recommendation) and are translated at render time, so they switch language with the EN/FR toggle.
- Permissions are a data-driven matrix in `seed.ts`; segregation of duties (creator/last editor cannot approve or reject) is checked on top of the role.

## Product

- Overview: KPIs (40 received, 9 must-have matches, 3 with BR clearance, approved decisions), clickable funnel, review queue link.
- Applications: filterable table and drawer with Evidence / Assessment (AI draft + editable explanations) / Decision tabs.
- Shortlist review: Include / Hold / Exclude board with drag-to-change for drafts, approvals, comparison panel, approved-shortlist CSV export.
- Audit trail: append-only, filter by action/person/date, CSV export (Internal Audit).
- Admin: simulated integrations (Workday, Microsoft 365, Gmail, Replit AI) with refresh, and the roles & permissions matrix.

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.
- Keep every number from the source data exactly (40 applications; 9 matches: APP-06, 11, 12, 18, 23, 24, 30, 35, 36; BR among them only APP-06, 11, 36; APP-16 has BR but fails F-gas).
- No real external connections and no API keys; Replit AI Integrations is the only integration.
- Today's date in the app is Friday 27 November 2026.

## Gotchas

- Run codegen after any change to `lib/api-spec/openapi.yaml`.
- Verify the web app with `pnpm --filter @workspace/candidate-shortlister run typecheck` (build needs workflow env vars).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
