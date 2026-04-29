import { Router, type IRouter } from "express";
import { RecommendRecipesBody, RecommendRecipesResponse } from "@workspace/api-zod";
import {
  getAliasMap,
  getAllIngredients,
  getAllRecipesWithIngredients,
} from "../lib/repositories";
import { processIngredients } from "../lib/ingredientProcessor";
import { computeSimilarities } from "../lib/similarity";
import { applyCulinaryBoost, confidenceLabel, type RecipeMeta } from "../lib/culinary";
import { buildCacheKey, cacheGet, cacheSet } from "../lib/cache";

const router: IRouter = Router();

router.post("/v1/recommend", async (req, res): Promise<void> => {
  const start = Date.now();
  const parsed = RecommendRecipesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { ingredients, region, cuisinePreference, filters } = parsed.data;

  const cacheKey = buildCacheKey({
    ingredients,
    region,
    cuisinePreference,
    filters: filters as Record<string, unknown> | undefined,
  });
  const cached = cacheGet<{
    correctedIngredients: unknown[];
    recipes: unknown[];
    totalCandidates: number;
  }>(cacheKey);
  if (cached) {
    const elapsedMs = Date.now() - start;
    res.json(
      RecommendRecipesResponse.parse({
        cacheHit: true,
        correctedIngredients: cached.correctedIngredients,
        recipes: cached.recipes,
        totalCandidates: cached.totalCandidates,
        elapsedMs,
      }),
    );
    return;
  }

  const [catalog, aliasMap, recipes] = await Promise.all([
    getAllIngredients(),
    getAliasMap(),
    getAllRecipesWithIngredients(),
  ]);

  const processed = processIngredients(
    ingredients,
    catalog.map((c) => ({ name: c.name, category: c.category })),
    aliasMap,
  );
  const correctedNames = processed.map((p) => p.corrected);

  // Apply filters
  let candidatePool = recipes;
  if (filters) {
    if (filters.maxPrepTime != null) {
      candidatePool = candidatePool.filter(
        (r) => r.recipe.prepTime <= filters.maxPrepTime!,
      );
    }
    if (filters.dietary && filters.dietary !== "all") {
      candidatePool = candidatePool.filter(
        (r) => r.recipe.dietary === filters.dietary,
      );
    }
    if (filters.difficulty && filters.difficulty !== "all") {
      candidatePool = candidatePool.filter(
        (r) => r.recipe.difficulty === filters.difficulty,
      );
    }
  }

  const scoringInputs = candidatePool.map((r) => ({
    id: r.recipe.id,
    ingredientNames: r.ingredients.map((i) => i.name.toLowerCase()),
  }));

  const similarities = computeSimilarities(correctedNames, scoringInputs);

  const metaMap = new Map<number, RecipeMeta>();
  for (const r of candidatePool) {
    metaMap.set(r.recipe.id, {
      id: r.recipe.id,
      cuisineType: r.recipe.cuisineType,
      regionTag: r.recipe.regionTag,
    });
  }
  const boosted = applyCulinaryBoost(similarities, metaMap, region, cuisinePreference);

  const recipeById = new Map(candidatePool.map((r) => [r.recipe.id, r]));
  const topMatches = boosted.filter((b) => b.finalScore > 0).slice(0, 12);

  const recipeMatches = topMatches
    .map((b) => {
      const rec = recipeById.get(b.recipeId);
      if (!rec) return null;
      return {
        id: rec.recipe.id,
        title: rec.recipe.title,
        slug: rec.recipe.slug,
        matchScore: Number(b.finalScore.toFixed(4)),
        confidenceLabel: confidenceLabel(b.finalScore),
        matchedIngredients: b.matched,
        missingIngredients: b.missing,
        prepTime: rec.recipe.prepTime,
        difficulty: rec.recipe.difficulty,
        cuisineType: rec.recipe.cuisineType,
        regionTag: rec.recipe.regionTag,
        dietary: rec.recipe.dietary,
        instructions: rec.recipe.instructions,
        description: rec.recipe.description,
        imageEmoji: rec.recipe.imageEmoji,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x != null);

  const correctedIngredients = processed.map((p) => ({
    raw: p.raw,
    corrected: p.corrected,
    confidence: Math.round(p.confidence) / 100,
    wasAliasResolved: p.wasAliasResolved,
  }));

  const responsePayload = {
    cacheHit: false,
    correctedIngredients,
    recipes: recipeMatches,
    totalCandidates: candidatePool.length,
    elapsedMs: Date.now() - start,
  };

  cacheSet(cacheKey, {
    correctedIngredients,
    recipes: recipeMatches,
    totalCandidates: candidatePool.length,
  });

  res.json(RecommendRecipesResponse.parse(responsePayload));
});

export default router;
