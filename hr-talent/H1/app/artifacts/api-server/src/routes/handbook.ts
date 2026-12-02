import { Router, type IRouter } from "express";
import { AskHandbookBody, AskHandbookResponse } from "@workspace/api-zod";
import { draftHandbookAnswer, HandbookAiError } from "../lib/handbook-ai";

const router: IRouter = Router();

router.post("/handbook/ask", async (req, res): Promise<void> => {
  const parsed = AskHandbookBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid handbook question");
    res.status(400).json({ error: "Invalid question or handbook extract." });
    return;
  }

  const started = Date.now();
  try {
    const draft = await draftHandbookAnswer(parsed.data);
    req.log.info(
      { ms: Date.now() - started, covered: draft.covered, citations: draft.citations },
      "Handbook answer drafted",
    );
    res.json(AskHandbookResponse.parse(draft));
  } catch (err) {
    const message =
      err instanceof HandbookAiError
        ? err.message
        : "The AI service could not be reached. Please try again.";
    req.log.error({ err, ms: Date.now() - started }, "Handbook answer failed");
    res.status(502).json({ error: message });
  }
});

export default router;
