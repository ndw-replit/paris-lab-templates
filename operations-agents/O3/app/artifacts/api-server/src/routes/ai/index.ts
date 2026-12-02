import { Router, type IRouter } from "express";
import {
  ExtractObligationsBody,
  ExtractObligationsResponse,
} from "@workspace/api-zod";
import {
  ExtractionError,
  extractObligations,
} from "../../lib/obligation-extraction";

const router: IRouter = Router();

router.post("/ai/extract-obligations", async (req, res): Promise<void> => {
  const parsed = ExtractObligationsBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid extraction request");
    res.status(400).json({ error: "The extraction request is incomplete." });
    return;
  }

  const started = Date.now();
  try {
    const result = await extractObligations(parsed.data);
    req.log.info(
      {
        clauses: parsed.data.clauses.length,
        obligations: result.obligations.length,
        language: parsed.data.language,
        ms: Date.now() - started,
      },
      "Obligation extraction completed",
    );
    res.json(ExtractObligationsResponse.parse(result));
  } catch (err) {
    req.log.error({ err, ms: Date.now() - started }, "Obligation extraction failed");
    const message =
      err instanceof ExtractionError
        ? err.message
        : "The AI service failed to process this document.";
    res.status(502).json({ error: message });
  }
});

export default router;
