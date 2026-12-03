import { Router, type IRouter } from "express";
import { DraftLeadershipSummaryBody } from "@workspace/api-zod";
import { draftCostRecommendation, RecommendationError } from "../lib/cost-recommendation";

const router: IRouter = Router();
router.post("/ai/leadership-summary", async (req, res) => {
  const parsed = DraftLeadershipSummaryBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request: " + parsed.error.message }); return; }
  const fr = parsed.data.language === "fr";
  try {
    res.json(await draftCostRecommendation(parsed.data));
  } catch (err) {
    if (err instanceof RecommendationError && err.kind === "input") {
      res.status(400).json({ error: fr ? "Les tarifs, paramètres ou limites sont invalides." : "The rates, assignment inputs or limits are invalid." });
      return;
    }
    req.log.error({ err }, "Cost recommendation generation failed");
    res.status(502).json({ error: fr ? "Le service IA n'a pas pu rédiger une réponse conforme. Veuillez réessayer." : "The AI service could not draft a compliant response. Please retry." });
  }
});
export default router;
