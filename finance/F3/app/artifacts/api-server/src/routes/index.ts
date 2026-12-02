import { Router, type IRouter } from "express";
import healthRouter from "./health";
import treasuryBriefRouter from "./treasury-brief";

const router: IRouter = Router();

router.use(healthRouter);
router.use(treasuryBriefRouter);

export default router;
