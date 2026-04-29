import {
  pgTable,
  text,
  serial,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";

export const recipesTable = pgTable("recipes", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  instructions: text("instructions").array().notNull(),
  prepTime: integer("prep_time").notNull(),
  difficulty: text("difficulty").notNull(),
  cuisineType: text("cuisine_type").notNull(),
  regionTag: text("region_tag").notNull(),
  dietary: text("dietary").notNull().default("all"),
  imageEmoji: text("image_emoji").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Recipe = typeof recipesTable.$inferSelect;
export type InsertRecipe = typeof recipesTable.$inferInsert;
