import { Router, type IRouter } from "express";
import healthRouter from "./health";
import recommendRouter from "./recommend";
import ingredientsRouter from "./ingredients";
import profileRouter from "./profile";
import recipesRouter from "./recipes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(recommendRouter);
router.use(ingredientsRouter);
router.use(profileRouter);
router.use(recipesRouter);

export default router;
