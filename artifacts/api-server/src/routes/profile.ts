import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import {
  GetProfileResponse,
  UpdateProfileBody,
  UpdateProfileResponse,
} from "@workspace/api-zod";
import { db, userPreferencesTable } from "@workspace/db";

const router: IRouter = Router();
const COOKIE_NAME = "fgx_session";
const COOKIE_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

function getOrSetSessionId(req: import("express").Request, res: import("express").Response): string {
  const existing = req.cookies?.[COOKIE_NAME];
  if (typeof existing === "string" && existing.length > 0) return existing;
  const sid = randomUUID();
  res.cookie(COOKIE_NAME, sid, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE_MS,
    path: "/",
  });
  return sid;
}

router.get("/v1/profile", async (req, res): Promise<void> => {
  const sid = getOrSetSessionId(req, res);
  const [row] = await db
    .select()
    .from(userPreferencesTable)
    .where(eq(userPreferencesTable.sessionId, sid));

  const profile = row
    ? {
        region: row.region ?? undefined,
        cuisinePreference: row.cuisinePreference ?? undefined,
        dietary: row.dietary ?? undefined,
        savedIngredients: row.savedIngredients ?? [],
      }
    : { savedIngredients: [] };

  res.json(GetProfileResponse.parse(profile));
});

router.post("/v1/profile", async (req, res): Promise<void> => {
  const sid = getOrSetSessionId(req, res);
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const values = {
    sessionId: sid,
    region: data.region ?? null,
    cuisinePreference: data.cuisinePreference ?? null,
    dietary: data.dietary ?? null,
    savedIngredients: data.savedIngredients ?? [],
  };

  const [row] = await db
    .insert(userPreferencesTable)
    .values(values)
    .onConflictDoUpdate({
      target: userPreferencesTable.sessionId,
      set: {
        region: values.region,
        cuisinePreference: values.cuisinePreference,
        dietary: values.dietary,
        savedIngredients: values.savedIngredients,
      },
    })
    .returning();

  res.json(
    UpdateProfileResponse.parse({
      region: row.region ?? undefined,
      cuisinePreference: row.cuisinePreference ?? undefined,
      dietary: row.dietary ?? undefined,
      savedIngredients: row.savedIngredients ?? [],
    }),
  );
});

export default router;
