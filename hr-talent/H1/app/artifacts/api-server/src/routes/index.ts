import { Router, type IRouter } from "express";
import healthRouter from "./health";
import handbookRouter from "./handbook";

const router: IRouter = Router();

router.use(healthRouter);
router.use(handbookRouter);

export default router;
