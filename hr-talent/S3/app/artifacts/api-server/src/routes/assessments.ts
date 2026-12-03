import { Router, type IRouter } from "express";
import { DraftAssessmentBody } from "@workspace/api-zod";
import { draftMoveProposal } from "../lib/move-proposal";

const router: IRouter = Router();

/** The sole AI route writes from a translated, human-labelled computed brief. */
router.post("/assessments/draft", async (req, res) => {
  const parsed = DraftAssessmentBody.safeParse(req.body);
  const french = req.body?.language === "fr";
  if (!parsed.success) {
    res.status(400).json({ error: french ? "Données de proposition invalides." : "Invalid proposal data." });
    return;
  }
  try {
    res.json(await draftMoveProposal(parsed.data));
  } catch (err) {
    req.log.error({ err }, "Move proposal drafting failed");
    res.status(502).json({ error: french ? "La proposition IA n’a pas pu être rédigée. Veuillez réessayer." : "The AI proposal could not be drafted. Please retry." });
  }
});
export default router;
