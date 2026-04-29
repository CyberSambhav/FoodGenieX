import {
  pgTable,
  integer,
  primaryKey,
  text,
} from "drizzle-orm/pg-core";
import { recipesTable } from "./recipes";
import { ingredientsTable } from "./ingredients";

export const recipeIngredientsTable = pgTable(
  "recipe_ingredients",
  {
    recipeId: integer("recipe_id")
      .notNull()
      .references(() => recipesTable.id, { onDelete: "cascade" }),
    ingredientId: integer("ingredient_id")
      .notNull()
      .references(() => ingredientsTable.id, { onDelete: "cascade" }),
    quantity: text("quantity").notNull().default(""),
  },
  (table) => [
    primaryKey({ columns: [table.recipeId, table.ingredientId] }),
  ],
);

export type RecipeIngredient = typeof recipeIngredientsTable.$inferSelect;
