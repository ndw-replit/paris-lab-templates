import { Router, type IRouter } from "express";
import { z } from "zod/v4";
import { openai } from "@workspace/integrations-openai-ai-server";
import { DraftNextStepBody } from "@workspace/api-zod";

const router: IRouter = Router();

// Fast model for an interactive, button-triggered draft.
const DRAFT_MODEL = "gpt-5-mini";

const DraftOutput = z.object({
  proposedAction: z.string().min(1),
  ownerNote: z.string().min(1),
});

const LANGUAGE_NAMES: Record<"en" | "fr", string> = {
  en: "English",
  fr: "French",
};

router.post("/ai/draft-next-step", async (req, res) => {
  const parsed = DraftNextStepBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { language, companyName, asOfDate, deal, activities } = parsed.data;
  const languageName = LANGUAGE_NAMES[language];
  const company = companyName ?? "the company";

  const history =
    activities.length === 0
      ? "(no recorded activity)"
      : activities
          .slice()
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((a) => `- ${a.date} | ${a.type} | ${a.note}`)
          .join("\n");

  const system = [
    `You are a senior sales operations advisor at ${company}, a facilities and field-services company.`,
    "You help deal owners recover stale B2B deals with one concrete, realistic next step.",
    `Write ONLY in ${languageName}. Keep company, account, deal and people names exactly as given.`,
    "Return a JSON object with exactly two string fields:",
    '- "proposedAction": one short recovery action (max 30 words), imperative, specific to the deal and its history, with a concrete customer touchpoint.',
    '- "ownerNote": an internal note to the deal owner (2 to 3 sentences, max 70 words) explaining why the deal is at risk, citing the inactivity and the last activity, and what success looks like before the due date.',
    "Do not invent facts that are not in the input (no prices, no names of customer contacts). Do not use markdown.",
    language === "fr"
      ? 'Use a professional register with the formal imperative ("vous" form, e.g. "Appelez", "Proposez"). Write dates like "27 nov. 2026".'
      : 'Use a professional register. Write dates like "27 Nov 2026".',
  ].join("\n");

  const user = [
    `As-of date: ${asOfDate}`,
    `Deal: ${deal.name}`,
    `Account: ${deal.account}`,
    `Amount: EUR ${deal.amountEur}`,
    `Stage: ${deal.stage}`,
    `Expected close date: ${deal.closeDate}`,
    `Deal owner: ${deal.owner}`,
    `Last customer activity: ${deal.lastActivity} (${deal.daysInactive} days without activity)`,
    `Current next step: ${deal.currentNextStep ? deal.currentNextStep : "none"}`,
    "Activity history:",
    history,
  ].join("\n");

  try {
    const completion = await openai.chat.completions.create({
      model: DRAFT_MODEL,
      reasoning_effort: "minimal",
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      req.log.error("AI draft returned empty content");
      res.status(502).json({ error: "The AI service returned an empty response." });
      return;
    }

    let json: unknown;
    try {
      json = JSON.parse(content);
    } catch {
      req.log.error("AI draft returned non-JSON content");
      res.status(502).json({ error: "The AI service returned an unreadable response." });
      return;
    }

    const output = DraftOutput.safeParse(json);
    if (!output.success) {
      req.log.error("AI draft returned unexpected shape");
      res.status(502).json({ error: "The AI service returned an incomplete draft." });
      return;
    }

    res.json({
      proposedAction: output.data.proposedAction.trim(),
      ownerNote: output.data.ownerNote.trim(),
      model: DRAFT_MODEL,
    });
  } catch (err) {
    req.log.error({ err }, "AI draft request failed");
    const message =
      err instanceof Error ? err.message : "Unknown error from the AI service.";
    res.status(502).json({ error: `The AI service could not be reached: ${message}` });
  }
});

export default router;
