---
name: Workshop template rules
description: Standing rules for the Kestrel Asset & Maintenance Tracker template and how to verify its business rules without a browser.
---

The user said: "don't publish, use no integrations other than Replit AI Integrations, don't ask questions, and keep going until every page works in the preview."
**Why:** the app is a starting template for live executive workshops; it must look finished and stay self-contained.
**How to apply:** never suggest or run a publish; never add connectors (SAP/M365/Gmail are simulated cards only); never show the words demo, sample, synthetic, mock, fictional, dummy or placeholder in the UI.

Verifying store rules (roles, segregation of duties, overdue counts) is faster headless than by screenshots: bundle a throwaway test file placed inside the artifact's src with the api-server's esbuild (`--alias:@=./src --external:react`), stub `localStorage`, run with node, then delete it. Screenshots can't switch roles because the person lives in localStorage.

A stray "Budget vs Actuals Cockpit" artifact under `.local/conversation-workspace/...` also claims preview path "/"; it is not part of this project and its workflow is not started. Leave it alone.
