---
name: JSX generic type arguments break the dev server
description: Why `<Component<T> ...>` syntax must not be used in web artifacts here
---
Never pass explicit type arguments to a component in JSX (e.g. `<Segmented<Mode> ...>`). `tsc` accepts it, but the Replit Vite/Babel plugin in the dev server fails with "Unexpected token" and the whole page goes blank.

**Why:** happened on the SLA dashboard first build; typecheck passed while the preview showed a Babel error overlay.

**How to apply:** let inference pick the type, or cast inside the callback (`onChange={(v) => setMode(v as Mode)}`). After a design-subagent build, grep `src` for `<[A-Z]\w*<` before screenshotting.
