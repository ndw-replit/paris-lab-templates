import { Router, type IRouter } from "express";
import {
  ScoreAndDraftCoachingBody,
  ScoreAndDraftCoachingResponse,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

// Fast model for interactive scoring; the user waits on the button click.
const MODEL = "gpt-5.4-mini";

const CRITERIA = [
  {
    key: "greeting_empathy",
    label: "Greeting and empathy",
    guide:
      "The agent greets the customer and/or acknowledges their situation with empathy. Only credit what is written; do not infer a greeting that is not recorded. An apology or empathy statement without a recorded greeting is partial credit.",
  },
  {
    key: "correct_diagnosis",
    label: "Correct diagnosis",
    guide:
      "The agent understands and addresses the actual customer problem, investigating where needed.",
  },
  {
    key: "timed_next_step",
    label: "Clear next step with a time",
    guide:
      "The agent commits to a concrete next step with a specific time or time window. Vague timing such as 'soon' or 'later' is not a timed next step.",
  },
  {
    key: "accurate_information",
    label: "Accurate information",
    guide:
      "The information given is specific, consistent and not misleading. The transcript alone cannot verify external facts (bookings, invoices, technician schedules); say so in the rationale and score on what the transcript shows, never award an automatic 5.",
  },
  {
    key: "closing_reference",
    label: "Closing with a reference number",
    guide:
      "The agent closes the conversation and gives the customer a reference number they can quote later.",
  },
] as const;

type CriterionKey = (typeof CRITERIA)[number]["key"];

const RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    scores: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          criterion: { type: "string", enum: CRITERIA.map((c) => c.key) },
          score: { type: "integer", minimum: 1, maximum: 5 },
          evidenceQuote: { type: ["string", "null"] },
          evidenceMissing: { type: "boolean" },
          rationale: { type: "string" },
        },
        required: [
          "criterion",
          "score",
          "evidenceQuote",
          "evidenceMissing",
          "rationale",
        ],
      },
    },
    coachingNote: { type: "string" },
  },
  required: ["scores", "coachingNote"],
} as const;

const normaliseChar = (ch: string) =>
  ch
    .toLowerCase()
    .replace(/[\u2018\u2019]/, "'")
    .replace(/[\u201c\u201d]/, '"')
    .replace(/[\u2013\u2014]/, "-")
    .replace(/\s/, " ");

/** Normalised text plus a map from each normalised character back to its index in the original. */
const normaliseWithMap = (s: string) => {
  let out = "";
  const map: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = normaliseChar(s[i]!);
    if (ch === " " && (out.length === 0 || out.endsWith(" "))) continue;
    out += ch;
    map.push(i);
  }
  return { text: out, map };
};

/**
 * Find a model-proposed quote in the transcript and return the transcript's exact wording.
 * Tolerates speaker labels ("Agent:"), wrapping quote marks, case, typographic dashes/quotes
 * and whitespace. Returns null when the words are not in a single transcript turn.
 */
const findVerbatim = (quote: string, turns: { text: string }[]): string | null => {
  const cleaned = quote
    .trim()
    .replace(/^(agent|customer|client)\s*:\s*/i, "")
    .replace(/^["'\u201c\u2018]+|["'\u201d\u2019]+$/g, "")
    .trim();
  const needle = normaliseWithMap(cleaned).text.trim();
  if (needle.length < 3) return null;
  for (const turn of turns) {
    const hay = normaliseWithMap(turn.text);
    const at = hay.text.indexOf(needle);
    if (at >= 0) return turn.text.slice(hay.map[at]!, hay.map[at + needle.length - 1]! + 1);
  }
  return null;
};

router.post("/ai/score-draft", async (req, res) => {
  const parsed = ScoreAndDraftCoachingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request: " + parsed.error.message });
    return;
  }
  const input = parsed.data;
  const languageName = input.language === "fr" ? "French" : "English";

  const transcriptText = input.transcript
    .map((t) => `${t.speaker === "agent" ? "Agent" : "Customer"}: ${t.text}`)
    .join("\n");

  const system = [
    "You are a senior customer-service quality reviewer at a facilities and field-services company.",
    "Score one support conversation 1-5 on each of exactly five rubric criteria:",
    ...CRITERIA.map((c) => `- ${c.key} (${c.label}): ${c.guide}`),
    "",
    "Scale: 1 = absent or harmful, 2 = weak, 3 = partly met, 4 = met with minor gaps, 5 = fully met with explicit evidence.",
    "Rules:",
    "- Judge only what is written in the transcript. Never invent or assume behaviour that is not recorded.",
    "- evidenceQuote must be copied verbatim from a single transcript turn (exact characters, without the 'Agent:' or 'Customer:' label). If the transcript contains no supporting evidence for a criterion, set evidenceQuote to null, evidenceMissing to true, and state plainly in the rationale that the evidence is missing.",
    "- Useful behaviours do not mean automatic perfect scores on every criterion.",
    "- rationale: one or two short sentences.",
    "- coachingNote: 2-4 sentences addressed to the team coach about the agent. Name one strength if present and the single most important improvement with a concrete phrase the agent could use next time. Coaching supports development, not pay or discipline.",
    `- Write every rationale and the coachingNote in ${languageName}. Keep evidenceQuote in the transcript's original wording.`,
    "- Return exactly one entry per criterion, in the order listed.",
  ].join("\n");

  const user = `Conversation ${input.conversationId}${
    input.agentName ? ` (agent: ${input.agentName})` : ""
  }\nTranscript:\n${transcriptText}`;

  let content: string | null | undefined;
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
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "review_draft",
            strict: true,
            schema: RESPONSE_SCHEMA as unknown as Record<string, unknown>,
          },
        },
      },
      { timeout: 45_000 },
    );
    content = completion.choices[0]?.message?.content;
  } catch (err) {
    req.log.error({ err }, "AI scoring call failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `The AI service did not respond: ${message}` });
    return;
  }

  if (!content) {
    res.status(502).json({ error: "The AI service returned an empty answer." });
    return;
  }

  let raw: {
    scores: Array<{
      criterion: CriterionKey;
      score: number;
      evidenceQuote: string | null;
      evidenceMissing: boolean;
      rationale: string;
    }>;
    coachingNote: string;
  };
  try {
    raw = JSON.parse(content);
  } catch (err) {
    req.log.error({ err, content }, "AI scoring returned invalid JSON");
    res.status(502).json({ error: "The AI service returned an unreadable answer." });
    return;
  }

  const scores = [];
  for (const c of CRITERIA) {
    const item = raw.scores.find((s) => s.criterion === c.key);
    if (!item) {
      res.status(502).json({ error: `The AI answer was missing the "${c.label}" criterion.` });
      return;
    }
    const score = Math.min(5, Math.max(1, Math.round(item.score)));
    const proposed = item.evidenceQuote?.trim() || null;
    let missing = item.evidenceMissing;
    // Guard against invented evidence: a quote must exist in the transcript, and we
    // always return the transcript's own wording rather than the model's copy.
    const quote = proposed ? findVerbatim(proposed, input.transcript) : null;
    if (proposed && !quote) {
      req.log.warn({ criterion: c.key, quote: proposed }, "Dropped AI quote not found in transcript");
    }
    if (!quote) missing = true;
    scores.push({
      criterion: c.key,
      score,
      evidenceQuote: quote,
      evidenceMissing: missing,
      rationale: item.rationale.trim(),
    });
  }

  const total = scores.reduce((sum, s) => sum + s.score, 0);
  const focus = scores.reduce((lowest, s) => (s.score < lowest.score ? s : lowest), scores[0]!);

  const result = ScoreAndDraftCoachingResponse.parse({
    conversationId: input.conversationId,
    language: input.language,
    scores,
    total,
    focusCriterion: focus.criterion,
    coachingNote: raw.coachingNote.trim(),
    model: MODEL,
    generatedAt: new Date().toISOString(),
  });

  res.json(result);
});

export default router;
