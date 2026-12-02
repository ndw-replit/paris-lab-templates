import { openai } from "@workspace/integrations-openai-ai-server";
import {
  ExtractObligationsResponse,
  type ExtractionRequest,
  type ExtractionResult,
} from "@workspace/api-zod";

type ExtractionInput = ExtractionRequest;
type ExtractionOutput = ExtractionResult;

/** Fast model: extraction must return within seconds during live workshops. */
export const EXTRACTION_MODEL = "gpt-5.4-mini";
const REQUEST_TIMEOUT_MS = 45_000;

export class ExtractionError extends Error {}

const LANGUAGE_NAMES: Record<ExtractionInput["language"], string> = {
  en: "English",
  fr: "French",
};

/** Strict output schema; owner and clauseRef are constrained to the request's values. */
const buildResponseSchema = (clauseRefs: string[], ownerNames: string[]) => ({
  type: "object",
  additionalProperties: false,
  required: ["obligations"],
  properties: {
    obligations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "clauseRef",
          "title",
          "task",
          "owner",
          "scheduleType",
          "dueDate",
          "recurrence",
          "penalty",
          "risk",
          "riskReason",
        ],
        properties: {
          clauseRef: { type: "string", enum: clauseRefs },
          title: { type: "string" },
          task: { type: "string" },
          owner: ownerNames.length > 0 ? { type: "string", enum: ownerNames } : { type: "string" },
          scheduleType: {
            type: "string",
            enum: ["one_off", "recurring", "continuous"],
          },
          dueDate: { type: ["string", "null"] },
          recurrence: { type: ["string", "null"] },
          penalty: { type: ["string", "null"] },
          risk: { type: "string", enum: ["high", "medium", "low"] },
          riskReason: { type: "string" },
        },
      },
    },
  },
});

function buildSystemPrompt(input: ExtractionInput): string {
  const language = LANGUAGE_NAMES[input.language];
  return [
    "You are a contract analyst for a facilities and field-services company.",
    "Read the numbered clauses of a contract and propose the obligations the company must act on.",
    "",
    "Rules:",
    "- Propose exactly one obligation for each clause that creates a duty, deadline, limit, penalty or condition the company must track (penalty and cap clauses get their own obligation to monitor exposure). Skip only purely definitional clauses. Every clauseRef must be one of the clause numbers provided.",
    "- Use only facts stated in the clauses. Every number, amount, percentage, count and date must keep its exact value. Never invent a deadline, amount or penalty.",
    "- Do not assume decisions that are not in the document (for example, whether a contract will or will not be renewed). Phrase such tasks neutrally, e.g. 'decide on renewal and prepare the notice'.",
    "- scheduleType 'one_off': a single dated deadline. Put it in dueDate (YYYY-MM-DD) and set recurrence to null.",
    "- scheduleType 'recurring': a duty that repeats (monthly, annually, each January...). Describe it in recurrence. Set dueDate to the next occurrence on or after the reference date ONLY if that occurrence falls within the contract term stated in the document; otherwise set dueDate to null and say in recurrence that the next-cycle date requires confirmation.",
    "- scheduleType 'continuous': an always-on duty or limit (e.g. response times, caps). Describe it in recurrence and always set dueDate to null.",
    "- penalty: the financial or contractual consequence stated anywhere in the document that applies to this obligation (you may cite another clause, e.g. 'EUR 2,500 per miss (clause 4.5)'). Use null when the document states none.",
    "- owner: exactly one name from the provided owner list. Legal and commercial terms (term, renewal notices, pricing, penalty exposure) go to the legal role; operational, safety and response duties go to the operations role; reporting, certificates and administrative follow-up go to the coordination role.",
    "- risk: 'high' for deadlines that can end or breach the contract, safety duties, and anything that triggers or tracks penalties; 'medium' for recurring reporting, insurance and administrative duties; 'low' for limits that only need periodic checking. riskReason is one short sentence.",
    "- title: at most 8 words. task: one or two sentences describing the concrete action.",
    `- Write title, task, recurrence, penalty and riskReason entirely in ${language}. Translate the clause wording, including month names, units and time expressions, instead of quoting it; never leave words from another language inside a sentence. Keep people's names, organisation names and clause numbers unchanged.`,
    input.language === "fr"
      ? "- French formatting: '31 March' becomes '31 mars', 'each January' becomes 'chaque janvier', '4 hours' becomes '4 heures', 'EUR 2,500' becomes '2 500 EUR', 'EUR 50,000' becomes '50 000 EUR', 'EUR 10M' becomes '10 M EUR', '3%' becomes '3 %'."
      : "- English formatting: amounts like 'EUR 2,500', dates like '1 December 2026'.",
  ].join("\n");
}

function buildUserPrompt(input: ExtractionInput): string {
  const owners = input.owners
    .map((o) => `- ${o.name} (${o.title})`)
    .join("\n");
  const clauses = input.clauses
    .map((c) => `Clause ${c.ref} ${c.heading}: ${c.text}`)
    .join("\n");
  return [
    `Document: ${input.documentTitle}`,
    input.counterparty ? `Counterparty: ${input.counterparty}` : null,
    `Reference date (today): ${input.referenceDate}`,
    "",
    "Possible owners:",
    owners,
    "",
    "Clauses:",
    clauses,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export async function extractObligations(
  input: ExtractionInput,
): Promise<ExtractionOutput> {
  let content: string | null | undefined;
  try {
    const completion = await openai.chat.completions.create(
      {
        model: EXTRACTION_MODEL,
        max_completion_tokens: 8192,
        reasoning_effort: "low",
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "obligation_proposals",
            strict: true,
            schema: buildResponseSchema(
              input.clauses.map((c) => c.ref),
              input.owners.map((o) => o.name),
            ),
          },
        },
        messages: [
          { role: "system", content: buildSystemPrompt(input) },
          { role: "user", content: buildUserPrompt(input) },
        ],
      },
      { timeout: REQUEST_TIMEOUT_MS, maxRetries: 1 },
    );
    content = completion.choices[0]?.message?.content;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new ExtractionError(`The AI service did not respond: ${message}`);
  }

  if (!content) {
    throw new ExtractionError("The AI service returned an empty answer.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new ExtractionError("The AI service returned an unreadable answer.");
  }

  const validRefs = new Set(input.clauses.map((c) => c.ref));
  const ownerNames = input.owners.map((o) => o.name);
  const raw =
    typeof parsed === "object" && parsed !== null && "obligations" in parsed
      ? (parsed as { obligations: unknown }).obligations
      : null;
  if (!Array.isArray(raw)) {
    throw new ExtractionError("The AI service returned an unexpected format.");
  }

  const result = ExtractObligationsResponse.safeParse({
    model: EXTRACTION_MODEL,
    generatedAt: new Date().toISOString(),
    language: input.language,
    obligations: raw,
  });
  if (!result.success) {
    throw new ExtractionError("The AI service returned an unexpected format.");
  }

  const obligations = result.data.obligations
    .filter((o) => validRefs.has(o.clauseRef))
    .map((o) => {
      const proposed = o.owner.trim().toLowerCase();
      const owner =
        ownerNames.find((n) => n.toLowerCase() === proposed) ??
        ownerNames.find((n) => proposed.includes(n.toLowerCase())) ??
        "";
      const dueDate =
        o.scheduleType === "continuous" ||
        (o.dueDate !== null && !/^\d{4}-\d{2}-\d{2}$/.test(o.dueDate))
          ? null
          : o.dueDate;
      return { ...o, owner, dueDate };
    });

  if (obligations.length === 0) {
    throw new ExtractionError(
      "The AI service did not find any obligations linked to this document's clauses.",
    );
  }

  return { ...result.data, obligations };
}
