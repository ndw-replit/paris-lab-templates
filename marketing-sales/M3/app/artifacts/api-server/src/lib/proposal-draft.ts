import { openai } from "@workspace/integrations-openai-ai-server";
import type { ProposalDraftInput } from "@workspace/api-zod";

export const PROPOSAL_MODEL = "gpt-5-mini";

type ProposalInput = ProposalDraftInput;

export interface ProposalText {
  scopeSummary: string;
  discountRationale: string;
}

const AUTHORITY_LABEL: Record<ProposalInput["requiredAuthority"], { en: string; fr: string }> = {
  rep: {
    en: "within sales rep authority (up to 5%)",
    fr: "dans la délégation du commercial (jusqu'à 5 %)",
  },
  director: {
    en: "requires Sales Director authorisation (above 5% through 10%)",
    fr: "nécessite l'autorisation de la Directrice commerciale (au-delà de 5 % et jusqu'à 10 %)",
  },
  cfo: {
    en: "requires CFO authorisation (above 10%)",
    fr: "nécessite l'autorisation du Directeur financier (au-delà de 10 %)",
  },
};

function formatEur(value: number, language: "en" | "fr"): string {
  return new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);
}

function buildPrompt(input: ProposalInput): string {
  const lang = input.language;
  const lines = input.lines
    .map(
      (l) =>
        `- ${l.service}: ${l.quantity} x ${formatEur(l.unitPrice, lang)} per ${l.unit} = ${formatEur(l.annualTotal, lang)} per year`,
    )
    .join("\n");

  return [
    `Company issuing the quote: ${input.companyName}`,
    `Customer: ${input.customer}`,
    `Customer request:\n"""${input.customerRequest}"""`,
    `Priced services (2027 locked price list, annual):\n${lines}`,
    `Contract term: ${input.termYears} year(s)`,
    `Discount: ${input.discountPercent}%`,
    `Annual list price: ${formatEur(input.annualList, lang)}`,
    `Annual saving from discount: ${formatEur(input.annualSaving, lang)}`,
    `Annual net price: ${formatEur(input.annualNet, lang)}`,
    `Full-term net price (no indexation, no tax): ${formatEur(input.termNet, lang)}`,
    `Discount authority: ${AUTHORITY_LABEL[input.requiredAuthority][lang]}`,
    input.makerNotes?.trim()
      ? `Maker's own rationale notes:\n"""${input.makerNotes.trim()}"""`
      : `Maker's own rationale notes: none provided`,
  ].join("\n\n");
}

const SYSTEM_PROMPT = `You draft internal proposal text for a facilities and field-services company's quote approval workflow.
Return a JSON object with exactly two string fields: "scopeSummary" and "discountRationale".
- scopeSummary: 90-150 words, customer-facing tone, describing the scope of services, quantities and contract term. Use only the services, quantities and figures provided.
- discountRationale: 70-130 words, internal tone for the approver, explaining the requested discount, its annual and full-term value, which approval authority it needs, and the commercial reasoning (draw on the customer request and maker notes). Be factual; do not claim approval has been given.
Never invent services, prices, sites, dates or figures that are not in the input. Quote amounts exactly as given. Plain text only, no markdown, no bullet symbols.`;

export async function generateProposalDraft(input: ProposalInput): Promise<ProposalText> {
  const languageInstruction =
    input.language === "fr"
      ? "Write both fields in French (France), using French number formatting."
      : "Write both fields in British English.";

  const completion = await openai.chat.completions.create({
    model: PROPOSAL_MODEL,
    reasoning_effort: "minimal",
    max_completion_tokens: 8192,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: `${SYSTEM_PROMPT}\n${languageInstruction}` },
      { role: "user", content: buildPrompt(input) },
    ],
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error("The AI service returned an empty response.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("The AI service returned a response that could not be read.");
  }

  const obj = parsed as Record<string, unknown>;
  const scopeSummary = typeof obj["scopeSummary"] === "string" ? obj["scopeSummary"].trim() : "";
  const discountRationale =
    typeof obj["discountRationale"] === "string" ? obj["discountRationale"].trim() : "";

  if (!scopeSummary || !discountRationale) {
    throw new Error("The AI service returned an incomplete draft.");
  }

  return { scopeSummary, discountRationale };
}
