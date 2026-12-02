import { Router, type IRouter } from "express";
import { ClassifyRequestBody, ClassifyRequestResponse } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

/**
 * AI ROUTE — "Classify request".
 * The only server route used by the Request Router web app. Sends the selected
 * request to a fast model via Replit AI Integrations (no API key needed) and
 * returns a proposed type, amount, safety flag and routing explanation written
 * in the caller's UI language. Nothing is stored server-side.
 */
const router: IRouter = Router();

const MODEL = "gpt-5-mini";
const APPROVAL_THRESHOLD_EUR = 5000;

const REQUEST_TYPES = [
  "Parts order",
  "Subcontractor booking",
  "Access request",
  "Tool purchase",
  "Overtime request",
  "Site visit",
] as const;

function expectedRule(amountEur: number, safetyRelated: boolean): "safety" | "value" | "standard" {
  if (safetyRelated) return "safety";
  if (amountEur > APPROVAL_THRESHOLD_EUR) return "value";
  return "standard";
}

function systemPrompt(language: "en" | "fr"): string {
  const lang = language === "fr" ? "French" : "English";
  return [
    "You classify incoming operations requests for a facilities and field-services company.",
    `Allowed request types (use exactly one of these English values): ${REQUEST_TYPES.join(", ")}.`,
    "Routing rules (from 'Operations request approval rules'):",
    `- A site manager must approve any request over EUR ${APPROVAL_THRESHOLD_EUR.toLocaleString("en-US")}.`,
    "- A site manager must approve any safety-related request (risk to people: falls, confined spaces, escape routes, emergency lighting, damaged guarding, hazardous access, etc.).",
    "- Everything else follows the standard flow: the operations coordinator books it within one working day.",
    "Read the email and propose: type, amountEur (the total cost in EUR stated in the email; if none is stated, keep the current amount), safetyRelated (true/false), and routingExplanation.",
    "The current values are the coordinator's reviewed classification. Change a field only when the email explicitly contradicts it (for example a different amount is stated, or a hazard to people is described that the current flag misses). Otherwise return the current value unchanged.",
    "safetyRelated policy: true only when the email reports an existing, present hazard to people or a safety-critical condition (damaged guarding or guardrails, failed emergency lighting or escape-route equipment, confined space entry, gas, live electrical danger). Surveys, inspections, assessments and planned specialist work (including rope access, drones or work at height by a qualified contractor) are NOT safety-related by themselves, even when they investigate a defect such as cracking. If in doubt, keep the current safety flag.",
    "appliedRule: 'safety' if safetyRelated is true; otherwise 'value' if amountEur is over the threshold; otherwise 'standard'. Safety takes precedence when both apply.",
    `routingExplanation: 1-3 short sentences in ${lang}. Start with the outcome that matches appliedRule (site manager approval for 'safety' or 'value', standard flow for 'standard'), then give the reason, citing the amount and any safety evidence from the email. Never contradict appliedRule.`,
    language === "fr"
      ? "In French, call the approver 'responsable de site' and the standard flow 'circuit standard'."
      : "",
    'Respond with JSON only, keys in this order: {"type": string, "amountEur": number, "safetyRelated": boolean, "appliedRule": "safety" | "value" | "standard", "routingExplanation": string}.',
  ].join("\n");
}

router.post("/classify-request", async (req, res) => {
  const parsed = ClassifyRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request: " + parsed.error.issues.map((i) => i.message).join("; ") });
    return;
  }
  const input = parsed.data;

  const userContent = [
    `Request ID: ${input.requestId}`,
    `Site: ${input.site}`,
    input.requester ? `Requester: ${input.requester}` : null,
    `Current type: ${input.currentType}`,
    `Current amount (EUR): ${input.currentAmountEur}`,
    `Current safety flag: ${input.currentSafetyRelated ? "yes" : "no"}`,
    `Email subject: ${input.subject}`,
    "Email body:",
    input.body,
  ]
    .filter(Boolean)
    .join("\n");

  type Proposal = ReturnType<typeof ClassifyRequestResponse.parse>;
  type Attempt = { ok: true; data: Proposal } | { ok: false; error: string };
  const messages: Parameters<typeof openai.chat.completions.create>[0]["messages"] = [
    { role: "system", content: systemPrompt(input.language) },
    { role: "user", content: userContent },
  ];

  const attempt = async (): Promise<Attempt> => {
    const completion = await openai.chat.completions.create(
      {
        model: MODEL,
        reasoning_effort: "minimal",
        max_completion_tokens: 8192,
        response_format: { type: "json_object" },
        messages,
      },
      { timeout: 30_000, maxRetries: 1 },
    );
    const raw = completion.choices[0]?.message?.content ?? "";
    let json: Record<string, unknown>;
    try {
      json = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      req.log.warn({ raw }, "AI returned non-JSON content");
      return { ok: false, error: "The AI service returned an unreadable answer. Please retry." };
    }
    const result = ClassifyRequestResponse.safeParse({
      type: json["type"],
      amountEur: typeof json["amountEur"] === "string" ? Number(json["amountEur"]) : json["amountEur"],
      safetyRelated: json["safetyRelated"],
      routingExplanation: json["routingExplanation"],
      model: completion.model || MODEL,
    });
    if (!result.success || !String(result.data.routingExplanation).trim()) {
      req.log.warn({ json }, "AI answer failed validation");
      return { ok: false, error: "The AI service returned an incomplete classification. Please retry." };
    }
    // The explanation must agree with the rules applied to the proposed fields.
    const expected = expectedRule(result.data.amountEur, result.data.safetyRelated);
    if (json["appliedRule"] !== expected) {
      req.log.warn({ json, expected }, "AI explanation disagreed with the routing rules");
      messages.push(
        { role: "assistant", content: raw },
        {
          role: "user",
          content: `appliedRule must be '${expected}' for amountEur ${result.data.amountEur} and safetyRelated ${result.data.safetyRelated}. Return the corrected JSON with a routingExplanation consistent with '${expected}'.`,
        },
      );
      return { ok: false, error: "The AI explanation did not match the approval rules. Please retry." };
    }
    return { ok: true, data: result.data };
  };

  try {
    let outcome = await attempt();
    if (!outcome.ok) outcome = await attempt();
    if (!outcome.ok) {
      res.status(502).json({ error: outcome.error });
      return;
    }
    res.json(outcome.data);
  } catch (err) {
    req.log.error({ err }, "AI classification failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `The AI service could not classify this request (${message}).` });
  }
});

export default router;
