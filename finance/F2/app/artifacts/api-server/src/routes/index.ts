import { Router, type IRouter } from "express";
import healthRouter from "./health";
import resolutionsRouter from "./resolutions";

const router: IRouter = Router();

router.use(healthRouter);
router.use(resolutionsRouter);

export default router;
