import { Router, type IRouter } from "express";
import { DraftTreasuryBriefBody, DraftTreasuryBriefResponse } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

/**
 * AI ROUTE — POST /api/treasury-brief
 * Drafts an editable treasury brief for CFO approval with Replit AI Integrations (OpenAI, fast model).
 * All figures come from the client's calculation engine; the model only words them.
 * On any model failure the route returns 502 with the error; it never returns canned text.
 */
const MODEL = "gpt-5.4-mini";
const TIMEOUT_MS = 45_000;

const router: IRouter = Router();

const LANGUAGE_RULES = {
  en: "Write the whole brief in English (British spelling). Format money like EUR 1.86M or EUR 160k, interest like EUR 369.23.",
  fr: "Rédige l'intégralité de la note en français professionnel. Format des montants : 1,86 M€, 160 k€, 369,23 €. Écris « semaine 7 », jamais « week 7 ». Garde les noms propres (personnes, clients, scénarios) tels quels.",
} as const;

const HEADINGS = {
  en: ["Situation", "Cause and evidence", "Options", "Recommendation and decision needed"],
  fr: ["Situation", "Cause et justificatifs", "Options", "Recommandation et décision attendue"],
} as const;

function buildPrompt(input: ReturnType<typeof DraftTreasuryBriefBody.parse>): { system: string; user: string } {
  const lang = input.language;
  const h = HEADINGS[lang];
  const system = [
    `You are the treasury analyst at ${input.companyName} preparing a short brief for the CFO to approve or reject a treasury action plan.`,
    LANGUAGE_RULES[lang],
    "Use ONLY the figures and facts provided. Never invent numbers, names, dates or commitments. Amounts in the data are EUR thousands unless the field says EUR.",
    "Be precise and calm. 180 to 260 words. Plain text only: no Markdown symbols such as #, * or **.",
    `Use exactly these four section headings, each on its own line followed by a colon: ${h.join(" / ")}.`,
    "Under Options, list each mitigation on its own line starting with '- ', with cost and condition.",
    "State clearly that approval records the decision only and does not itself draw funds or move any payment.",
  ].join("\n");

  const weeks = input.weeks
    .map((w) => `W${w.week}: open ${w.openingCash}, in ${w.receipts}, out ${w.payments}, close ${w.closingCash}, headroom ${w.headroom}`)
    .join("\n");
  const user = [
    `Scenario: ${input.scenarioName}${input.scenarioDescription ? ` — ${input.scenarioDescription}` : ""}`,
    input.author ? `Plan author: ${input.author}` : "",
    input.planStatus ? `Current plan status: ${input.planStatus}` : "",
    `Cash floor: EUR ${input.floorEurK}k. CFO decision due by week ${input.decisionDueWeek}.`,
    "13-week cash (EUR k) for this scenario:",
    weeks,
    "Evidence:",
    ...input.evidence.map((e) => `- ${e}`),
    "Mitigation options:",
    ...input.mitigations.map((m) => `- ${m.option}: ${m.description} Cost EUR ${m.costEur}. Condition: ${m.condition}`),
    "Actions already in this plan:",
    ...(input.plannedActions.length ? input.plannedActions.map((a) => `- ${a}`) : ["- none"]),
  ]
    .filter(Boolean)
    .join("\n");
  return { system, user };
}

router.post("/treasury-brief", async (req, res) => {
  const parsed = DraftTreasuryBriefBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: `Invalid request: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}` });
    return;
  }
  const { system, user } = buildPrompt(parsed.data);
  const started = Date.now();
  try {
    const completion = await openai.chat.completions.create(
      {
        model: MODEL,
        max_completion_tokens: 8192,
        reasoning_effort: "low",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      },
      { timeout: TIMEOUT_MS, maxRetries: 1 },
    );
    const text = completion.choices[0]?.message?.content?.trim();
    if (!text) {
      req.log.error({ finish: completion.choices[0]?.finish_reason }, "treasury brief: empty model response");
      res.status(502).json({ error: "The AI service returned an empty response." });
      return;
    }
    req.log.info({ ms: Date.now() - started, model: completion.model }, "treasury brief drafted");
    const body = DraftTreasuryBriefResponse.parse({
      brief: text,
      model: completion.model || MODEL,
      generatedAt: new Date().toISOString(),
    });
    res.json(body);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    req.log.error({ err, ms: Date.now() - started }, "treasury brief: model call failed");
    res.status(502).json({ error: `The AI service could not draft the brief: ${message}` });
  }
});

export default router;
