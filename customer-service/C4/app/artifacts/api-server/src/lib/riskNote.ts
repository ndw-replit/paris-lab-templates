import { openai } from "@workspace/integrations-openai-ai-server";
import type { RiskNoteRequest } from "@workspace/api-zod";

type RiskNoteInput = RiskNoteRequest;

export const RISK_NOTE_MODEL = "gpt-5.4-mini";

const LANGUAGE_NAMES: Record<RiskNoteInput["language"], string> = {
  en: "English",
  fr: "French",
};

function buildSystemPrompt(language: RiskNoteInput["language"]): string {
  return [
    "You are a duty manager's assistant at a facilities and field-services company.",
    "You draft short queue risk notes and action plans for SLA breaches.",
    `Write everything in ${LANGUAGE_NAMES[language]}.`,
    "Use only the facts provided. Do not invent ticket IDs, people, numbers or historical results.",
    "October figures are monthly averages; current ticket clocks are fixed at the snapshot time. Keep the two distinct.",
    "On-call cover is a proposal subject to manager confirmation; never state that tickets or technicians have been reassigned.",
    'Respond with a JSON object: {"summary": string, "suggestedAction": string}.',
    "summary: 2-4 sentences describing the risk (October performance vs target, current tickets at risk or breached, capacity gap).",
    "suggestedAction: a concise action plan of 3-5 short numbered steps with a proposed owner role and timing, plain text, no markdown headings.",
  ].join(" ");
}

function buildUserPrompt(input: RiskNoteInput): string {
  const { facts, tickets, scenario, snapshotLabel } = input;
  const ticketLines = tickets.length
    ? tickets
        .map(
          (t) =>
            `- ${t.id} (agent ${t.agent}): age ${t.ageHours} h, hours to resolution deadline ${t.hoursRemaining} h, risk ${t.risk}`,
        )
        .join("\n")
    : "- No open tickets in this queue at the snapshot.";

  return [
    `Queue: ${facts.queue}`,
    "October 2026 averages:",
    `- Response: SLA ${facts.responseSlaHours} h, average ${facts.avgResponseHours} h`,
    `- Resolution: SLA ${facts.resolutionSlaHours} h, average ${facts.avgResolutionHours} h`,
    `Current tickets at ${snapshotLabel}:`,
    ticketLines,
    "Selected capacity scenario (Emergency planning period):",
    `- Storm mode: ${scenario.storm ? "on" : "off"}`,
    `- Demand: ${scenario.demand} units, capacity: ${scenario.capacity}, uncovered: ${scenario.uncovered}`,
    `- Proposed on-call technician: ${scenario.onCallTechnician} (subject to manager confirmation)`,
  ].join("\n");
}

export async function draftRiskNote(
  input: RiskNoteInput,
): Promise<{ summary: string; suggestedAction: string; model: string }> {
  const completion = await openai.chat.completions.create({
    model: RISK_NOTE_MODEL,
    reasoning_effort: "none",
    max_completion_tokens: 8192,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: buildSystemPrompt(input.language) },
      { role: "user", content: buildUserPrompt(input) },
    ],
  } as Parameters<typeof openai.chat.completions.create>[0] & { stream?: false });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error("The AI provider returned an empty response.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("The AI provider returned an unreadable response.");
  }

  const obj = parsed as { summary?: unknown; suggestedAction?: unknown };
  if (typeof obj.summary !== "string" || typeof obj.suggestedAction !== "string") {
    throw new Error("The AI provider response was missing required fields.");
  }

  return {
    summary: obj.summary.trim(),
    suggestedAction: obj.suggestedAction.trim(),
    model: RISK_NOTE_MODEL,
  };
}
