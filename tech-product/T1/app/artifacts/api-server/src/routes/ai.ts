import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  DraftProductBriefBody,
  DraftProductBriefResponse,
} from "@workspace/api-zod";

/**
 * The only application route: AI drafting of the pilot product brief.
 * Uses Replit AI Integrations (OpenAI-compatible, no API key needed).
 */
const router: IRouter = Router();

/** Fast model for interactive drafting during live workshops. */
const MODEL = "gpt-5.4-mini";

const LANGUAGE_NAMES = { en: "English", fr: "French" } as const;

router.post("/ai/draft-brief", async (req, res): Promise<void> => {
  const parsed = DraftProductBriefBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const input = parsed.data;
  const language = LANGUAGE_NAMES[input.language];
  const storyCount = input.stories.length > 0 ? Math.min(input.stories.length, 3) : 3;

  const system = [
    `You are a senior product manager at ${input.companyName}, a facilities and field-services company.`,
    `Write a concise one-page pilot product brief for "${input.productName}".`,
    `Write every text value in ${language}. Do not mix languages.`,
    "Ground every statement in the feedback provided and mention comment counts per theme where useful.",
    "Do not invent new numbers. Keep every number in the success measure exactly as given (you may translate and tighten the wording).",
    "Return only a JSON object with these keys:",
    '- "goal": one or two sentences.',
    '- "problem": two or three sentences summarising the evidence.',
    '- "scope": what the pilot includes, one short paragraph.',
    '- "outOfScope": what the pilot excludes, one sentence.',
    `- "stories": exactly ${storyCount} objects {"title", "story", "acceptanceCriteria"}; "story" uses the form "As a building manager, I want ... so that ..." (in ${language}); "acceptanceCriteria" is 3 short, testable criteria.${
      input.stories.length > 0
        ? " Keep the same order as the provided stories and improve them rather than replacing them."
        : " Derive them from the highest-volume themes."
    }`,
    '- "successMeasure": one sentence.',
    '- "risks": 2 or 3 short strings.',
  ].join("\n");

  const user = JSON.stringify(
    {
      productIdea: input.productIdea ?? null,
      feedbackThemes: input.themes,
      linkedStories: input.stories.slice(0, 3),
      pilotSites: input.pilotSites,
      durationWeeks: input.durationWeeks,
      successMeasure: input.successMeasure,
    },
    null,
    2,
  );

  try {
    const completion = await openai.chat.completions.create(
      {
        model: MODEL,
        max_completion_tokens: 8192,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      },
      { timeout: 60_000 },
    );

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      req.log.error({ finish: completion.choices[0]?.finish_reason }, "AI returned no content");
      res.status(502).json({ error: "The AI service returned an empty response." });
      return;
    }

    let raw: Record<string, unknown>;
    try {
      raw = JSON.parse(content) as Record<string, unknown>;
    } catch {
      req.log.error("AI returned invalid JSON");
      res.status(502).json({ error: "The AI service returned an unreadable response." });
      return;
    }

    const result = DraftProductBriefResponse.safeParse({
      ...raw,
      // Pilot sites and duration are decided by the maker; the draft keeps them.
      pilotSites: input.pilotSites,
      durationWeeks: input.durationWeeks,
      model: MODEL,
    });
    if (!result.success) {
      req.log.error({ issues: result.error.message }, "AI response did not match the brief format");
      res.status(502).json({ error: "The AI service returned an incomplete brief." });
      return;
    }

    res.json(result.data);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    req.log.error({ err: message }, "AI brief drafting failed");
    res.status(502).json({ error: `The AI service could not draft the brief: ${message}` });
  }
});

export default router;
