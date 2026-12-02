import { openai } from "@workspace/integrations-openai-ai-server";
import { z } from "zod/v4";

/** Fast model for short, structured drafting. */
export const REVIEW_NOTE_MODEL = "gpt-5.4-mini";

const DISPOSITIONS = ["hold", "request_evidence", "propose_correction", "clear_with_evidence"] as const;

export interface ReviewNoteInput {
  language: "en" | "fr";
  line: {
    line_id: string;
    employee: string;
    type: string;
    category: string;
    amount_eur: number;
    date: string;
    receipt: string;
    approval_ref: string;
    note: string;
  };
  site?: string | null;
  receiptRef?: string | null;
  ruleId: string;
  ruleText: string;
  failureDetail: string;
  relatedContext?: string | null;
  evidence: { name: string; description: string }[];
  currentNote?: string | null;
  currentDisposition?: (typeof DISPOSITIONS)[number] | null;
}

const ModelAnswer = z.object({
  note: z.string().min(1),
  suggestedDisposition: z.enum(DISPOSITIONS),
  suggestedRecoverableEur: z.coerce.number().min(0),
});

export class DraftError extends Error {}

function buildPrompt(input: ReviewNoteInput): string {
  const languageName = input.language === "fr" ? "French" : "English";
  const evidence = input.evidence.length
    ? input.evidence.map((e, i) => `${i + 1}. ${e.name}: ${e.description}`).join("\n")
    : "None attached.";
  return [
    `Policy rule ${input.ruleId}: ${input.ruleText}`,
    `Rule check result: ${input.failureDetail}`,
    "",
    "Source line (as received, do not alter):",
    JSON.stringify(input.line),
    `Employee site: ${input.site ?? "unknown"}`,
    `Receipt document reference: ${input.receiptRef ?? "none"}`,
    input.relatedContext ? `Related context: ${input.relatedContext}` : "",
    "",
    "Evidence attached:",
    evidence,
    "",
    input.currentNote ? `Reviewer's current note (refine it, keep facts consistent): ${input.currentNote}` : "",
    input.currentDisposition ? `Reviewer's current proposed action: ${input.currentDisposition}` : "",
    "",
    `Write the review note in ${languageName}.`,
  ]
    .filter((l) => l !== "")
    .join("\n");
}

const SYSTEM_PROMPT = `You are a compliance reviewer at a French facilities company, drafting an exception review note for payroll and expense policy breaches.
Write 2 to 4 factual sentences for the reviewer file: what the line is, which rule failed and by how much, what the evidence shows, and the proposed next step.
Use only facts from the input; never invent people, amounts, dates or documents. Amounts in EUR.
Choose a suggestedDisposition:
- "propose_correction" when the breach is confirmed and an amount should be recovered or corrected,
- "request_evidence" when a missing document or approval could still justify the line,
- "clear_with_evidence" only when attached evidence shows the line is compliant,
- "hold" when the case must wait for another decision.
suggestedRecoverableEur is the amount to recover if the proposal is approved (0 if none): the excess over a cap, the full amount of a duplicate claim, the alcohol portion if itemised, otherwise the full unsupported amount.
Approval of the review records a decision only; it does not change payroll or payments, so do not claim it does.
Respond with JSON only: {"note": string, "suggestedDisposition": string, "suggestedRecoverableEur": number}.`;

export async function draftReviewNote(input: ReviewNoteInput): Promise<{
  note: string;
  suggestedDisposition: (typeof DISPOSITIONS)[number];
  suggestedRecoverableEur: number;
  model: string;
}> {
  const completion = await openai.chat.completions.create(
    {
      model: REVIEW_NOTE_MODEL,
      max_completion_tokens: 8192,
      reasoning_effort: "low",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildPrompt(input) },
      ],
    },
    { timeout: 30_000, maxRetries: 1 },
  );

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new DraftError("The AI service returned an empty answer.");

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(content);
  } catch {
    throw new DraftError("The AI service returned an answer that could not be read.");
  }
  const parsed = ModelAnswer.safeParse(parsedJson);
  if (!parsed.success) throw new DraftError("The AI service returned an incomplete draft.");

  return {
    note: parsed.data.note.trim(),
    suggestedDisposition: parsed.data.suggestedDisposition,
    suggestedRecoverableEur: Math.round(parsed.data.suggestedRecoverableEur * 100) / 100,
    model: REVIEW_NOTE_MODEL,
  };
}
