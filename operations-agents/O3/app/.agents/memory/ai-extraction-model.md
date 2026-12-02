---
name: AI extraction model settings
description: Which reasoning_effort works with the fast OpenAI model behind the obligation-extraction route, and how owners are kept valid.
---
- `gpt-5.4-mini` via Replit AI Integrations rejects reasoning_effort "minimal"; "none" produced mixed English/French output in FR mode. Use "low".
  **Why:** tried all three while tuning the "Extract obligations" route; "low" was the only one giving clean French in 5–12 s.
  **How to apply:** keep "low" if the model or prompt is changed; re-test FR output after any change.
- The JSON schema is built per request with `enum` lists for clauseRef and owner, so the model can only return clauses and people that exist. Without the owner enum it returned job titles or partial names and every draft fell back to the document owner.
  **Why:** observed during UI testing of the Saint-Etienne contract.
  **How to apply:** when adding people or changing the owners payload, keep the names exact; the client excludes the read-only auditor from owners.
