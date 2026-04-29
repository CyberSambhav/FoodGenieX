import {
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const userPreferencesTable = pgTable("user_preferences", {
  sessionId: text("session_id").primaryKey(),
  region: text("region"),
  cuisinePreference: text("cuisine_preference"),
  dietary: text("dietary"),
  savedIngredients: text("saved_ingredients").array().notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type UserPreference = typeof userPreferencesTable.$inferSelect;
