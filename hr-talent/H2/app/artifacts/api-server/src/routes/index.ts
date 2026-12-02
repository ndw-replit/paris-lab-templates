import { Router, type IRouter } from "express";
import healthRouter from "./health";
import draftReplyRouter from "./draft-reply";

const router: IRouter = Router();

router.use(healthRouter);
router.use(draftReplyRouter);

export default router;
