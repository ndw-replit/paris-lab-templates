Tailor a finished executive deck template for {{COMPANY}}. Don't build from scratch: the template is a complete 7-slide business case for approving "Prospect POC Studio" (tailored proof-of-concepts and talk tracks per prospect). The job is to set it up as this project's Replit Slides presentation, rebrand it and adapt its wording. Slide count, style and content are already settled, so skip the slide count, style and outline questions and the outline review. Aim to finish within 10 minutes.

Step 1. Set up the Replit Slides presentation. A folder copied into the project is not picked up as a Slides artifact, so do these three things in this order:
a) Get the template:
  git clone --depth 1 --filter=blob:none --sparse https://github.com/ndw-replit/paris-lab-templates /tmp/tpl && git -C /tmp/tpl sparse-checkout set tech-product/T5/deck
  If git asks for access, use the GitHub connection.
b) Before copying anything, create the Slides artifact with exactly this slug:
  createArtifact({ artifactType: "slides", slug: "poc-studio-business-case", previewPath: "/", title: "Prospect POC Studio · {{COMPANY}}", description: "A 7-slide executive business case asking the {{COMPANY}} leadership team to approve Prospect POC Studio." })
c) From the workspace root, copy the template over the workspace, keeping the .replit-artifact folder that createArtifact just wrote:
  find artifacts/poc-studio-business-case -mindepth 1 -maxdepth 1 ! -name .replit-artifact -exec rm -rf {} + && rm -rf /tmp/tpl/tech-product/T5/deck/artifacts/poc-studio-business-case/.replit-artifact && cp -r /tmp/tpl/tech-product/T5/deck/. .
Then install dependencies, restart the deck's workflow and check the preview shows slide 1 before changing anything. artifacts/poc-studio-business-case stays the project's only Slides artifact: don't rename it, move it or create another. replit.md says where everything lives.

Step 2. Rebrand in src/brand.ts: company name {{COMPANY}}, primary {{PRIMARY}}, accent {{ACCENT}}, background {{BACKGROUND}}, font {{FONT}} (if it isn't a Google Font, use the closest Google Font). Replace "Kestrel Facilities" and "Kestrel" everywhere else too, except in the artifacts/poc-studio-business-case folder name and package name, which stay as they are. Write every slide and speaker note in {{LANG}}: slide wording and figures are in src/data/case.ts, fixed labels are in src/pages/slides/ and src/components/, and speaker notes are in src/data/slides-manifest.json.
{{WEBSITE_LINE}}{{CONTEXT_LINE}}
Step 3. Keep the 7 slides, their figures and layout; change wording in src/data/case.ts only where their situation calls for it. The figures are sized for one mid-sized business: if {{COMPANY}} is a large group, describe the scope as one {{COMPANY}} business unit wherever the case gives company-wide figures such as headcount, revenue or cost base, and never present them as the whole group's. Slide 5 already shows a "Customer proof" line: "A US defence software firm cut its bid costs about 20x." Keep it, and write the line, its "Customer proof" label, its "Another company's result. Not included in this projection." note and the slide 5 speaker note in {{LANG}}. It is another company's result: keep its company description and figures exactly, and never present it as a {{COMPANY}} figure. Check every slide renders without overflow and every slide title stays on one line.

Step 4. Finish in Replit Slides: run `pnpm --filter @workspace/poc-studio-business-case run validate-slides` and fix anything it reports, restart the deck's workflow, take the slide 1 cover screenshot (app preview of poc-studio-business-case, path /slide1) and present the deck with presentArtifact.

Rules: never show the words demo, sample, synthetic, mock or fictional; don't publish; don't ask questions.
