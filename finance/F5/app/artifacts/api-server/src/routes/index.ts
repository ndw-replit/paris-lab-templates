import { Router, type IRouter } from "express";
import healthRouter from "./health";
import reviewNotesRouter from "./reviewNotes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(reviewNotesRouter);

export default router;
