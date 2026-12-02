import { Router, type IRouter } from "express";
import healthRouter from "./health";
import talkTrackRouter from "./talk-track";

const router: IRouter = Router();

router.use(healthRouter);
router.use(talkTrackRouter);

export default router;
