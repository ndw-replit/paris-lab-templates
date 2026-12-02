---
name: UI and browser-testing quirks
description: shadcn Select trigger layout pitfall and how to drive the preview with a headless browser in this workspace.
---

- shadcn `SelectTrigger` applies `[&>span]:line-clamp-1` to direct span children, which breaks flex/column layouts (avatar + name + role collapsed into one clipped line). Use `div`s for rich trigger content.
  **How to apply:** any custom content inside a SelectTrigger.
- Headless browser checks work with `playwright-core` (install in a temp dir, not the project) and `executablePath: "/repl/tools/bin/chromium"`, hitting `http://localhost:80/`. Wait ~800ms after closing a Radix Sheet before clicking what's underneath, or the click lands on the closing overlay.
