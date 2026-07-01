---
name: DB lib rebuild rule
description: After changing lib/db or lib/api-spec, must rebuild lib declarations before leaf package typechecks
---

When you add or change exports in any `lib/*` package (especially `lib/db` or `lib/api-spec`), the leaf packages (`artifacts/api-server`, `artifacts/earnstack`) will fail typechecking with "has no exported member" errors until the lib declarations are rebuilt.

**Fix:** Run `pnpm run typecheck:libs` (which runs `tsc --build` on all composite libs) before running leaf typechecks.

**Why:** Composite libs emit `.d.ts` declaration files. Stale declarations cause false "missing export" errors in consumers.

**How to apply:** Always run `pnpm run typecheck:libs` after any lib change, before checking dependent artifacts.
