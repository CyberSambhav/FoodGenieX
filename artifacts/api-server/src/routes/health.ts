import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { getRecipeCount } from "../lib/repositories";

const router: IRouter = Router();

router.get("/healthz", async (_req, res): Promise<void> => {
  const recipesSeeded = await getRecipeCount();
  const data = HealthCheckResponse.parse({ status: "ok", recipesSeeded });
  res.json(data);
});

export default router;
