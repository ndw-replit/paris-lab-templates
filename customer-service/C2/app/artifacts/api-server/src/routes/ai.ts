import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  DraftHelpArticleBody,
  DraftHelpArticleResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// Fast model so a draft returns within a few seconds in live workshops.
const DRAFT_MODEL = "gpt-5.4-mini";

const LANGUAGE_NAMES: Record<"en" | "fr", string> = {
  en: "English",
  fr: "French",
};

router.post("/ai/draft-help-article", async (req, res) => {
  const parsed = DraftHelpArticleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request: question, topic, facts and language are required." });
    return;
  }

  const { question, topic, facts, language, companyName } = parsed.data;
  const languageName = LANGUAGE_NAMES[language];
  const company = companyName?.trim() || "the company";

  const system = [
    `You write short customer-facing help articles for ${company}'s customer self-service portal.`,
    `Write ONLY in ${languageName}.`,
    "Use only the approved scope facts provided. Do not invent times, prices, phone numbers, links, amounts, deadlines or features that the facts do not state, and never promise more than the facts allow (for example, a requested window is not a confirmed booking).",
    "Write for customers: do not mention internal project terms such as 'phase 1', 'scope' or 'approved facts'.",
    "Answer the customer question directly in 80 to 140 words: one short opening sentence, then up to four short numbered steps or short paragraphs, then one sentence on when to contact an agent if the facts mention it.",
    "Plain text only: no headings, no markdown symbols such as # or **, no emojis.",
  ].join(" ");

  const user = [
    `Portal topic: ${topic}`,
    `Customer question: ${question}`,
    "Approved scope facts:",
    ...facts.map((f) => `- ${f}`),
  ].join("\n");

  try {
    const completion = await openai.chat.completions.create({
      model: DRAFT_MODEL,
      max_completion_tokens: 8192,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });

    const body = completion.choices[0]?.message?.content?.trim();
    if (!body) {
      req.log.warn({ model: DRAFT_MODEL }, "AI draft returned empty content");
      res.status(502).json({ error: "The AI service returned an empty draft. Please retry." });
      return;
    }

    const data = DraftHelpArticleResponse.parse({
      body,
      model: completion.model || DRAFT_MODEL,
      generatedAt: new Date().toISOString(),
    });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "AI draft failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `The AI service could not draft this article: ${message}` });
  }
});

export default router;
