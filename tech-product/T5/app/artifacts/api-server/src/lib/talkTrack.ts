import { openai } from "@workspace/integrations-openai-ai-server";

/**
 * Fast model used for "Draft talk track". Keep it a small, quick model:
 * the button is clicked live in workshops and must return within seconds.
 */
export const TALK_TRACK_MODEL = "gpt-5.4-mini";

export interface TalkTrackRequest {
  language: "en" | "fr";
  presentingCompany: string;
  prospectName: string;
  region?: string;
  priority: string;
  moduleName: string;
  configurationTitle?: string;
  configurationVersion?: string;
  meetingDate?: string;
  tourSteps: { title: string; callout?: string }[];
}

export class TalkTrackError extends Error {}

const LANGUAGE_NAMES: Record<TalkTrackRequest["language"], string> = {
  en: "English",
  fr: "French (France)",
};

function buildSystemPrompt(input: TalkTrackRequest): string {
  const language = LANGUAGE_NAMES[input.language];
  return [
    `You write concise talk tracks for ${input.presentingCompany}'s sales team, a facilities and field-services company.`,
    "A talk track is the script the presenter says aloud while clicking through a guided proof-of-concept walkthrough with a prospect's executives.",
    `Write ENTIRELY in ${language}.`,
    "Rules:",
    "- 180 to 260 words in total.",
    "- Plain text only: no markdown symbols, no asterisks, no headings with #.",
    "- Structure: a two-sentence opening that names the prospect and ties the walkthrough to their stated priority; then one short paragraph per tour step, in the given order, each starting with the step number and step title followed by a colon; then a one-sentence close proposing a concrete next step.",
    "- Every paragraph must connect back to the prospect's stated priority.",
    `- If a step title or callout is not in ${language}, translate it into ${language}. Keep the prospect's name exactly as given.`,
    `- Format numbers and units with ${language} conventions (for French: 120 000 kWh, 10 %, 99,2 %).`,
    "- Figures in the walkthrough are scenario metrics for the proof of concept, not the prospect's real operating results. Never present them as the prospect's actual results and never invent other numbers.",
    "- Never use the words demo, sample, synthetic, mock, fictional, dummy or placeholder (or their French equivalents such as démo, démonstration, échantillon, fictif, factice).",
    "- Confident, calm, executive tone. No emojis, no exclamation marks.",
  ].join("\n");
}

function buildUserPrompt(input: TalkTrackRequest): string {
  const lines = [
    `Prospect: ${input.prospectName}`,
    input.region ? `Region: ${input.region}` : null,
    `Stated priority: ${input.priority}`,
    `Module shown: ${input.moduleName}`,
    input.configurationTitle
      ? `Configuration title: ${input.configurationTitle}`
      : null,
    input.configurationVersion
      ? `Configuration version: ${input.configurationVersion}`
      : null,
    input.meetingDate ? `Meeting date: ${input.meetingDate}` : null,
    "Tour steps (in order):",
    ...input.tourSteps.map((step, index) =>
      step.callout
        ? `${index + 1}. ${step.title}: ${step.callout}`
        : `${index + 1}. ${step.title}`,
    ),
  ];
  return lines.filter((line): line is string => line !== null).join("\n");
}

export async function generateTalkTrack(
  input: TalkTrackRequest,
): Promise<string> {
  const completion = await openai.chat.completions.create({
    model: TALK_TRACK_MODEL,
    max_completion_tokens: 8192,
    reasoning_effort: "low",
    messages: [
      { role: "system", content: buildSystemPrompt(input) },
      { role: "user", content: buildUserPrompt(input) },
    ],
  });

  const text = completion.choices[0]?.message?.content?.trim() ?? "";
  if (!text) {
    throw new TalkTrackError("The AI service returned an empty draft.");
  }
  return text;
}
