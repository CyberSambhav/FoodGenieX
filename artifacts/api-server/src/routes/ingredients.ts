import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import {
  SearchIngredientsQueryParams,
  SearchIngredientsResponse,
  GetTrendingIngredientsResponse,
} from "@workspace/api-zod";
import { db, recipeIngredientsTable, ingredientsTable } from "@workspace/db";
import { getAliasMap, getAllIngredients } from "../lib/repositories";
import { partialRatio } from "../lib/text";

const router: IRouter = Router();

router.get("/v1/ingredients/search", async (req, res): Promise<void> => {
  const parsed = SearchIngredientsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const q = parsed.data.q.toLowerCase().trim();

  const [catalog, aliasMap] = await Promise.all([
    getAllIngredients(),
    getAliasMap(),
  ]);

  const scored = new Map<string, { name: string; score: number; category: string }>();
  for (const c of catalog) {
    const score = partialRatio(q, c.name);
    if (score >= 50) {
      const existing = scored.get(c.name);
      if (!existing || existing.score < score) {
        scored.set(c.name, { name: c.name, score, category: c.category });
      }
    }
  }
  // also check aliases for matches that point to a canonical ingredient
  for (const [alias, canonical] of aliasMap.entries()) {
    const score = partialRatio(q, alias);
    if (score >= 60) {
      const cat = catalog.find((c) => c.name === canonical);
      if (cat) {
        const existing = scored.get(cat.name);
        if (!existing || existing.score < score) {
          scored.set(cat.name, { name: cat.name, score, category: cat.category });
        }
      }
    }
  }

  const suggestions = [...scored.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((s) => ({ name: s.name, score: s.score / 100, category: s.category }));

  res.json(SearchIngredientsResponse.parse({ suggestions }));
});

router.get("/v1/recipes/trending-ingredients", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      ingredientId: recipeIngredientsTable.ingredientId,
      name: ingredientsTable.name,
      category: ingredientsTable.category,
      count: sql<number>`count(*)::int`,
    })
    .from(recipeIngredientsTable)
    .innerJoin(
      ingredientsTable,
      sql`${ingredientsTable.id} = ${recipeIngredientsTable.ingredientId}`,
    )
    .groupBy(
      recipeIngredientsTable.ingredientId,
      ingredientsTable.name,
      ingredientsTable.category,
    )
    .orderBy(sql`count(*) desc`)
    .limit(15);

  res.json(
    GetTrendingIngredientsResponse.parse({
      ingredients: rows.map((r) => ({
        name: r.name,
        usedInRecipes: r.count,
        category: r.category,
      })),
    }),
  );
});

export default router;
