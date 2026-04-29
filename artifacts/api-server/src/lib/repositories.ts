import { eq, sql } from "drizzle-orm";
import {
  db,
  recipesTable,
  ingredientsTable,
  recipeIngredientsTable,
  ingredientAliasesTable,
  type Recipe,
} from "@workspace/db";

export interface RecipeWithIngredients {
  recipe: Recipe;
  ingredients: { id: number; name: string; category: string }[];
}

let cachedAll: RecipeWithIngredients[] | null = null;
let cachedAliasMap: Map<string, string> | null = null;
let cachedIngredients: { id: number; name: string; category: string }[] | null =
  null;

export function invalidateCaches(): void {
  cachedAll = null;
  cachedAliasMap = null;
  cachedIngredients = null;
}

export async function getAllRecipesWithIngredients(): Promise<
  RecipeWithIngredients[]
> {
  if (cachedAll) return cachedAll;

  const recipes = await db.select().from(recipesTable);
  const joins = await db
    .select({
      recipeId: recipeIngredientsTable.recipeId,
      ingredientId: ingredientsTable.id,
      name: ingredientsTable.name,
      category: ingredientsTable.category,
    })
    .from(recipeIngredientsTable)
    .innerJoin(
      ingredientsTable,
      eq(recipeIngredientsTable.ingredientId, ingredientsTable.id),
    );

  const byRecipe = new Map<number, { id: number; name: string; category: string }[]>();
  for (const row of joins) {
    const arr = byRecipe.get(row.recipeId) ?? [];
    arr.push({ id: row.ingredientId, name: row.name, category: row.category });
    byRecipe.set(row.recipeId, arr);
  }

  cachedAll = recipes.map((r) => ({
    recipe: r,
    ingredients: byRecipe.get(r.id) ?? [],
  }));
  return cachedAll;
}

export async function getAllIngredients(): Promise<
  { id: number; name: string; category: string }[]
> {
  if (cachedIngredients) return cachedIngredients;
  const rows = await db.select().from(ingredientsTable);
  cachedIngredients = rows;
  return rows;
}

export async function getAliasMap(): Promise<Map<string, string>> {
  if (cachedAliasMap) return cachedAliasMap;
  const rows = await db.select().from(ingredientAliasesTable);
  const map = new Map<string, string>();
  for (const r of rows) map.set(r.alias.toLowerCase(), r.canonical.toLowerCase());
  cachedAliasMap = map;
  return map;
}

export async function getRecipeCount(): Promise<number> {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(recipesTable);
  return count;
}
