# Budget vs Actuals Cockpit

Executive finance cockpit for Kestrel Facilities: compares monthly budget and actual spend across eight cost centres, flags overspends above +5%, routes variance commentary through an approval workflow, models a what-if November forecast and keeps an append-only audit trail. Used as the starting template for live executive workshops.

## Rebrand in a few minutes (start here)

| What | Where |
| --- | --- |
| Brand config (company name, short name, logo initials, email domain, primary/accent/background colours, default language) | `artifacts/budget-cockpit/src/config/brand.ts` |
| All UI text, English and French (identical keys) | `artifacts/budget-cockpit/src/i18n/translations.ts` |
| Seed data (cost centres, Xero figures, Zendesk tickets, Gmail messages, people, commentaries, scenarios, integrations, notifications, initial audit entries) | `artifacts/budget-cockpit/src/data/seed.ts` |
| Role permission matrix (used by guards and the Admin tab) | `artifacts/budget-cockpit/src/lib/permissions.ts` |
| AI route (the only server route) | `artifacts/api-server/src/routes/ai.ts` (`POST /api/ai/commentary-draft`), contract in `lib/api-spec/openapi.yaml` |

Rebrand steps: edit `brand.ts` (colours are applied as CSS variables at startup), then swap names/records in `seed.ts`. Changes made in the app live in the browser's localStorage; use the user menu, "Reset workspace", to reload the seed after editing it.

## Run & Operate

- `pnpm --filter @workspace/budget-cockpit run dev`: web app (workflow `artifacts/budget-cockpit: web`, served at `/`)
- `pnpm --filter @workspace/api-server run dev`: API server (workflow `artifacts/api-server: API Server`, served at `/api`)
- `pnpm run typecheck`: full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen`: regenerate API hooks and Zod schemas after editing the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI-compatible, no user key): env `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` are provisioned automatically.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, wouter, Tailwind, shadcn/ui, recharts
- API: Express 5, Zod validation from OpenAPI (Orval codegen)
- AI: OpenAI SDK through Replit AI Integrations, model `gpt-5.4-mini` (fast)
- No database and no sign-in: state is seeded from one file and persisted in localStorage.

## Architecture decisions

- Front end only, by design: all records live in the browser so each workshop laptop has an isolated workspace that "Reset workspace" restores.
- The AI draft is the only server call; failures return an error message (HTTP 502) and the UI shows Retry. No canned text is ever shown as AI output.
- Segregation of duties is checked before the role check, so a person who created, last edited or submitted a commentary sees the SoD reason on screen.
- The app's "today" is fixed to Friday 27 November 2026 (new timestamps use that date with the real time of day).
- Integrations (Xero, Zendesk, Gmail, Salesforce, Replit AI) are simulated status cards; Refresh only updates the timestamp and writes an audit entry.

## Product

- Overview, Cost centres (with Trend, Owner email, Drivers and Commentary tabs), Forecast (What-if November), Approvals, Audit trail, Admin (Integrations, Roles & permissions).
- Four roles via header switcher: Thomas Petit (CFO), Léa Martin (FP&A Analyst), Claire Fontaine (Budget Owner, Field Operations), Paul Girard (Internal Audit, read-only).
- Commentary workflow: Draft → Submitted → Approved / Rejected (reason required), one per flagged cost centre (variance > +5%).

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, test, dummy or placeholder in the UI.
- Keep every number from the source data exactly (October totals 4,640 / 4,896 / +256 k€; October flags: Field Operations, Fleet & Vehicles, IT & Digital).

## Gotchas

- After editing `seed.ts`, existing browsers keep their saved state until "Reset workspace" is used.
- After changing `lib/api-spec/openapi.yaml`, re-run codegen before using the new types.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
