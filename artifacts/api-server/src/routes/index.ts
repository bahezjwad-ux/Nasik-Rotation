import { Router } from "express";
import healthRouter from "./health.js";
import rotationRouter from "./rotation.js";
import authRouter from "./auth.js";
import baharRouter from "./bahar.js";

const router: any = Router();

router.use(healthRouter);
router.use(rotationRouter);
router.use(authRouter);
router.use(baharRouter);

export default router;
