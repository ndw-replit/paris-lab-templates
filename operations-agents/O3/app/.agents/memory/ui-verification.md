---
name: Verifying roles in the preview
description: How to test role-specific UI when the screenshot tool cannot sign in or switch roles.
---
- The screenshot tool always opens as the default role in English. To check other roles or French, drive the system `chromium` headless over the DevTools protocol with plain Node (no packages needed) and set the prefs localStorage key (`dta.<shortname>.prefs.v1` = `{ role, lang, sidebarCollapsed }`) before navigating.
  **Why:** role and language live only in localStorage; there is no sign-in.
  **How to apply:** Radix tabs and menus need a `pointerdown` event, not `.click()`. The headless profile is temporary, so test actions don't change what the user sees in their preview.
- Check layouts at 1280 px as well as 1440 px. Wide tables (tracker, review) overflowed at 1280 until secondary columns were folded into other cells below the `2xl` breakpoint.
