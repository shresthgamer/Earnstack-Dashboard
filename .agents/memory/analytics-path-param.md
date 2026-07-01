---
name: Analytics path param fix
description: Orval generates a TS2308 type collision when two endpoints share a parent path with params — fixed by moving period to path param
---

The endpoint `/products/{id}/analytics` with a `?period` query param caused Orval to generate two types both named `FetchProductAnalyticsParams`, causing TS2308.

**Fix:** Use `/products/{id}/analytics/{period}` with `period` as a path parameter instead of a query parameter.

**Why:** Orval names generated param types after the operation ID + "Params". Two endpoints sharing a base path can collide.

**How to apply:** Whenever adding query params to a nested analytics or sub-resource endpoint, prefer path params to avoid naming collisions in generated code.
