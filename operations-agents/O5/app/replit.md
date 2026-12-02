# Compliance Checker (Kestrel Facilities)

Supplier-compliance web app: checks 25 suppliers against three rules (insurance valid on the review date, safety certificate on file, signed GDPR DPA), tracks remediation of gaps, routes remediation packets through Draft → Submitted → Approved/Rejected with segregation of duties, keeps an append-only audit trail, and drafts supplier document requests with AI. Used as a template for live executive workshops.

## Rebrand / re-skin in minutes (single sources of truth)

| What | File |
| --- | --- |
| Brand config: company name, short name, app name, logo initials, email domain, primary/accent/background colours, default language | `artifacts/compliance-checker/src/config/brand.ts` |
| All UI text, English + French (status, role, action names included) | `artifacts/compliance-checker/src/i18n/translations.ts` |
| Seed data: people/roles, suppliers, gaps + remediation packets, integrations, initial audit entries, "today" (27 Nov 2026) | `artifacts/compliance-checker/src/data/seed.ts` |
| AI route (the only server route besides health) | `artifacts/api-server/src/routes/ai.ts` → `POST /api/ai/draft-document-request` |
| AI API contract | `lib/api-spec/openapi.yaml` (run codegen after edits) |

Brand colours are applied at runtime from `brand.ts` (hex → HSL CSS variables), so changing that file recolours the whole app. The localStorage key is derived from the brand config; "Reset workspace" (user menu) restores the seed.

## Run & Operate

- `pnpm --filter @workspace/compliance-checker run dev` — web app (served at `/`)
- `pnpm --filter @workspace/api-server run dev` — API server (`/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- AI uses Replit AI Integrations (OpenAI proxy, no user API key): env `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` (auto-provisioned)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Web: React + Vite, Tailwind, shadcn/ui, wouter, Recharts
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- No database: all business data is client-side (seed file + localStorage)

## Architecture decisions

- Front end over built-in data; the AI draft endpoint is the only network call the app makes. Integrations on the Admin page are simulated (no external connections).
- Check results are derived from each supplier's current records at the review date of the latest "Run checks"; approved, valid replacement evidence updates the current record while the original is preserved.
- Audit trail is append-only and survives "Reset workspace" (reset restores business data to seed and appends a reset entry). Entries store raw codes and are translated at render time so EN/FR switches inside entries too.
- App "today" is fixed at 27 Nov 2026 (seed); action timestamps use that date with the real time of day.

## Product

- Overview (KPIs, gaps-by-rule chart), Suppliers (table + drawer: Rules / Documents / Remediation), Remediation board, Review queue, Audit trail, Admin (Integrations, Roles & permissions).
- Four roles via header switcher: Procurement Director (approves), Supplier Compliance Analyst (runs checks, edits/submits), Privacy & Legal Counsel (DPA gaps only), Internal Auditor (read-only, exports audit CSV).

## Gotchas

- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI (either language).
- Keep every supplier number from the seed exactly: at 27 Nov 2026 → 25 suppliers, 75 checks, 5 with gaps (SUP-04, SUP-12 insurance; SUP-08, SUP-23 safety certificate; SUP-20 DPA), 20 compliant.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
