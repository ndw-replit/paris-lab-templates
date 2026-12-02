# Prototype Studio (Kestrel Facilities)

Workshop-ready web app where facilities leaders turn building-manager feedback into a clickable Kestrel Fix repair-booking journey and an approved, versioned pilot product brief.

## Rebrand / reuse in a few minutes

All paths are under `artifacts/prototype-studio/src/` unless noted.

| What | Where |
| --- | --- |
| Brand config (company name, short name, logo initials, email domain, primary/accent/background colours, default language, storage key) | `config/brand.ts` (colours applied at runtime by `config/apply-brand.ts`) |
| All UI text, complete English + French | `i18n/translations.ts` |
| Seed data (people, buildings, themes, 25 comments, backlog, stories, briefs, technicians, bookings, audit, notifications, integrations) | `data/seed.ts` |
| Domain types | `lib/types.ts` |
| Role permission matrix + segregation-of-duties rule | `lib/permissions.ts` |
| Business date (Friday 27 Nov 2026) | `lib/clock.ts` |
| Client state, localStorage persistence, audit logging | `lib/store.tsx` |
| AI route (the only server route) | `artifacts/api-server/src/routes/ai.ts` → `POST /api/ai/draft-brief`; contract in `lib/api-spec/openapi.yaml` |

To rebrand: edit `config/brand.ts` (also change `storageKey` so browsers don't reuse old data), adjust names in `data/seed.ts`, and review `i18n/translations.ts`. Company/product names in UI text are interpolated from the brand config.

## Run & Operate

- Web app workflow: `artifacts/prototype-studio: web`; API workflow: `artifacts/api-server: API Server`
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas after editing the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI-compatible; env `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY`, provisioned automatically, no user key)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, wouter, Tailwind, shadcn/ui, recharts, date-fns
- API: Express 5, Zod validation from OpenAPI (Orval codegen)
- No database: all data is seeded client-side and persisted in localStorage

## Architecture decisions

- Front end over built-in data: no real external connections, no database, no sign-in. Integrations on the Admin page are simulated.
- The AI route is the only server route. Pilot sites and duration in the AI response are copied from the request so the maker stays in control of pilot scope.
- Audit entries store translation keys and typed before/after values (`AuditChange.valueType`) so statuses, actions and roles render in the current UI language.
- Segregation of duties: whoever created or last edited a brief cannot approve or reject it.

## Product

- Pages: Overview, Feedback board, Booking journey, Product brief (editor + approval queue), Audit trail, Admin (Integrations, Roles & permissions)
- Four roles via the header role switcher: Sofia Rinaldi (IT & Digital Director, approver), Camille Roux (Product Manager), Nadia Haddad (Customer Service Lead), Paul Girard (Internal Audit, read-only + audit export)
- "Reset workspace" in the user menu restores the seed.

## User preferences

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder anywhere in the UI.
- Keep the given numbers exact: 25 comments; arrival visibility 7, receipt confirmation 5, phone booking 4; brief proposes 5 pilot sites for 2 weeks and halving phone bookings.
- Don't publish; no integrations other than Replit AI Integrations.

## Gotchas

- Attached booking photos are resized to small JPEG data URLs so they fit in localStorage.
