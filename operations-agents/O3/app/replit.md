# Document-to-Action Reader

Kestrel Facilities' contract obligation reader: turns long contracts into clause-linked, owned, dated obligations that go through an approval workflow, with role-based permissions, an append-only audit trail, simulated integrations, full English/French UI and one AI "Extract obligations" action. Built as the starting template for live executive workshops.

## Run & Operate

- Web app: workflow `artifacts/document-to-action: web` (served at `/`)
- AI route: workflow `artifacts/api-server: API Server` (served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/document-to-action run typecheck` — typecheck the web app only
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (set automatically by Replit AI Integrations; no user key)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, wouter, Tailwind, shadcn/ui, recharts, date-fns
- API: Express 5, one route only
- AI: OpenAI via Replit AI Integrations (fast model `gpt-5.4-mini`, low reasoning effort, strict JSON schema output)
- No database, no sign-in. All app data is seeded from one file and persisted in the browser's localStorage.

## Where things live (rebrand checklist)

- **Branding config** — `artifacts/document-to-action/src/config/brand.ts`: company name, short name, logo initials, email domain, primary/accent/background colours, default language, product name. Colours are applied to CSS variables at startup, so editing this one file rebrands every screen.
- **Translations** — `artifacts/document-to-action/src/i18n/translations.ts`: every UI string in English and French (statuses, action names, role names, field names, tooltips, toasts). The French dictionary is typed against the English keys, so a missing key fails the typecheck.
- **Seed data** — `artifacts/document-to-action/src/data/seed.ts`: today's date (27 Nov 2026), people, contracts and clauses, obligations, renewal notice draft, audit history, notifications and integration cards. "Reset workspace" in the user menu restores this seed.
- **Permissions** — `artifacts/document-to-action/src/lib/permissions.ts`: single `can(role, action, record?)` check used by every action button and by the Admin permission matrix.
- **AI route** — `artifacts/api-server/src/routes/ai/index.ts` (`POST /api/ai/extract-obligations`), prompt and model in `artifacts/api-server/src/lib/obligation-extraction.ts`, contract in `lib/api-spec/openapi.yaml`.

To rebrand for another company: edit `brand.ts`, then replace people, contracts, clauses and obligations in `seed.ts` (keep the same shapes). Translations only need changing if UI wording changes.

## Architecture decisions

- Front end over built-in data: the only server call is AI extraction. Workspace state lives in one localStorage key; the seed file is the source of truth on reset.
- Audit entries store action, status, role and field values as keys and translate at render time, so the trail switches language with the UI.
- Segregation of duties: a record's creator or last editor can never approve or reject it; the block is explained on screen.
- AI failures surface the server error with a Retry button; there is no fallback text.
- Integrations (Microsoft 365, DocuSign, Gmail, Replit AI) are simulated cards; Refresh only updates local state and writes an audit entry.

## Product

- Overview: contract KPIs, deadline timeline, obligations-by-owner chart, overdue reminder queue.
- Documents: contract table, upload/paste, split clause reader with extracted obligations, AI extraction.
- Obligation tracker: table/calendar, filters, owner and reminder edits, execution status with evidence.
- Review queue: compare against source, approve/reject with reason, renewal notice draft (never sent).
- Audit trail: append-only, filterable, CSV export (Internal Auditor).
- Admin: integration cards and the role permission matrix.

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder anywhere in the UI.
- Keep every contract number exactly as supplied (Rhone Metro: term 1 Jan 2025–31 Dec 2026, renewal notice 1 Dec 2026, 4-hour 24/7 response, EUR 2,500 per miss capped at EUR 50,000/year, report by the 10th, 14 stations before 31 March, 3% indexation cap, EUR 10M liability cover).
- Do not publish; use no integrations other than Replit AI Integrations.

## Gotchas

- Today's date in the app is fixed to 27 Nov 2026 in the seed file; overdue logic uses it, not the real clock.
- Re-run codegen after any OpenAPI change before touching the AI route or hook.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
