# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## FoodGenieX

AI ingredient-based recipe recommender (`artifacts/foodgeniex` web + `artifacts/api-server` API).

**Features**: Hybrid Jaccard(0.45)+Cosine(0.55) scoring with TF-IDF; fuzzy matching (Levenshtein, threshold 80); alias resolution (~70 pairs e.g. `pneer→paneer`); region (+0.15) and cuisine (+0.10) boosts; MD5-keyed in-memory cache (1hr TTL); 114 seed recipes across 13 cuisines.

**Endpoints** (`/api/v1/`): `POST /recommend`, `GET /ingredients/search?q=`, `GET /recipes/:slug`, `GET /recipes/stats`, `GET/PUT /profile` (cookie session `fgx_session`).

**Frontend**: 3 screens (landing search, results grid, full-screen recipe modal) + profile drawer. Vibrant farmers-market palette: tomato red `#E8402A`, mango amber `#F5A623`, herb green `#3D8B37`, blueberry `#4A3FA0`, lemon `#FFD93D`, bg `#FFFDF5`, Nunito font.

**Backend libs** (`artifacts/api-server/src/lib/`): `text.ts`, `ingredientProcessor.ts`, `similarity.ts`, `culinary.ts`, `cache.ts`, `repositories.ts`, `seed.ts` (auto-runs on startup).

**DB tables**: `recipes`, `ingredients`, `ingredient_aliases`, `recipe_ingredients`, `user_preferences`.

**API contracts**: All routes generated from `lib/api-spec/openapi.yaml`; client hooks in `@workspace/api-client-react`.
