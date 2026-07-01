---
name: Orval query hooks pattern
description: How orval v8 generates React Query hooks — queries vs mutations use different export styles
---

Orval v8 generates hooks in two different styles:
- **Mutations** (POST/PUT/PATCH/DELETE): `export const use<Name> = ...` (arrow function)
- **Queries** (GET): `export function use<Name>(...) { ... }` (function declaration)

**Why:** This means `grep "^export const use"` misses all query hooks. Use `grep "^export function use"` for queries.

**How to apply:** When verifying generated hook names, grep for both patterns or just use the IDE. Never assume a GET hook doesn't exist because it wasn't in `export const` output.
