import { pgTable, text, serial } from "drizzle-orm/pg-core";

export const ingredientsTable = pgTable("ingredients", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  category: text("category").notNull().default("other"),
});

export const ingredientAliasesTable = pgTable("ingredient_aliases", {
  id: serial("id").primaryKey(),
  alias: text("alias").notNull().unique(),
  canonical: text("canonical").notNull(),
});

export type Ingredient = typeof ingredientsTable.$inferSelect;
export type IngredientAlias = typeof ingredientAliasesTable.$inferSelect;
