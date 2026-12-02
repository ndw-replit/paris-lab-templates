# Kestrel Facilities — Quote & Proposal Generator

A workshop-ready quoting front end for Kestrel Facilities: price service contracts from the locked 2027 price list, route discounts through rep / director / CFO authority, draft proposal text with Replit AI, and keep an append-only audit trail. Runs entirely on built-in data (no database, no sign-in).

## Where things live

- **Brand config (single file):** `artifacts/quote-generator/src/config/brand.ts` — company name, initials, e-mail domain, the three colours, default language and the app's "today" (2026-11-27).
- **Translations (EN/FR, single file):** `artifacts/quote-generator/src/i18n/translations.ts` — `fr` is typed as `typeof en`, so a missing French key fails typecheck.
- **Seed data (single file):** `artifacts/quote-generator/src/data/seed.ts` — people, price list, customers, customer requests, quotes and versions, audit seed, integrations, notifications. Copied into browser localStorage on first load; "Reset workspace" restores it.
- **AI route (the only server route):** `POST /api/proposals/draft` — handler `artifacts/api-server/src/routes/proposals.ts`, prompt and model call `artifacts/api-server/src/lib/proposal-draft.ts`, contract `lib/api-spec/openapi.yaml`.
- **Business rules:** pricing and authority bands `src/lib/pricing.ts`; role permission matrix `src/lib/permissions.ts`; workflow and segregation-of-duties checks `src/lib/workflow.ts` (all under `artifacts/quote-generator/`).

## Rebrand for another customer

1. Edit `src/config/brand.ts` (name, initials, colours, e-mail domain, app date).
2. Edit `src/data/seed.ts` (people, price list, customers, requests, quotes).
3. Adjust any company-specific wording in `src/i18n/translations.ts` (both `en` and `fr`).
4. Open the app, user menu (top right) → Reset workspace, so the browser picks up the new seed.

## Run & Operate

- Workflows: `artifacts/quote-generator: web` (front end at `/`) and `artifacts/api-server: API Server` (AI route under `/api`).
- `pnpm --filter @workspace/quote-generator run typecheck` / `pnpm --filter @workspace/api-server run typecheck`
- `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI change.
- AI uses Replit AI Integrations (OpenAI, `gpt-5-mini`); env vars `AI_INTEGRATIONS_OPENAI_*` are managed by Replit. No other external services.

## Architecture decisions

- All workflow state lives in the browser (localStorage); the server only drafts proposal text. A failed AI call shows the error and a Retry button — never fallback text.
- Final approval is always the CFO. Director authorisation is only required for >5–10% and must be recorded on a version she did not create or last edit; >10% needs an explicit CFO confirmation inside the approve dialog.
- Editing a version that carries a director authorisation clears it. Submitted/Approved versions are locked; "New version" creates a draft copy.
- Only Approved versions can export the customer-ready PDF (browser print); everything else is watermarked "Not approved".
- Audit "quantities" values are stored as price-item codes (`hvac × 60`) and translated at display time.

## User preferences

- UI text must never use: demo, sample, synthetic, mock, fictional, dummy, placeholder (or French equivalents).
- No customer-sending action anywhere; integrations (Xero, HubSpot, Gmail, DocuSign) are simulated in-app.
- Do not publish; Replit AI Integrations is the only allowed integration.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
