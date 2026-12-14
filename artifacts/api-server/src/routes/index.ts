import { Router, type IRouter } from "express";
import healthRouter from "./health";
import rotationRouter from "./rotation";
import authRouter from "./auth";
import baharRouter from "./bahar";

const router: IRouter = Router();

router.use(healthRouter);
router.use(rotationRouter);
router.use(authRouter);
router.use(baharRouter);

export default router;
