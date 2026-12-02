# Close Tracker — Kestrel Facilities

Month-end close tracker for Kestrel Facilities' finance team: close calendar, daily brief with CFO approvals, append-only audit trail and admin, in English and French.

## Run & Operate

- `pnpm --filter @workspace/close-tracker run dev` — web app (workflow "artifacts/close-tracker: web", served at `/`)
- `pnpm --filter @workspace/api-server run dev` — API server (workflow "artifacts/api-server: API Server", port 8080); only used for "Draft with AI"
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- AI env (`AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`) is provided by Replit AI Integrations. No database, no sign-in, no other external connections.

## Where things live

- **Brand config (single file):** `artifacts/close-tracker/src/config/brand.ts` — app name, company name, logo initials, email domain, primary/accent/background colours, default language. Colours are applied at runtime by `src/lib/theme.ts`.
- **Translations (single file, EN + FR):** `artifacts/close-tracker/src/i18n/translations.ts` — the FR dictionary is typed against the EN keys, so a missing French string fails typecheck. Date formatting: `src/i18n/format.ts`.
- **Seed data (single file):** `artifacts/close-tracker/src/data/seed.ts` — people, 25 close tasks, evidence, communications, audit history, integrations, notifications, and the close calendar (`CLOSE.currentDay = 3`, today = Fri 27 Nov 2026).
- **AI route:** `artifacts/api-server/src/routes/ai.ts` — `POST /api/ai/close-draft`, contract in `lib/api-spec/openapi.yaml` (operation `draftCloseCommunication`).
- **Permissions:** `artifacts/close-tracker/src/lib/permissions.ts` — role matrix and `can()`, including segregation of duties. The Admin "Roles & permissions" tab renders this same matrix.
- **Workspace state:** `artifacts/close-tracker/src/state/store.tsx` — all changes go through here and write audit entries; persisted in browser localStorage.

## How to rebrand for another customer

1. Edit `src/config/brand.ts` (names, initials, email domain, three colours).
2. Edit `src/data/seed.ts` (people, tasks, communications, audit history). Keep IDs consistent between tasks, comms and audit entries.
3. If people or roles change, check `src/lib/permissions.ts` and the role labels in `src/i18n/translations.ts`.
4. Bump the localStorage key in `src/state/store.tsx` (`close-tracker:workspace:vN`) so browsers that already opened the app pick up the new seed, or use "Reset workspace" in the user menu.

## Architecture decisions

- Front end over built-in data: everything lives in localStorage; "Reset workspace" restores `seed.ts`. The only server call is AI drafting.
- "Late" is derived, never stored: status ≠ done and due day < current close day. "Blocked" is a stored status with a required note.
- Disabled actions stay visible with a tooltip giving the reason (`Guarded` in `src/components/kit.tsx`). Segregation-of-duties is checked before the role check, so a maker sees the SoD reason on their own submitted item.
- Approved communications are held in an outbox; nothing is ever emailed.

## Product

- Overview: completion, late/blocked counts, owner progress, status note creation.
- Close calendar: Day 1–5 board and table with owner/day/late/blocked filters; task drawer for status, blocker note, evidence, due day, owner and reminders.
- Daily brief: Draft → Submitted → Approved/Rejected (reject requires a reason), "Draft with AI", approved outbox.
- Audit trail: append-only log with filters and CSV export.
- Admin: integrations (Xero, Gmail, Microsoft 365, Replit AI) with Refresh, and the roles & permissions matrix.

## User preferences

- Used as the starting template for live 20-minute executive workshops; must look like a finished enterprise product.
- Never show these words in the UI: demo, sample, synthetic, mock, fictional, dummy, placeholder.
- Use no integrations other than Replit AI Integrations. Do not publish unless asked.

## Gotchas

- Stored workspace state survives code changes. After editing `seed.ts`, use "Reset workspace" (user menu) or bump the storage key, otherwise the old data still shows.
- Anne Leroy owns tasks but is not selectable in the role switcher.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
