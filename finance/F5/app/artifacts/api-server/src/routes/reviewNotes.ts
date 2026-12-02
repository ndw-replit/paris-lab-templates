import { Router, type IRouter } from "express";
import { DraftReviewNoteBody, DraftReviewNoteResponse } from "@workspace/api-zod";
import { DraftError, draftReviewNote } from "../lib/reviewNoteDrafter";

const router: IRouter = Router();

router.post("/review-notes/draft", async (req, res): Promise<void> => {
  const parsed = DraftReviewNoteBody.safeParse(req.body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path.join(".") || "body";
    res.status(400).json({ error: `Invalid request (${where}): ${issue?.message ?? "unreadable body"}` });
    return;
  }

  try {
    const draft = await draftReviewNote(parsed.data);
    res.json(DraftReviewNoteResponse.parse(draft));
  } catch (err) {
    req.log.error({ err, lineId: parsed.data.line.line_id, ruleId: parsed.data.ruleId }, "Review note draft failed");
    const message =
      err instanceof DraftError
        ? err.message
        : "The AI service could not be reached. Please try again.";
    res.status(502).json({ error: message });
  }
});

export default router;
