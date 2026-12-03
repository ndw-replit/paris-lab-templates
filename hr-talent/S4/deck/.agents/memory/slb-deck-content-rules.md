---
name: SLB deck content rules
description: Standing content rules for the SLB Workforce Cost Planner business-case deck (used as a live workshop template).
---

- Never show the words demo, sample, synthetic, mock, fictional or test anywhere user-visible (also watch substrings like "latest", "demonstrate", "mockup").
- Use only the facts and numbers the user supplied; do not compute new percentages or invent figures, names or dates.
- The figures come from the app's model and division projections, not SLB's reported results. Keep the "in this model" and "projection" qualifiers on slides and in speaker notes; never present these figures as SLB company data.
- Brand: primary #0014DC, accent #1D4F76, background #FFFFFF, Outfit, square corners. No new stock photos or generated images.
- Rebranding must stay a one-file edit: company name, colours and font live in the deck's brand file (src/brand.ts); slides must not hardcode brand hex values or the company name.
- Do not publish the deck unless the user asks.

**Why:** the user set these rules when commissioning the deck for SLB's leadership workshops.
**How to apply:** check every edit to this deck against these rules; grep for the banned words before handing back.
