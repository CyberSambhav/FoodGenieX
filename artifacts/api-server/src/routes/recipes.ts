import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import {
  GetFeaturedRecipesResponse,
  GetRecipeStatsResponse,
} from "@workspace/api-zod";
import { db, recipesTable } from "@workspace/db";
import { getAllRecipesWithIngredients } from "../lib/repositories";

const router: IRouter = Router();

const CUISINE_EMOJI: Record<string, string> = {
  "North Indian": "🍛",
  "South Indian": "🥥",
  "Indo-Chinese": "🥡",
  "Indian Street Food": "🌯",
  Mediterranean: "🫒",
  Mexican: "🌮",
  Chinese: "🥟",
  Italian: "🍝",
  Thai: "🍜",
  Japanese: "🍣",
  Korean: "🍚",
  French: "🥖",
  British: "🍳",
  American: "🍔",
  Vietnamese: "🥢",
  Spanish: "🦐",
  Tibetan: "🥟",
  Peruvian: "🐟",
};

router.get("/v1/recipes/featured", async (_req, res): Promise<void> => {
  const all = await getAllRecipesWithIngredients();
  const seenCuisines = new Set<string>();
  const featured: typeof all = [];
  for (const r of all) {
    if (!seenCuisines.has(r.recipe.cuisineType)) {
      seenCuisines.add(r.recipe.cuisineType);
      featured.push(r);
      if (featured.length >= 8) break;
    }
  }

  const payload = {
    recipes: featured.map((f) => ({
      id: f.recipe.id,
      title: f.recipe.title,
      slug: f.recipe.slug,
      cuisineType: f.recipe.cuisineType,
      regionTag: f.recipe.regionTag,
      difficulty: f.recipe.difficulty,
      prepTime: f.recipe.prepTime,
      imageEmoji: f.recipe.imageEmoji,
      description: f.recipe.description,
      keyIngredients: f.ingredients.slice(0, 5).map((i) => i.name),
    })),
  };
  res.json(GetFeaturedRecipesResponse.parse(payload));
});

router.get("/v1/recipes/stats", async (_req, res): Promise<void> => {
  const all = await getAllRecipesWithIngredients();
  const byCuisineMap = new Map<string, number>();
  const byDifficultyMap = new Map<string, number>();
  const ingredientSet = new Set<number>();
  let prepSum = 0;
  for (const r of all) {
    byCuisineMap.set(r.recipe.cuisineType, (byCuisineMap.get(r.recipe.cuisineType) ?? 0) + 1);
    byDifficultyMap.set(r.recipe.difficulty, (byDifficultyMap.get(r.recipe.difficulty) ?? 0) + 1);
    for (const ing of r.ingredients) ingredientSet.add(ing.id);
    prepSum += r.recipe.prepTime;
  }

  const totalRecipes = all.length;
  const [{ totalIngredientCount }] = await db
    .select({ totalIngredientCount: sql<number>`count(*)::int` })
    .from(recipesTable);

  const byCuisine = [...byCuisineMap.entries()]
    .map(([cuisine, count]) => ({
      cuisine,
      count,
      emoji: CUISINE_EMOJI[cuisine] ?? "🍽️",
    }))
    .sort((a, b) => b.count - a.count);

  const byDifficulty = (["easy", "medium", "hard"] as const).map((d) => ({
    difficulty: d,
    count: byDifficultyMap.get(d) ?? 0,
  }));

  res.json(
    GetRecipeStatsResponse.parse({
      totalRecipes,
      totalIngredients: ingredientSet.size,
      averagePrepTime: totalRecipes > 0 ? Math.round(prepSum / totalRecipes) : 0,
      byCuisine,
      byDifficulty,
    }),
  );
  void totalIngredientCount;
});

export default router;
