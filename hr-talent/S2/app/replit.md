# Skills Gap Tracker — SLB

English: **Skills Gap Tracker**. French: **Suivi des écarts de compétences**.
Plans the readiness of twelve people joining a Saudi Arabia land drilling crew for a 2027 ramp-up. The header always labels the data “Illustrative figures” / “Chiffres illustratifs”. These are workshop planning inputs, not SLB operational figures.

## What and where

| What | File |
| --- | --- |
| Single brand config, SLB identity, colours, Outfit, language and versioned storage key | `artifacts/training-tracker/src/config/brand.ts` |
| Brand colours applied as CSS variables | `artifacts/training-tracker/src/lib/theme.ts` |
| Complete English and French labels, seeded readiness notes, audit/status/permission codes | `artifacts/training-tracker/src/i18n/translations.ts` |
| Typed competency requirements, supervised job rates, twelve HR records, three plans, four users, integrations and audit seed | `artifacts/training-tracker/src/data/seed.ts` |
| Single pure business-rules module: gaps, paths, courses, costs, parallel supervised work, date rounding, summaries, chart geometry and permission matrix | `artifacts/training-tracker/src/lib/domain.ts` |
| Local persistence, append-only audit and guarded workflow mutations | `artifacts/training-tracker/src/state/workspace.tsx` |
| Only AI route: `POST /api/ai/renewal-brief` | `artifacts/api-server/src/routes/ai.ts` |
| AI request/response contract | `lib/api-spec/openapi.yaml` |
| Exact source-figure and permission assertions | `scripts/check-figures.ts` |

## Run & Operate

- Web artifact folder and package remain **`artifacts/training-tracker`**, **`@workspace/training-tracker`**.
- Existing web workflow serves `/`; existing API Server workflow serves `/api`. Do not modify artifact registrations or workflow definitions.
- Web command: `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/training-tracker run dev` (use the web workflow's assigned port when operating the preview).
- API command: `PORT=8080 pnpm --filter @workspace/api-server run dev` (use the API workflow's assigned port).
- `pnpm run typecheck`
- `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/training-tracker run build`
- `pnpm --filter @workspace/api-server run build`
- `pnpm --filter @workspace/api-spec run codegen` after any contract change.
- Exact-figure check with the installed workspace runner: `node node_modules/.pnpm/tsx@4.23.15/node_modules/tsx/dist/cli.mjs scripts/check-figures.ts`.
- AI uses the existing Replit AI Integrations OpenAI client and **`gpt-5.4-mini`**. Provisioned environment variables are `AI_INTEGRATIONS_OPENAI_BASE_URL` and `AI_INTEGRATIONS_OPENAI_API_KEY`; no new key is required.
- User menu → Reset workspace restores the initial plans while preserving the audit history and appending a reset entry.

## Stack

- pnpm workspaces; Node.js 24; TypeScript 5.9.
- React, Vite, wouter, shadcn/Radix UI, lucide icons and framer-motion.
- Express 5, Zod 4, OpenAPI and Orval-generated client/Zod contracts.
- No added dependencies. No database, sign-in or external integration connections.

## Architecture decisions

- All source CSV values are typed data in `seed.ts`. Empty course fields are represented by zero. Requirements are read-only.
- Every page and the API import the same pure `domain.ts` calculation functions. The API receives raw cohort, requirements and rates and computes every value before the model sees it.
- Courses are consecutive. Supervised lines run in parallel after all courses. The longest supervised line determines experience duration.
- Training weeks are `ceil(courseDays / 5)`. Experience days are `ceil(round(months × 30.4, 6))`. Ready date starts from 4 January 2027.
- The AI writes at most 120 words in the UI language, distinguishing reported capability from estimated readiness. Errors appear with Retry; there is no replacement prose.
- Approval authorises a role group's courses, jobs, readiness and training spend; it does not assert that any course or work has been completed. Editable plan content is the coordinator comment and readiness note; underlying competency data remains the source policy.
- Role permissions are data-driven and checked again in every mutation. The maker and last editor cannot approve or reject.
- Audit entries store action/status/role codes and translate at render/export time. User-authored free text is retained as entered. CSV export protects against spreadsheet formula injection.
- Integrations are simulated: Learning management system, Competency records, HR system and Replit AI. Refresh changes local state and appends an audit entry only.
- Everything persists in localStorage under `slb-skills-gap-prd-v1`. Square corners are enforced across inherited UI primitives. Primary/accent/background colours come from brand CSS variables.

## Product

1. **Cohort / Cohorte**: readiness and spend KPIs, gap-path split, two highlighted constraints, twelve-row timeline with mobilisation/horizon markers, filters by role/origin/status and a person drawer with competency matrix, actions and explanatory rules.
2. **Requirements / Exigences**: DD, MWD and FS tabs with required capability, course days/cost, course levels, supervised jobs per level and monthly crew job rate.
3. **Readiness plans / Plans de préparation**: one queue entry per role group, people and dates, spend, full interventions, editable comments/notes, AI drafting, submission, approval and rejection with comment.
4. **Audit trail / Journal d’audit**: append-only history, person/action/date filters and permission-guarded CSV export.
5. **Admin / Administration**: simulated integrations and the roles/permissions matrix.

## Roles

| Person | Role | Permission |
| --- | --- | --- |
| Claire Dubois | Learning & Competency Manager | Sees everyone; approves/rejects submitted plans and spend; cannot draft |
| Hamza Qureshi | Training Coordinator | Drafts, edits and submits all three role-group plans |
| Majed Al-Shammari | Drilling Superintendent Saudi Arabia | Drafts, edits and submits DD/MWD only; cannot approve |
| Helena Berg | People Productivity Manager | Read-only; exports the audit trail |

Initial workflow state: FS Approved (Hamza → Claire); DD Submitted by Majed; MWD Draft by Majed.

## Numbers to keep

- Today: Thursday **3 December 2026**. Plan starts Monday **4 January 2027**; mobilisation **1 April 2027**; horizon **30 June 2027**.
- **12** people, **4 DD / 4 MWD / 4 FS**. Monthly supervised job rates: **4 / 5 / 8**.
- **10** ready for mobilisation; **1** ready by 30 June; **1** not ready by 30 June.
- Training spend **$48,600**. **45 gaps = 28 Training + 11 Experience + 6 Training + experience**.
- Omar: 2 days / 1 week / $600 / 0.5 months → 27 Jan 2027.
- Lucía: 13 / 3 / $7,450 / 0 → 25 Jan.
- Faisal: 18 / 4 / $9,850 / 6 → 3 Aug. Rotary steerable operation 0→3 needs 24 supervised jobs and sets the date.
- Daniel: 2 / 1 / $600 / 2 → 13 Mar.
- Aisha: 2 / 1 / $600 / 0 → 11 Jan.
- Mateus: 11 / 3 / $6,150 / 1.2 → 3 Mar.
- Noura: 14 / 3 / $7,350 / 2.4 → 8 Apr. Real-time QC 0→2 needs 12 supervised jobs and sets the date.
- Ivan: 5 / 1 / $1,800 / 0 → 11 Jan.
- Khalid: 14 / 3 / $4,650 / 1.875 → 23 Mar.
- Grace: 4 / 1 / $1,000 / 0 → 11 Jan.
- Tariq: 11 / 3 / $3,900 / 1.25 → 4 Mar.
- Yusuf: 14 / 3 / $4,650 / 1.875 → 23 Mar.
- All dates above are in 2027. Readiness categories are mutually exclusive, not cumulative.

## Gotchas

- Set both `PORT` and `BASE_PATH=/` for Vite commands.
- Keep the existing route path and package/folder names even though the product is now a readiness tracker.
- The API TypeScript root includes the workspace so it can typecheck the shared pure frontend rules. Esbuild still bundles only the API entry.
- The plot extends to the latest ready date so Faisal's August readiness remains visible beyond the June horizon.
- Certification is binary for this PRD; do not reintroduce expiry windows, regional hubs, rotations, the six-family framework or other superseded scenario data.
- The unrelated Budget vs Actuals Cockpit registration under a hidden local folder is not this web artifact.
