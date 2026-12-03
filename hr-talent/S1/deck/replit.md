# SLB — Workforce Forecast business case

A 7-slide executive business case (artifacts/workforce-dashboard-case) asking six SLB division leaders to approve Workforce Forecast, built on Replit. Its illustrative projection covers one division: 1,005 field people across 6 locations in this model.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- `pnpm --filter @workspace/workforce-dashboard-case run dev` — the deck itself; run it through its workflow, which createArtifact sets up
- `pnpm --filter @workspace/workforce-dashboard-case run validate-slides` — check the slide manifest after edits

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/workforce-dashboard-case/src/data/case.ts` — all slide wording and figures: problem, six metrics, solution, 3-year financials, why Replit and timeline. Edit wording here, not in the slide files.
- `artifacts/workforce-dashboard-case/src/brand.ts` — company name, product name, colours and font, applied as CSS variables in `main.tsx`.
- `artifacts/workforce-dashboard-case/src/data/types.ts` — the shape of the business case.
- `artifacts/workforce-dashboard-case/src/pages/slides/` — the 7 slides: Title, Problem, Metrics, Solution, FinancialImpact, WhyReplit, Timeline.
- `artifacts/workforce-dashboard-case/src/components/` — slide frame, infographics (`Visual.tsx`) and the customer proof line.
- `artifacts/workforce-dashboard-case/public/title-bg.jpg` — title-slide background photo.
- `artifacts/workforce-dashboard-case/src/data/slides-manifest.json` — slide order, titles and speaker notes.

## Architecture decisions

- One data file (`case.ts`) drives every slide, so a figure changed in a workshop updates every slide that shows it.
- Benefit totals, net benefit and payback on slide 5 are computed from the five benefit lines and the investment, never typed.
- Infographics are built from brand colours in code; no stock imagery or chart pictures.
- `artifacts/workforce-dashboard-case` is a Replit Slides artifact (kind `slides`): it opens in Replit Slides with presenter mode and the built-in Export menu. Keep `src/App.tsx`, `src/slideLoader.ts` and `src/data/slides-manifest.json` working as they are, because the Slides viewer and the export depend on them.

## Product

1. Title on a business background photo
2. The problem today, with infographics
3. Six metrics with their baselines
4. The solution and its impact on the six metrics
5. 3-year projected financial impact for one SLB division (in this model, 1,005 field people across 6 locations) and a customer proof
6. Why Replit
7. Timeline and the decision

## User preferences

- Rebrand in one edit: company name, product name, colours and font live only in `artifacts/workforce-dashboard-case/src/brand.ts`. Never hard-code hex values or the company name in slides or `index.css`.
- Never show the words demo, sample, synthetic, mock, fictional, test, dummy, placeholder or fastest anywhere in the deck, including words that contain them ("mock-up", "latest", "hottest"). Say "quickest time to value".
- Financials are projections for SLB. The customer proof is another company's result and is never added to the projection. Headcount benefits are hires avoided as the business grows, never redundancies.
- Brand: primary #0014DC, accent #1D4F76, background #FFFFFF, text #0B1530, muted #596579, line #E1E5EB, Outfit. Executive style. Do not publish.

## Gotchas

- Keep slide titles on one line: the problem title at most 60 characters, other titles at most 63.
- Text inside progress and split bars must fit its segment; set `legend: true` on a split bar when a segment is under about 32%.
- Payback = ceil(year-1 investment ÷ (year-1 benefit ÷ 12)) + 1 month to go live; keep the decision on slide 7 equal to the year-1 investment.
- Copying this folder into a project does not register it as a Slides artifact, so the Slides viewer and export won't see it. Call `createArtifact({ artifactType: "slides", slug: "workforce-dashboard-case", previewPath: "/", title, description })` first, then copy the template files over it, keeping the `.replit-artifact/` folder createArtifact wrote. Keep it the project's only Slides artifact and don't rename the folder.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
