import { Router, type IRouter } from "express";
import { DraftProposalBody, DraftProposalResponse } from "@workspace/api-zod";
import { generateProposalDraft, PROPOSAL_MODEL } from "../lib/proposal-draft";

const router: IRouter = Router();

router.post("/proposals/draft", async (req, res): Promise<void> => {
  const parsed = DraftProposalBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid proposal draft input");
    const fields = [...new Set(parsed.error.issues.map((i) => i.path.join(".") || "body"))];
    res.status(400).json({ error: `Invalid proposal input: ${fields.join(", ")}` });
    return;
  }

  try {
    const draft = await generateProposalDraft(parsed.data);
    res.json(
      DraftProposalResponse.parse({
        ...draft,
        model: PROPOSAL_MODEL,
        generatedAt: new Date().toISOString(),
      }),
    );
  } catch (err) {
    req.log.error({ err }, "Proposal draft generation failed");
    const message = err instanceof Error ? err.message : "Unknown AI error";
    res.status(502).json({ error: message });
  }
});

export default router;
