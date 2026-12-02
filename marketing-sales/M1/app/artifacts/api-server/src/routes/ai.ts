import { Router, type IRouter } from "express";
import {
  DraftCallOpenersBody,
  DraftCallOpenersResponse,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

/**
 * The app's only server route: "Draft call openers".
 * Uses Replit AI Integrations (Replit-managed OpenAI access, no API key).
 * Returns one short opener per ranked lead, written in the UI language.
 */
const router: IRouter = Router();

// Fast model: answers in about 3 seconds for five openers.
const MODEL = "gpt-5.4-mini";

const INTENT_LABELS: Record<string, { en: string; fr: string }> = {
  requested_call: { en: "requested a call", fr: "a demandé à être rappelé" },
  visited_pricing: {
    en: "visited the pricing page",
    fr: "a consulté la page tarifs",
  },
  webinar: { en: "attended the webinar", fr: "a assisté au webinaire" },
  downloaded_audit_guide: {
    en: "downloaded the energy audit guide",
    fr: "a téléchargé le guide de l'audit énergétique",
  },
};

router.post("/ai/call-openers", async (req, res) => {
  const parsed = DraftCallOpenersBody.safeParse(req.body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    res.status(400).json({
      error: `Invalid request: ${first ? `${first.path.join(".")} ${first.message}` : "unknown"}`,
    });
    return;
  }
  const { language, campaign, leads } = parsed.data;
  const languageName = language === "fr" ? "French" : "English";

  const leadLines = leads
    .map((lead) => {
      const intent = INTENT_LABELS[lead.intent]?.[language] ?? lead.intent;
      return `- leadId: ${lead.leadId}; organisation: ${lead.organisation}; pupils: ${lead.pupils}; region: ${lead.region}; latest intent: ${intent}; score: ${lead.score}`;
    })
    .join("\n");

  const system = [
    `You write phone-call openers for ${campaign.companyName}, a facilities and field-services company in Auvergne-Rhone-Alpes, France.`,
    "A sales executive reads the opener aloud in the first 15 seconds of a call to a school's facility manager.",
    `Write every opener in ${languageName}.`,
    "Each opener: 2 sentences, at most 40 words, warm and specific. Never use bracketed fill-ins such as [Name] or [Your Company]; the caller introduces themselves separately. No emojis.",
    "Tie each opener to the school's pupil count and its latest intent, and mention the campaign offer.",
    "Do not promise free improvements: only the energy audit is free.",
    'Return JSON only: {"openers":[{"leadId":"...","opener":"..."}]} with exactly one entry per lead, in the same order.',
  ].join(" ");

  const user = [
    `Campaign headline: ${campaign.headline}`,
    `Offer: ${campaign.offer}`,
    `Audience: ${campaign.audience}`,
    `Call to action: ${campaign.callToAction}`,
    "Leads:",
    leadLines,
  ].join("\n");

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      reasoning_effort: "none",
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });

    const content = completion.choices[0]?.message?.content ?? "";
    let raw: unknown;
    try {
      raw = JSON.parse(content);
    } catch {
      req.log.error({ content }, "AI returned non-JSON content");
      res
        .status(502)
        .json({ error: "The AI service returned an unreadable response." });
      return;
    }

    const items = (raw as { openers?: unknown }).openers;
    if (!Array.isArray(items)) {
      res
        .status(502)
        .json({ error: "The AI service returned no openers." });
      return;
    }

    const byId = new Map<string, string>();
    for (const item of items) {
      if (
        item &&
        typeof item === "object" &&
        typeof (item as { leadId?: unknown }).leadId === "string" &&
        typeof (item as { opener?: unknown }).opener === "string"
      ) {
        const { leadId, opener } = item as { leadId: string; opener: string };
        if (opener.trim()) byId.set(leadId, opener.trim());
      }
    }

    const missing = leads.filter((lead) => !byId.has(lead.leadId));
    if (missing.length > 0) {
      res.status(502).json({
        error: `The AI service did not return an opener for ${missing
          .map((m) => m.leadId)
          .join(", ")}.`,
      });
      return;
    }

    const response = DraftCallOpenersResponse.parse({
      model: MODEL,
      openers: leads.map((lead) => ({
        leadId: lead.leadId,
        opener: byId.get(lead.leadId) as string,
      })),
    });
    res.json(response);
  } catch (err) {
    req.log.error({ err }, "AI call-opener drafting failed");
    const message =
      err instanceof Error ? err.message : "Unknown error from the AI service";
    res
      .status(502)
      .json({ error: `The AI service could not draft openers: ${message}` });
  }
});

export default router;
