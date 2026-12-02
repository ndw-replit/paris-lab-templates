# Payroll & Expense Audit Checker

Compliance cockpit for Kestrel Facilities (Lyon): runs six payroll/expense policy rules over a month of lines, surfaces exceptions, lets reviewers attach evidence and AI-draft review notes, and routes exception review decisions through maker-checker approval with an append-only audit trail. Used as the starting template for live executive workshops.

## Rebrand / re-skin in minutes (where things live)

| What | File |
| --- | --- |
| Branding config (company name, short name, logo initials, email domain, primary/accent/background colours, font, default language, workspace "today") | `artifacts/audit-checker/src/config/brand.ts` |
| Translation file (all UI text, complete EN + FR; rule names, statuses, actions, roles, permission reasons, notifications) | `artifacts/audit-checker/src/i18n/translations.ts` |
| Seed data (users/roles, periods, 60 source lines, line enrichment, evidence, reviews, check runs, integrations, notifications, audit history) | `artifacts/audit-checker/src/data/seed.ts` |
| Policy rule engine (6 rules, pass / fail / not applicable per line) | `artifacts/audit-checker/src/lib/rules.ts` |
| Role permission matrix + segregation-of-duties checks | `artifacts/audit-checker/src/lib/permissions.ts` |
| AI route (the only server route) `POST /api/review-notes/draft` | `artifacts/api-server/src/routes/reviewNotes.ts` + prompt/model in `artifacts/api-server/src/lib/reviewNoteDrafter.ts` |
| API contract for the AI route | `lib/api-spec/openapi.yaml` (run codegen after edits) |
| Original source CSV as received | `attached_assets/source/payroll-expense-lines-october-2026.csv` |

To rebrand: edit `brand.ts` (name, initials, domain, colours) and, if needed, company-specific wording in `translations.ts`. To change the data: edit `seed.ts` only, then use "Reset workspace" in the user menu (browser state is kept in localStorage and only re-seeds on reset).

## Run & Operate

- Web app workflow: `artifacts/audit-checker: web` (served at `/`)
- API workflow: `artifacts/api-server: API Server` (served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI, Replit-managed; env `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY`, no user key). Model: `gpt-5.4-mini`.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, wouter, Tailwind, shadcn/ui, recharts
- API: Express 5 (single AI route), Zod (`zod/v4`), Orval codegen
- No database, no sign-in: all workspace state lives in the browser (localStorage), seeded from `seed.ts`

## Architecture decisions

- Front end over built-in data: every action (create, edit, AI draft, submit, approve, reject, evidence, run checks, role switch, integration refresh, export, reset) is applied in the browser store and appended to the audit trail. Integrations are simulated; nothing calls Xero, Workday or Microsoft 365.
- Source line fields are never mutated; matched context (site, receipt ref, hotel city, attendees) is a separate enrichment map. Approving a review records a decision only, never a payroll/payment change.
- Audit entries store codes (action, role, status, disposition) and are translated at render time, so switching EN/FR re-translates history.
- Segregation of duties: whoever created or last edited a review can't approve or reject it (checked before the role check so the maker sees the specific reason).
- Rule R2 decides weekend vs weekday from the payroll shift note (`weekend` / `weekday`), not the calendar date.
- Workspace clock (`src/lib/clock.ts`): "today" is fixed at 27 Nov 2026 with the real time of day, but never earlier than the latest audit entry (+1 min), so a morning session still appends after the seeded history.
- Reset workspace is allowed for every role (workshop practicality) and keeps the current person and language; everything else returns to the seed.

## Product

- Overview (period selector, Run checks, KPIs, exceptions by rule, latest run + coverage), Lines and evidence (table + drawer with Source / Rule results / Review tabs), Review queue (dispositions, approve/reject, flagged vs recoverable totals, CSV export), Audit trail (filters, CSV export), Admin (Integrations, Roles & permissions).
- Roles: Thomas Petit (CFO, approves), Lea Garnier (HR, payroll reviews), Julie Moreau (Expense Accountant, runs checks + expense reviews), Paul Girard (Internal Audit, read-only + exports).

## User preferences

- UI must never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder.
- Keep every number from the source data exactly (60 lines, 6 rules, 5 exceptions: L005, L012, L024, L038, L051).
- Only Replit AI Integrations; no other external integrations. Do not publish unless asked.

## Gotchas

- Changing `seed.ts` does not affect a browser that already has saved state; use "Reset workspace".
- Do not change the OpenAPI `info.title`; generated file names depend on it.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
