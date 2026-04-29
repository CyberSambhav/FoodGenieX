import { db, recipesTable, ingredientsTable, recipeIngredientsTable, ingredientAliasesTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import { SEED_RECIPES } from "../data/recipes";
import { INGREDIENT_ALIASES } from "../data/aliases";
import { logger } from "./logger";
import { invalidateCaches } from "./repositories";

const VEGETABLE_CATEGORY: Record<string, string> = {
  tomato: "vegetable",
  onion: "vegetable",
  potato: "vegetable",
  garlic: "aromatic",
  ginger: "aromatic",
  capsicum: "vegetable",
  carrot: "vegetable",
  brinjal: "vegetable",
  spinach: "leafy green",
  cabbage: "leafy green",
  cauliflower: "vegetable",
  mushroom: "vegetable",
  cucumber: "vegetable",
  courgette: "vegetable",
  "spring onions": "aromatic",
  "green chilli": "spice",
  chilli: "spice",
  "thai chilli": "spice",
  "sweet potato": "vegetable",
  paneer: "dairy",
  cheddar: "dairy",
  mozzarella: "dairy",
  parmesan: "dairy",
  feta: "dairy",
  yogurt: "dairy",
  butter: "dairy",
  cream: "dairy",
  milk: "dairy",
  ghee: "dairy",
  rice: "grain",
  "basmati rice": "grain",
  "jasmine rice": "grain",
  "sushi rice": "grain",
  "sticky rice": "grain",
  pasta: "grain",
  flour: "grain",
  bread: "grain",
  noodles: "grain",
  "rice noodles": "grain",
  oats: "grain",
  quinoa: "grain",
  bulgur: "grain",
  chicken: "meat",
  beef: "meat",
  pork: "meat",
  lamb: "meat",
  bacon: "meat",
  prawns: "seafood",
  fish: "seafood",
  crab: "seafood",
  mussels: "seafood",
  eggs: "protein",
  tofu: "protein",
  chickpeas: "legume",
  "kidney beans": "legume",
  "black beans": "legume",
  peas: "legume",
  lentils: "legume",
  "toor dal": "legume",
  "urad dal": "legume",
  cumin: "spice",
  turmeric: "spice",
  "garam masala": "spice",
  "chilli powder": "spice",
  paprika: "spice",
  cinnamon: "spice",
  coriander: "herb",
  basil: "herb",
  parsley: "herb",
  mint: "herb",
  thyme: "herb",
  oregano: "herb",
  "curry leaves": "herb",
  lemon: "citrus",
  lime: "citrus",
  "olive oil": "oil",
  oil: "oil",
  "sesame oil": "oil",
  "coconut milk": "dairy",
  coconut: "dairy",
  cashew: "nut",
  peanuts: "nut",
  "pine nuts": "nut",
  almonds: "nut",
  avocado: "fruit",
  mango: "fruit",
  pineapple: "fruit",
};

function categoryFor(name: string): string {
  return VEGETABLE_CATEGORY[name] ?? "other";
}

export async function seedDatabaseIfEmpty(): Promise<{ inserted: boolean; recipeCount: number }> {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(recipesTable);
  if (count > 0) {
    logger.info({ count }, "Recipes already seeded");
    return { inserted: false, recipeCount: count };
  }

  logger.info({ recipes: SEED_RECIPES.length }, "Seeding recipes");

  // 1. Collect all unique ingredient names
  const ingredientSet = new Set<string>();
  for (const r of SEED_RECIPES) {
    for (const ing of r.ingredients) ingredientSet.add(ing.toLowerCase());
  }

  // 2. Insert ingredients
  const ingredientRows = Array.from(ingredientSet).map((name) => ({
    name,
    category: categoryFor(name),
  }));
  const insertedIngredients = await db
    .insert(ingredientsTable)
    .values(ingredientRows)
    .returning();
  const ingredientIdByName = new Map<string, number>();
  for (const row of insertedIngredients) {
    ingredientIdByName.set(row.name, row.id);
  }

  // 3. Insert recipes
  for (const seed of SEED_RECIPES) {
    const [recipe] = await db
      .insert(recipesTable)
      .values({
        slug: seed.slug,
        title: seed.title,
        description: seed.description,
        instructions: seed.instructions,
        prepTime: seed.prepTime,
        difficulty: seed.difficulty,
        cuisineType: seed.cuisineType,
        regionTag: seed.regionTag,
        dietary: seed.dietary,
        imageEmoji: seed.imageEmoji,
      })
      .returning();
    const links = seed.ingredients.map((ing) => ({
      recipeId: recipe.id,
      ingredientId: ingredientIdByName.get(ing.toLowerCase())!,
      quantity: "",
    }));
    if (links.length > 0) {
      await db.insert(recipeIngredientsTable).values(links);
    }
  }

  // 4. Insert aliases
  const aliasRows = Object.entries(INGREDIENT_ALIASES).map(
    ([alias, canonical]) => ({
      alias: alias.toLowerCase(),
      canonical: canonical.toLowerCase(),
    }),
  );
  if (aliasRows.length > 0) {
    await db.insert(ingredientAliasesTable).values(aliasRows).onConflictDoNothing();
  }

  invalidateCaches();
  logger.info(
    { recipes: SEED_RECIPES.length, ingredients: insertedIngredients.length, aliases: aliasRows.length },
    "Seeding complete",
  );
  return { inserted: true, recipeCount: SEED_RECIPES.length };
}
