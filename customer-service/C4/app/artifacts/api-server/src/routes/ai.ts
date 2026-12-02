import { Router, type IRouter } from "express";
import { DraftRiskNoteBody, DraftRiskNoteResponse } from "@workspace/api-zod";
import { draftRiskNote } from "../lib/riskNote";

const router: IRouter = Router();

router.post("/ai/risk-note", async (req, res): Promise<void> => {
  const parsed = DraftRiskNoteBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid risk note request");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const draft = await draftRiskNote(parsed.data);
    res.json(DraftRiskNoteResponse.parse(draft));
  } catch (err) {
    req.log.error({ err }, "Risk note drafting failed");
    const message =
      err instanceof Error ? err.message : "The AI service could not draft the note.";
    res.status(502).json({ error: message });
  }
});

export default router;
