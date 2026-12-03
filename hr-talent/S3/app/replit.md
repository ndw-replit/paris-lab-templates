# Internal Talent Match | SLB

Internal deployment desk for the 2027 resourcing plan. Existing people are allocated before an external hire is proposed: Redeploy, Share, Train & redeploy, then Hire. English and French interfaces show the same deterministic decisions. The header identifies the records as **Illustrative figures / Chiffres illustratifs**.

## What & where

| What | File |
| --- | --- |
| Single brand config: SLB, colours, Outfit, English default, business date and versioned storage key | `artifacts/candidate-shortlister/src/config/brand.ts` |
| All visible interface text and complete English/French source-value labels | `artifacts/candidate-shortlister/src/i18n/translations.ts` |
| Typed CSV records: 8 open roles, 16 people; four actors, permissions, proposals, integrations and initial audit | `artifacts/candidate-shortlister/src/data/seed.ts` |
| Pure eligibility, score, sequential allocation, KPI and AI-brief functions | `artifacts/candidate-shortlister/src/lib/business-rules.ts` |
| Permission, location and segregation-of-duties gates | `artifacts/candidate-shortlister/src/lib/permissions.ts` |
| Browser state, transitions and append-only audit | `artifacts/candidate-shortlister/src/store/store.tsx` |
| One AI route: Draft move proposal | `artifacts/api-server/src/routes/assessments.ts` |
| Shared AI drafting function, content validation and one corrective retry | `artifacts/api-server/src/lib/move-proposal.ts` |
| API contract and generated clients | `lib/api-spec/openapi.yaml`, `lib/api-client-react`, `lib/api-zod` |
| Reconciliation and governance-rule assertions | `scripts/check-figures.ts` |

## Run & Operate

- Web artifact folder remains **`artifacts/candidate-shortlister`**, package **`@workspace/candidate-shortlister`**, preview `/`.
- API server remains **`artifacts/api-server`**, served at `/api`; only one AI route: `POST /api/assessments/draft`.
- Use the existing web and API workflows; their definitions and artifact metadata are unchanged.
- Manual web start: `PORT=5000 BASE_PATH=/ pnpm --filter @workspace/candidate-shortlister run dev`.
- Manual API start: `PORT=8080 pnpm --filter @workspace/api-server run dev`. The preview proxy routes `/api` to this server.
- Full typecheck: `pnpm run typecheck`.
- Web production build: `PORT=5000 BASE_PATH=/ pnpm --filter @workspace/candidate-shortlister run build`.
- Reconcile all PRD figures: `node --experimental-strip-types scripts/check-figures.ts`.
- Verify AI brief formatting and retry behaviour: `pnpm --filter @workspace/scripts exec tsx check-move-proposals.ts`. Add `--live` to draft all eight roles in both languages with the provisioned integration; results are written outside the repository at `/tmp/slb-move-proposals.json`.
- Regenerate the API after contract changes: `pnpm --filter @workspace/api-spec run codegen`.
- No database, sign-in or new API keys. Replit AI Integrations provisions the existing `AI_INTEGRATIONS_OPENAI_*` environment variables.
- User menu → Reset workspace restores the initial proposals and integrations, retains existing audit history, and appends a reset event.

## Stack

- pnpm workspace, Node.js 24, TypeScript 5.9.
- React, Vite, Tailwind, shadcn/ui, wouter and recharts. Outfit is loaded through Google Fonts.
- Express 5 and the existing OpenAI SDK through Replit AI Integrations: `gpt-5-mini`, minimal reasoning, JSON output.
- Orval generates the React client and Zod request schema. No added npm dependencies.

## Architecture decisions

- All working state is stored in versioned localStorage under the `slb-internal-talent-match.v2` namespace. No HR or resourcing system is contacted.
- Typed records preserve the supplied CSV values. Matching is a pure function, with no model input and no stored score overrides.
- Roles process by start date, then ID. Once selected, a person is reserved for all later roles.
- Eligible means same role; no more than one level below; home-based people stay in their home country; availability within 60 days; a share extends at least 30 days past the start; and no earlier allocation.
- Scores are skill 40/20, timing 20/10/5, coverage 10/5, certifications 15 minus 5 per missing certificate, mobility 5, rotation 5, language 5. Maximum 100. Qualification requires the level and every certificate.
- Decision priority is qualified permanent, qualified share, permanent requiring development, then external hire. Within each category: descending score, earliest availability, then person ID.
- Hires avoided excludes temporary shares. Hiring cost avoided is a labelled estimate using the $40,000-per-hire assumption.
- Every page and AI brief uses the same computed plan. Approval statuses never change the matching outcome.
- The AI receives one already-computed human-labelled brief, using the app's translations, written-out dates and fit statements in words. Role start, available-from date and mobility preference are separate facts: only the role start can be described as the move/start date. It targets 70–100 words, never exceeds 120, performs no arithmetic and never mentions pay. The reusable drafting function rejects identifiers, quoted values, ISO dates, effective-date wording and disallowed terminology, retries a content failure once with a specific correction, then returns an error if the retry also fails. Output is editable; failures show Retry without substitute text.
- Audit stores action, actor, role and status codes; these render in either language. User-entered justification and comments retain their authored language; seeded justifications have complete English/French versions.
- Matrix checks are applied in the UI and the store. Draft → Submitted → Approved / Rejected. Only Marcus approves or rejects; the maker or last editor is excluded from both actions. Both approval and rejection require a comment.
- Brand colours are CSS variables, with white-on-blue controls, readable semantic badges and square corners throughout.

## Product

1. **Deployment plan / Plan de déploiement** (`/`): five KPI cards, internal-fill breakdown, decision donut, backfill and level-sign-off alerts, location/decision filters, ordered role table and CSV export. Role drawers show every eligible candidate and score component, followed by every exclusion reason.
2. **People / Collaborateurs** (`/people`): the 16 people, role/country/status/search filters, availability windows, certification and language evidence, mobility, rotation and allocation status. A person drawer shows the outcome for each role.
3. **Proposals / Propositions** (`/proposals`): one proposal per role, status/location filters and approval queue. Open a proposal to draft with AI, edit, save, submit, approve, reject with a comment or revise a rejection.
4. **Audit trail / Piste d’audit** (`/audit`): action, actor and date filters, translated changes and permission-controlled CSV export.
5. **Admin / Administration** (`/admin`): local HR system, Competency records, Resourcing plan and Replit AI integration cards; Refresh appends an audit entry only. The second tab shows the complete roles-and-permissions matrix.

## Roles

| Actor | Role | Scope |
| --- | --- | --- |
| Marcus Webb | Workforce Manager | Approves/rejects proposals and hire requests for all locations |
| Priya Raman | Talent Deployment Partner | Runs matching; drafts, edits and submits all proposals |
| Faris Al-Otaibi | Operations Manager Saudi Arabia | Drafts, edits and submits Saudi Arabia proposals only; no approval rights |
| Helena Berg | People Productivity Manager | Read-only records; exports the audit trail |

All four roles can inspect the matrix and reset their local workspace. Only Helena exports the audit trail. The header role switcher records changes in the audit.

## Numbers to keep

- Today is Thursday **3 December 2026**. Planning horizon is January–December 2027.
- **8** open roles, **7** filled internally: **5** Redeploy, **1** Share, **1** Train & redeploy. **1** external hire.
- **6** hires avoided; estimated hiring cost avoided **$240,000**, assuming **$40,000** per hire.
- Processing order and selected scores: R-01 Jake Morrison **95**; R-03 Emily Chen **95**; R-06 Abdullah Al-Zahrani **80**; R-02 Hassan Al-Mansoori **100**; R-05 Hire; R-04 Nur Aisyah Rahman **100**; R-07 Erik Nilsen **90**; R-08 Ole Johansen **95**.
- R-01 ranked: Jake **95**, Liam O'Brien **90**, Hassan **90**, Saad Al-Shehri **80 Gap**.
- R-03: Emily **95**, Carlos Ruiz **75 Gap**. Emily’s share ends **31 May 2027**, requiring backfill from **1 June 2027**.
- R-06: Abdullah is **Level 1**, requiring **Level 2** sign-off before **1 April 2027**.
- R-05: Ingrid Larsen is home-based in Norway; Yousef Al-Amri is available **106 days** after the start.
- R-04: Nur **100**, Carlos **95 Gap** (missing H2S), Lars Eriksen **80 Gap**.
- R-07: Erik **90**, Santiago Herrera **80 Gap**. R-08: Ole **95**, João Pereira **75 Gap**.
- Seed proposals: R-01 Approved, drafted by Priya and approved by Marcus; R-02 and R-03 Submitted by Faris; five remaining Draft by Priya.

## Gotchas

- Do not rename the web artifact/package, add a server, edit workflow metadata or connect external systems.
- `PORT` and `BASE_PATH=/` are required even for a web production build.
- Run codegen after editing OpenAPI; do not hand-edit generated clients.
- The check script runs directly with Node’s TypeScript stripping and does not require an app server.
- Matching priority is not simply the highest score across all candidates: permanent qualified candidates precede shares.
- A 30-day share window and 60-day late availability are inclusive boundaries.
- Square corners are enforced globally, including component-library primitives and score bars.
- AI requires the provisioned integration environment; failures must remain visible and retryable.
