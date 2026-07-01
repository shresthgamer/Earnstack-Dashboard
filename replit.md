# EarnStack

A dark-themed SaaS dashboard for digital product creators to manage, publish, and track their digital products.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, served at `/api`)
- `pnpm --filter @workspace/earnstack run dev` — run the frontend (port 22220, served at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed the database with sample data
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19, Vite 7, Tailwind CSS, shadcn/ui, framer-motion, recharts, wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/products.ts` — DB schema (products, categories, files, analytics, sales)
- `lib/api-client-react/src/generated/` — generated React Query hooks + Zod schemas (do not edit)
- `artifacts/api-server/src/routes/` — Express route handlers (products, categories, analytics)
- `artifacts/earnstack/src/pages/` — frontend pages
- `artifacts/earnstack/src/components/layout/AppLayout.tsx` — sidebar layout

## Architecture decisions

- Contract-first API: OpenAPI spec drives generated Zod schemas and React Query hooks via Orval codegen
- `/products/{id}/analytics/{period}` uses path param (not query) to avoid Orval-generated TS2308 collision on `Params` type name
- Dark mode enforced by adding `dark` class to `<html>` element in `main.tsx`
- Seed data in `scripts/src/seed.ts` uses `.onConflictDoNothing()` so it's safe to run multiple times
- Query hooks for `useFetchProductAnalytics` and `useListProductFiles` require explicit `queryKey` in options due to orval-generated type constraint

## Product

- **Dashboard** (`/`) — stats overview, revenue chart, product grid/list with search and status filter
- **Create Product** (`/products/new`) — 7-step wizard (Basic Info → Type → Files → Pricing → Delivery → SEO → Publish)
- **Product Detail** (`/products/:id`) — metrics, revenue chart per product, file list, description, SEO preview
- **Edit Product** (`/products/:id/edit`) — same wizard pre-filled with existing product data
- **Analytics** (`/analytics`) — store-wide revenue/sales chart, top products, recent sales with period selector

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm run typecheck:libs` after changing `lib/db` or `lib/api-spec` before typechecking leaf packages
- The `scripts` package needs `@workspace/db` as a devDependency to run seed scripts
- Orval only generates `export const use*` for mutations; queries use `export function use*` (easy to miss with grep)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
