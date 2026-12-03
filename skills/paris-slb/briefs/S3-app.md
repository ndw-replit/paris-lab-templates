Tailor a finished app template for {{COMPANY}}. Don't build from scratch: the template is a complete, working Replit app called "Internal Talent Match" (open field roles filled by redeploying or sharing existing people before hiring). The job is to set it up as this project's web app, rebrand it and adapt its wording. Aim to finish within 10 minutes.

Step 1. Set up the app. A folder copied into the project is not picked up as an app and gets no preview, so do these three things in this order:
a) Get the template:
  git clone --depth 1 --filter=blob:none --sparse https://github.com/ndw-replit/paris-lab-templates /tmp/tpl && git -C /tmp/tpl sparse-checkout set hr-talent/S3/app
  If git asks for access, use the GitHub connection.
b) Before copying anything, create the web app artifact with exactly this slug:
  createArtifact({ artifactType: "react-vite", slug: "candidate-shortlister", previewPath: "/", title: "Internal Talent Match", description: "Internal Talent Match for {{COMPANY}}: open field roles filled by redeploying or sharing existing people before hiring. Built-in data, no sign-in." })
c) From the workspace root, copy the template over the workspace, keeping the .replit-artifact folder that createArtifact just wrote:
  find artifacts/candidate-shortlister -mindepth 1 -maxdepth 1 ! -name .replit-artifact -exec rm -rf {} + && rm -rf /tmp/tpl/hr-talent/S3/app/artifacts/candidate-shortlister/.replit-artifact && cp -r /tmp/tpl/hr-talent/S3/app/. .
Then install dependencies, restart the API server and app workflows, and check the preview opens before changing anything. artifacts/candidate-shortlister stays the project's only web app: don't rename it, move it or create another. replit.md says where the config file, translation file, seed data and AI route are.

Step 2. Rebrand in the config file: company name {{COMPANY}}, a short name and logo initials derived from it, email domain {{DOMAIN}}, primary {{PRIMARY}}, accent {{ACCENT}}, background {{BACKGROUND}}, font {{FONT}} (if it isn't a Google Font, use the closest Google Font), default language {{LANG}} ({{LANG_CODE}}). Replace "Kestrel Facilities" and "Kestrel" wherever they still appear in seed data, translations and AI prompts. Make sure text stays readable on the new colours.
{{WEBSITE_LINE}}{{CONTEXT_LINE}}If their situation asks for a feature the template doesn't have, add only the simplest version: one panel, field or button on an existing page, with the built-in data and the existing AI route, so you still finish within 10 minutes.

Step 3. Check the preview: every page opens, the header shows {{COMPANY}} in its colours, the role switcher and EN/FR toggle work, and the AI button returns text. Fix anything broken.

Rules: keep every page, role, approval step, the audit trail and the integrations page; don't add sign-in, a database or real integrations; never show the words demo, sample, synthetic, mock or fictional; don't publish; don't ask questions.
