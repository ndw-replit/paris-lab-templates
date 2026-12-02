import { Router, type IRouter } from "express";
import { DraftResolutionBody, DraftResolutionResponse } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

/**
 * AI resolution drafting for AP Inbox.
 * POST /api/resolution-drafts — proposes an editable explanation and next action
 * for one invoice exception. Nothing is stored here; the browser saves the draft
 * only after the user has reviewed and edited it.
 */
const router: IRouter = Router();

/** Fast model: drafts must come back in a few seconds during a live session. */
const MODEL = "gpt-5-mini";

const ACTION_LABELS: Record<string, { en: string; fr: string }> = {
  hold: { en: "Hold", fr: "Bloquer" },
  request_correction: { en: "Request correction", fr: "Demander une correction" },
  confirm_po: { en: "Confirm PO", fr: "Confirmer le BC" },
  release: { en: "Release for payment", fr: "Libérer pour paiement" },
};

const REASON_LABELS: Record<string, string> = {
  over_tolerance: "invoice more than the tolerance above its purchase order",
  missing_po: "invoice received without a purchase order number",
  duplicate: "invoice number already received from this supplier (repeat)",
  po_not_found: "PO number on the invoice does not exist",
};

function systemPrompt(language: "en" | "fr", allowed: string[]): string {
  const langName = language === "fr" ? "French (business French, vouvoiement not needed)" : "British English";
  const actions = allowed.map((a) => `${a} (${ACTION_LABELS[a]?.[language] ?? a})`).join(", ");
  return [
    "You are an accounts-payable control assistant for a facilities company's finance team.",
    "You draft a resolution for ONE invoice exception, for an approver (the CFO) to review.",
    `Write ALL prose in ${langName}. Keep invoice numbers, PO numbers and supplier names exactly as given.`,
    language === "fr"
      ? "Write euro amounts the French way, e.g. 9 600 € or 1 740 €, and percentages as 12 %."
      : "Write euro amounts the English way, e.g. €9,600 or €1,740, and percentages as 12%.",
    "Rules you must follow:",
    "- The written AP matching policy is authoritative: auto-pay only within 2% of the PO; an approver must check invoices more than 2% above the PO, with no PO number, or repeating an invoice number already received.",
    "- An email mentioning a different threshold (e.g. 5%) does NOT replace the 2% policy. Say so if such an email is in the context.",
    "- A duplicate invoice must stay on hold unless there is explicit evidence that a second payment is genuinely due. If no such evidence exists, do not propose release.",
    "- An invoice without a PO must not be treated as matched just because an unreferenced PO with the same amount exists; you may point to it as a candidate to confirm.",
    "- Approval records a decision only; do not claim any bank payment is made.",
    "- Only use facts present in the context. Do not invent change orders, phone calls or approvals.",
    `- nextAction MUST be one of: ${actions}.`,
    "How to choose the action (when allowed):",
    "- over tolerance with no evidence (change order, agreed price change) supporting the extra amount: request_correction (credit note or corrected invoice for the excess); the invoice stays held meanwhile.",
    "- no PO: confirm_po only if a purchase order is linked or an unreferenced PO from the same supplier matches exactly, and say the requester must confirm it covers this work; otherwise hold.",
    "- duplicate: hold (or request_correction to ask the supplier to cancel the copy), never release without explicit evidence.",
    "- release only when the evidence shows the amount is correct and due.",
    "Output fields:",
    "- explanation: 2–4 sentences: what is wrong (with the exact euro amounts and % where relevant), what the evidence shows, and the recommended next step.",
    "- nextAction: the action code.",
    "- releaseJustification: only when nextAction is release — an explicit justification of why paying is correct; otherwise null.",
  ].join("\n");
}

router.post("/resolution-drafts", async (req, res) => {
  const parsed = DraftResolutionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request: " + parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ") });
    return;
  }
  const body = parsed.data;
  const allowed = body.allowedActions;

  const context = {
    company: body.companyName ?? null,
    requestedBy: body.requestedBy,
    exception: { ...body.exception, reasonDescription: REASON_LABELS[body.exception.reason] },
    invoice: body.invoice,
    purchaseOrder: body.purchaseOrder,
    unreferencedPurchaseOrdersFromSameSupplier: body.candidatePurchaseOrders,
    policy: body.policy,
    emails: body.emails,
    evidence: body.evidence ?? [],
  };

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      reasoning_effort: "minimal",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt(body.language, allowed) },
        { role: "user", content: "Context (JSON):\n" + JSON.stringify(context, null, 2) },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "resolution_draft",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["explanation", "nextAction", "releaseJustification"],
            properties: {
              explanation: { type: "string" },
              nextAction: { type: "string", enum: allowed },
              releaseJustification: { type: ["string", "null"] },
            },
          },
        },
      },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("The model returned an empty response");
    const raw = JSON.parse(content) as { explanation?: unknown; nextAction?: unknown; releaseJustification?: unknown };
    const explanation = typeof raw.explanation === "string" ? raw.explanation.trim() : "";
    const nextAction = typeof raw.nextAction === "string" ? raw.nextAction : "";
    if (!explanation) throw new Error("The model returned no explanation");
    if (!allowed.includes(nextAction as (typeof allowed)[number])) {
      throw new Error(`The model proposed an action that is not allowed (${nextAction})`);
    }
    const releaseJustification =
      nextAction === "release" && typeof raw.releaseJustification === "string" && raw.releaseJustification.trim()
        ? raw.releaseJustification.trim()
        : null;

    const draft = DraftResolutionResponse.parse({
      explanation,
      nextAction,
      releaseJustification,
      model: completion.model || MODEL,
      language: body.language,
    });
    res.json(draft);
  } catch (err) {
    req.log.error({ err }, "AI resolution draft failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: message });
  }
});

export default router;
