import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { DraftRefreshBody, DraftRefreshResponse } from "@workspace/api-zod";

const router: IRouter = Router();

// Fast, cost-effective model for interactive drafting during live sessions.
const DRAFT_MODEL = "gpt-5.4-mini";

const CRITERIA = {
  title: "keyword in title",
  description: "useful meta description",
  headings: "structured headings",
  faq: "FAQ",
  links: "internal links",
} as const;

const draftSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    headings: { type: "array", items: { type: "string" } },
    body: { type: "string" },
    faq: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          question: { type: "string" },
          answer: { type: "string" },
        },
        required: ["question", "answer"],
      },
    },
  },
  required: ["title", "description", "headings", "body", "faq"],
} as const;

router.post("/ai/draft-refresh", async (req, res) => {
  const parsed = DraftRefreshBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid draft request" });
    return;
  }
  const input = parsed.data;
  const lang = input.language === "fr" ? "French" : "English";
  const met = Object.entries(CRITERIA)
    .filter(([k]) => input.checklist[k as keyof typeof CRITERIA])
    .map(([, v]) => v);
  const missing = Object.entries(CRITERIA)
    .filter(([k]) => !input.checklist[k as keyof typeof CRITERIA])
    .map(([, v]) => v);
  const { visitsSep, visitsOct, currentRank } = input.traffic;
  const delta = visitsOct - visitsSep;
  const deltaPct = visitsSep > 0 ? ((delta / visitsSep) * 100).toFixed(1) : "0";

  const system = [
    `You are a senior SEO content editor at ${input.companyName}, a facilities and field-services company headquartered in Lyon, France, with sites in Lyon, Grenoble, Annecy and Saint-Etienne.`,
    `Write ALL output text in ${lang}. Keep the target keyword exactly as given, even if it is in another language.`,
    "Safety rule: never include step-by-step electrical or boiler repair instructions, never tell readers to open, dismantle, reset internal components of, or bypass safety devices on boilers or electrical installations. Limit troubleshooting to safe checks a non-specialist can do (e.g. reading the displayed code, checking the thermostat setting or that the appliance has power, checking the pressure gauge reading) and direct readers to a qualified, certified engineer for anything else.",
    "Do not invent statistics, prices, certifications, guarantees or response times. Where a specific figure would normally appear, write a bracketed note for the editor, e.g. [confirm current price range].",
    "Return JSON only, matching the schema.",
  ].join("\n");

  const user = [
    `Draft a refreshed ${input.format === "article" ? "blog article" : "service landing page"} for ${input.pageUrl}.`,
    `Target keyword: "${input.keyword}".`,
    input.currentTitle ? `Current live title: "${input.currentTitle}".` : "",
    `Measured traffic: ${visitsSep} visits in September 2026, ${visitsOct} in October 2026 (${delta >= 0 ? "+" : ""}${delta}, ${deltaPct}%). Current search rank: ${currentRank}.`,
    `Editorial checklist already met: ${met.length ? met.join(", ") : "none"}. Missing: ${missing.length ? missing.join(", ") : "none"}. Fix every missing item.`,
    input.hypothesis ? `Editorial hypothesis (unverified, not a measured cause): ${input.hypothesis}.` : "",
    input.proposedFix ? `Proposed fix: ${input.proposedFix}.` : "",
    "Requirements:",
    "- title: under 65 characters, contains the keyword.",
    "- description: meta description of 140-160 characters, useful and specific.",
    "- headings: 4-6 H2 headings, in the same order they appear in the body.",
    "- body: markdown, 300-450 words, using '## ' for each H2 from headings and optional '### ' subheadings; include 2-3 internal links in markdown form pointing to relevant paths on the same site (e.g. /services/hvac-maintenance, /services/energy-audit, /services/emergency, /contact).",
    "- faq: exactly 3 short question/answer pairs.",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const completion = await openai.chat.completions.create({
      model: DRAFT_MODEL,
      max_completion_tokens: 8192,
      reasoning_effort: "low",
      response_format: {
        type: "json_schema",
        json_schema: { name: "refresh_draft", strict: true, schema: draftSchema },
      },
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
    const draft = DraftRefreshResponse.parse({
      ...JSON.parse(content),
      model: completion.model ?? DRAFT_MODEL,
    });
    res.json(draft);
  } catch (err) {
    req.log.error({ err }, "AI draft failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `The AI service could not complete the draft: ${message}` });
  }
});

export default router;
