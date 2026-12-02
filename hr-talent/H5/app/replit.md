# Workforce Dashboard (Kestrel Facilities)

Executive workforce dashboard for Kestrel Facilities (four sites: Lyon, Grenoble, Annecy, Saint-Etienne): planned vs actual headcount, hires and leavers, workforce scenarios, and an approval workflow for monthly leadership summaries with an AI drafting assistant. Used as the starting template for live executive workshops.

## Rebrand / reuse in a few minutes

| What | Where |
| --- | --- |
| Brand config (company name, short name, logo initials, email domain, primary / accent / background colours, default language) | `artifacts/workforce-dashboard/src/config/brand.ts` |
| All UI text, English + French (status, action and role names included) | `artifacts/workforce-dashboard/src/i18n/translations.ts` |
| Seed data (sites, monthly snapshots, evidence, people/roles, scenarios, summaries, audit history, notifications, integrations, "today" date) | `artifacts/workforce-dashboard/src/data/seed.ts` |
| Role permission matrix | `artifacts/workforce-dashboard/src/lib/permissions.ts` |
| AI route (the only server route): `POST /api/ai/leadership-summary` | `artifacts/api-server/src/routes/ai.ts` (contract in `lib/api-spec/openapi.yaml`) |

Rebrand = edit `brand.ts` (colours are applied at runtime as CSS variables; nothing else hard-codes them). New company data = edit `seed.ts`, then use "Reset workspace" in the user menu (or clear the browser's localStorage) to load it.

## Run & Operate

- Web app workflow: `artifacts/workforce-dashboard: web` (served at `/`)
- API workflow: `artifacts/api-server: API Server` (served at `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas after changing `lib/api-spec/openapi.yaml`
- AI uses Replit AI Integrations (OpenAI-compatible proxy, no API key): env `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` are provisioned automatically.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind, shadcn/ui, wouter, recharts
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: OpenAI via Replit AI Integrations, model `gpt-5.4-mini` (fast), in `lib/integrations-openai-ai-server`

## Architecture decisions

- No database and no sign-in: all state lives in the browser (seeded from `seed.ts`, persisted to localStorage, "Reset workspace" restores the seed).
- The AI route pre-computes gaps, gap % and leaver-trend flags server-side and passes them to the model, so the model never does arithmetic; it writes in the UI language and must separate reported data from forecasts.
- Reported actual headcounts are point-in-time snapshots; they are never rebuilt from hires minus leavers.
- Integrations on the Admin page are simulated in the browser (no external calls).
- Audit entries store codes (action, role, status) rather than text, so they render translated in EN and FR.

## Product

- Overview, Sites (row drawer: Trend / Evidence / Leadership summary), Workforce planner (scenarios + summary queue), Audit trail (filters + CSV export), Admin (Integrations, Roles & permissions).
- Four roles with a header role switcher: HR Director (approves), Workforce Analyst, Field Operations Director (Lyon + Grenoble only), CFO (read-only, exports audit trail).
- Approval workflow Draft → Submitted → Approved / Rejected with segregation of duties (creator or last editor cannot approve).

## User preferences

- UI must never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder.
- Keep every seeded number exactly as given by the user (October totals: plan 1,200, actual 1,165, gap −35, hires 16, leavers 20).
- Only Replit AI Integrations may be used; no other integrations, no publishing unless asked.

## Gotchas

- Changing seed data does not affect browsers that already have saved state until "Reset workspace" is used (the localStorage key is versioned in the store).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
