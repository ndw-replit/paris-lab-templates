# Kestrel Facilities — Spreadsheet-to-App Factory business case

A 7-slide executive business case (artifacts/app-factory-deck) asking Kestrel Facilities leadership to approve Spreadsheet-to-App Factory, built on Replit. It is the starting template for live executive workshops.

## Run & Operate

- `pnpm install` — install the workspace dependencies.
- `PORT=23485 BASE_PATH=/ pnpm --filter @workspace/app-factory-deck run dev` — run the slide deck.
- `pnpm --filter @workspace/app-factory-deck run typecheck` — check the deck's TypeScript.
- `PORT=23485 BASE_PATH=/ pnpm --filter @workspace/app-factory-deck run build` — create `artifacts/app-factory-deck/dist/public`.
- `pnpm --filter @workspace/app-factory-deck run validate-slides` — validate the manifest.
- This deck needs no database or AI credentials. Unrelated workspace API packages are not required.
- `pnpm --filter @workspace/app-factory-deck run dev` — the deck itself; run it through its workflow, which createArtifact sets up
- `pnpm --filter @workspace/app-factory-deck run validate-slides` — check the slide manifest after edits

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- React 19, Vite, Tailwind CSS
- Inter, a 16:9 responsive slide stage, and the retained SDM editing runtime
- Wouter for slide routes

## Where things live

- `artifacts/app-factory-deck/src/data/case.ts` — all slide wording and figures: problem, six metrics, solution, 3-year financials, why Replit and timeline. Edit wording here, not in the slide files.
- `artifacts/app-factory-deck/src/brand.ts` — company name, product name, colours and font, applied as CSS variables in `main.tsx`.
- `artifacts/app-factory-deck/src/data/types.ts` — the shape of the business case.
- `artifacts/app-factory-deck/src/pages/slides/` — the 7 slides: Title, Problem, Metrics, Solution, FinancialImpact, WhyReplit, Timeline.
- `artifacts/app-factory-deck/src/components/` — slide frame, infographics (`Visual.tsx`) and the customer proof line.
- `artifacts/app-factory-deck/public/title-bg.jpg` — title-slide background photo.
- `artifacts/app-factory-deck/src/data/slides-manifest.json` — slide order, titles and speaker notes.

## Architecture decisions

- One data file (`case.ts`) drives every slide, so a figure changed in a workshop updates every slide that shows it.
- Benefit totals, net benefit and payback on slide 5 are computed from the five benefit lines and the investment, never typed.
- Infographics are built from brand colours in code; no stock imagery or chart pictures.
- `artifacts/app-factory-deck` is a Replit Slides artifact (kind `slides`): it opens in Replit Slides with presenter mode and the built-in Export menu. Keep `src/App.tsx`, `src/slideLoader.ts` and `src/data/slides-manifest.json` working as they are, because the Slides viewer and the export depend on them.

## Product

1. Title on a business background photo
2. The problem today, with infographics
3. Six metrics with their baselines
4. The solution and its impact on the six metrics
5. 3-year financial impact for Kestrel Facilities (6,000 staff, €900M cost base) and a customer proof
6. Why Replit
7. Timeline and the decision

## User preferences

- Rebrand in one edit: company name, product name, colours and font live only in `artifacts/app-factory-deck/src/brand.ts`. Never hard-code hex values or the company name in slides or `index.css`.
- Never show the words demo, sample, synthetic, mock, fictional, test, dummy, placeholder or fastest anywhere in the deck, including words that contain them ("mock-up", "latest", "hottest"). Say "quickest time to value".
- Financials are projections for Kestrel Facilities. The customer proof is another company's result and is never added to the projection. Headcount benefits are hires avoided as the business grows, never redundancies.
- Brand: primary #1D3557, accent #E9C46A, background #FAF7F2, Inter. Executive style. Do not publish.

## Gotchas

- Keep slide titles on one line: the problem title at most 60 characters, other titles at most 63.
- Text inside progress and split bars must fit its segment; set `legend: true` on a split bar when a segment is under about 32%.
- Payback = ceil(year-1 investment ÷ (year-1 benefit ÷ 12)) + 1 month to go live; keep the decision on slide 7 equal to the year-1 investment.
- Copying this folder into a project does not register it as a Slides artifact, so the Slides viewer and export won't see it. Call `createArtifact({ artifactType: "slides", slug: "app-factory-deck", previewPath: "/", title, description })` first, then copy the template files over it, keeping the `.replit-artifact/` folder createArtifact wrote. Keep it the project's only Slides artifact and don't rename the folder.

## Pointers

- Artifact metadata and development command: `.replit-artifact/artifact.toml` within the artifact.
