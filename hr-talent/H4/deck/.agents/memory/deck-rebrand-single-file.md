---
name: Deck one-file rebrand
description: Why the Kestrel slides deck keeps company name, colours and font in a single brand file, and how to keep it that way.
---

The slides deck is a reusable template for live executive workshops. Company name, all colours and the font live only in the deck's brand file and are pushed into the CSS variables at startup; slides use theme tokens and read the company name from that file.

**Why:** the user asked that the deck be rebrandable with one edit for each workshop client.

**How to apply:** never add brand hex values to index.css or to slide files, and never hard-code the company name in slide JSX. New slides must use the theme tokens (text-primary, bg-accent, bg-bg, etc.) and import the company name from the brand file. Chart colours also come from the brand file or the CSS variables.
