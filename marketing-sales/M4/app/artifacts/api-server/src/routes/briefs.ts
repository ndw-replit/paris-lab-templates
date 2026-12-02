import { Router, type IRouter } from "express";
import {
  DraftAccountBriefBody,
  DraftAccountBriefResponse,
} from "@workspace/api-zod";
import { BriefDraftError, draftBrief } from "../lib/brief-drafter";

const router: IRouter = Router();

router.post("/briefs/draft", async (req, res): Promise<void> => {
  const parsed = DraftAccountBriefBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid brief draft request");
    res.status(400).json({ error: "The draft request was incomplete. Reload the page and try again." });
    return;
  }

  const input = parsed.data;
  const started = Date.now();

  try {
    const { brief, model } = await draftBrief(input);
    req.log.info(
      {
        account: input.account.name,
        language: input.language,
        evidenceCount: input.evidence.length,
        durationMs: Date.now() - started,
      },
      "Account brief drafted",
    );
    res.json(
      DraftAccountBriefResponse.parse({
        language: input.language,
        ...brief,
        model,
        generatedAt: new Date().toISOString(),
      }),
    );
  } catch (err) {
    req.log.error({ err, durationMs: Date.now() - started }, "Account brief draft failed");
    const message =
      err instanceof BriefDraftError
        ? err.message
        : "The AI drafting service did not respond. Please try again.";
    res.status(502).json({ error: message });
  }
});

export default router;
