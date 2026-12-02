import { Router, type IRouter } from "express";
import {
  DraftDocumentRequestBody,
  DraftDocumentRequestResponse,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

/**
 * The only AI route in Compliance Checker.
 * Drafts a concise supplier document request in the caller's UI language.
 * The output is an internal draft: nothing is sent to the supplier.
 */
const DRAFT_MODEL = "gpt-5.4-mini";

const router: IRouter = Router();

type Lang = "en" | "fr";
type Rule = "insurance" | "safety_certificate" | "dpa";

const DOCUMENT_LABEL: Record<Lang, Record<Rule, string>> = {
  en: {
    insurance: "certificate of insurance (liability cover)",
    safety_certificate: "safety certificate",
    dpa: "signed GDPR data processing agreement (DPA)",
  },
  fr: {
    insurance: "attestation d'assurance (responsabilité civile)",
    safety_certificate: "certificat de sécurité",
    dpa: "accord de traitement des données (DPA) RGPD signé",
  },
};

function formatDate(iso: string, lang: Lang): string {
  const date = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

router.post("/ai/draft-document-request", async (req, res) => {
  const parsed = DraftDocumentRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid draft request input." });
    return;
  }
  const input = parsed.data;
  const lang: Lang = input.language;
  const documentLabel = DOCUMENT_LABEL[lang][input.rule];
  const languageName = lang === "fr" ? "French" : "English";

  const facts = [
    `Company sending the request: ${input.companyName}`,
    `Supplier: ${input.supplierName} (supplier ID ${input.supplierId})`,
    `Document concerned: ${documentLabel}`,
    input.issue === "expired"
      ? `Problem: the document on file expired${input.expiryDate ? ` on ${formatDate(input.expiryDate, lang)}` : ""} and was not valid on the review date ${formatDate(input.reviewDate, lang)}.`
      : `Problem: no such document is on file as of the review date ${formatDate(input.reviewDate, lang)}; it is mandatory for every supplier.`,
    `Remediation deadline: ${formatDate(input.dueDate, lang)}`,
    `Sender: ${input.senderName}, ${input.senderTitle}`,
    input.contactEmail ? `Reply-to address: ${input.contactEmail}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const system = [
    `You draft concise, professional document requests from a facilities company's supplier compliance team to one of its suppliers.`,
    `Write entirely in ${languageName}.`,
    `Name the exact missing or expired document and the remediation deadline. Ask the supplier to send the renewed or missing document before the deadline.`,
    `Keep the body under 140 words, polite and firm, plain text with short paragraphs, greeting and sign-off with the sender's name, title and company.`,
    `Do not invent policy numbers, legal threats, consequences, attachments or links. Do not mention order blocking or payment holds.`,
    `Respond only with a JSON object: {"subject": string, "body": string}.`,
  ].join(" ");

  const started = Date.now();
  try {
    const completion = await openai.chat.completions.create({
      model: DRAFT_MODEL,
      max_completion_tokens: 8192,
      reasoning_effort: "low",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: facts },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "";
    let subject = "";
    let body = "";
    try {
      const json = JSON.parse(raw) as { subject?: unknown; body?: unknown };
      subject = typeof json.subject === "string" ? json.subject.trim() : "";
      body = typeof json.body === "string" ? json.body.trim() : "";
    } catch {
      subject = "";
      body = "";
    }

    if (!subject || !body) {
      req.log.warn({ rawLength: raw.length }, "AI draft returned unusable output");
      res.status(502).json({
        error: "The AI service returned an incomplete draft. Please retry.",
      });
      return;
    }

    req.log.info(
      { supplierId: input.supplierId, ms: Date.now() - started },
      "AI draft generated",
    );
    res.json(
      DraftDocumentRequestResponse.parse({
        subject,
        body,
        model: DRAFT_MODEL,
        generatedAt: new Date().toISOString(),
      }),
    );
  } catch (err) {
    req.log.error({ err }, "AI draft failed");
    res.status(502).json({
      error: "The AI service could not draft this request right now. Please retry.",
    });
  }
});

export default router;
