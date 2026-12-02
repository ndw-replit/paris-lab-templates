# AP Inbox — Kestrel Facilities

Accounts-payable workspace that matches October 2026 supplier invoices to purchase orders, flags exceptions (over PO tolerance, missing PO, duplicate) and routes each exception resolution through Draft → Submitted → Approved/Rejected with segregation of duties and an append-only audit trail. Built as a starting template for 20-minute executive workshops.

## Where things live (edit these to adapt the template)

- **Branding config (single file):** `artifacts/ap-inbox/src/config/brand.ts` — company name, short name, product name, logo initials, email domain, sites, primary/accent/background colours, font, default language. `src/config/theme.ts` injects the colours as CSS variables at startup.
- **Translations (single file, EN + FR):** `artifacts/ap-inbox/src/i18n/translations.ts` — every UI string, status, action, role, reason, audit label. TypeScript forces the `fr` object to have every `en` key. Provider/formatters: `src/i18n/I18nProvider.tsx`.
- **Seed data (single file):** `artifacts/ap-inbox/src/data/seed.ts` — "today" (27 Nov 2026), people/roles, matching policy, suppliers, the 30 October invoices, purchase orders, emails, starting resolutions, evidence, audit entries, notifications, integrations. Bump `SEED_VERSION` when changing it so browsers discard old saved state.
- **AI route (only server route used by the app):** `artifacts/api-server/src/routes/resolutions.ts` — `POST /api/resolution-drafts`, Replit AI Integrations (OpenAI, `gpt-5-mini`). Contract in `lib/api-spec/openapi.yaml` (`draftResolution`); request built in `artifacts/ap-inbox/src/domain/ai.ts`.
- **Business rules:** `artifacts/ap-inbox/src/domain/matching.ts` (2% policy, duplicates, missing PO, exposure), `src/domain/permissions.ts` (role matrix, segregation of duties, deny reasons), `src/domain/selectors.ts` (rows, KPIs, review status, payment decision).
- **State + actions + audit:** `artifacts/ap-inbox/src/state/workspace.tsx` (localStorage persistence, every action checked and audited, Reset workspace).
- **UI:** `artifacts/ap-inbox/src/pages/` (Overview `/`, Invoice inbox `/inbox`, Exception reviews `/reviews`, Audit trail `/audit`, Admin `/admin`) and `src/components/`.

## Run & Operate

- Workflows: `artifacts/ap-inbox: web` (the app, preview path `/`) and `artifacts/api-server: API Server` (AI route under `/api`).
- `pnpm --filter @workspace/ap-inbox run typecheck` — typecheck the app
- `pnpm --filter @workspace/api-server run typecheck` — typecheck the API server
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas after editing `openapi.yaml`
- Env: `AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY` (set by Replit AI Integrations). No database is used.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Front end: React + Vite + Tailwind + shadcn/ui, wouter, recharts
- API: Express 5, Zod (`zod/v4`), Orval codegen from OpenAPI
- AI: Replit AI Integrations (OpenAI-compatible), no user API key

## Architecture decisions

- No database, no sign-in: all records come from the seed file; changes are saved in the browser (localStorage). Person and language are stored separately so Reset keeps them.
- Record key is invoice number + received date, so both copies of INV-FIL-8801 stay separate; only the later receipt (24 Oct) is the duplicate.
- Exceptions are sticky: re-running matching never silently clears a flagged invoice; it stays flagged until an approved decision. Linking a PO to a no-PO invoice does not clear the exception, and the received PO column stays blank.
- Overpayment exposure (amount above PO + duplicate amount = €6,918) and missing-PO value (€9,600) are separate figures.
- The 2% policy in the matching policy is authoritative; the 5% figure in an internal email does not replace it.
- Approval records a decision only; no bank payment is made from the app.
- Audit values are stored as typed values (translation keys, money, dates, people) and translated at display/export time.

## Product

- Overview KPIs and supplier chart; invoice inbox with drawer (Invoice / PO comparison / Mail / Resolution); exception review queue with approve/reject; audit trail with filters and CSV export; Admin integrations and roles & permissions matrix.
- Roles: Thomas Petit (CFO, approves/rejects), Julie Moreau (AP Accountant), Hugo Lambert (Procurement Lead, supplier corrections only), Paul Girard (Internal Audit, read-only, exports audit trail).
- AI "Draft resolution" writes an editable explanation and next action in the current UI language; errors show with Retry.

## User preferences

- Do not publish. Use no integrations other than Replit AI Integrations.
- Never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.

## Gotchas

- Another registered artifact ("Budget vs Actuals Cockpit") also declares preview path `/`; it lives under `.local/` and is not part of this app. Keep its workflow stopped so `/` serves AP Inbox.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
