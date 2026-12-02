import { openai } from "@workspace/integrations-openai-ai-server";

// Fast, low-latency model for short cited answers.
export const HANDBOOK_MODEL = "gpt-5.4-mini";
const REQUEST_TIMEOUT_MS = 25_000;

export interface HandbookSectionInput {
  title: string;
  body: string;
}

export interface HandbookDraftInput {
  question: string;
  language: "en" | "fr";
  starterContext?: string;
  sections: HandbookSectionInput[];
}

export interface HandbookDraft {
  answer: string;
  citations: string[];
  covered: boolean;
  model: string;
}

export class HandbookAiError extends Error {}

const LANGUAGE_NAMES: Record<HandbookDraftInput["language"], string> = {
  en: "English",
  fr: "French",
};

function buildSystemPrompt(language: HandbookDraftInput["language"]): string {
  const lang = LANGUAGE_NAMES[language];
  return [
    "You draft answers to new-hire questions for an HR onboarding team.",
    "Use ONLY the employee handbook extract provided by the user message. Do not use outside knowledge, do not assume policies, and never invent numbers, deadlines or approvers.",
    "Cite every handbook section you rely on by its exact title, and name it inline in the answer, for example: (Section: \"Training budget\").",
    "If the extract does not answer the question, say so plainly, suggest asking HR directly, set covered to false and return an empty citations array.",
    `Write the answer in ${lang}. Section titles stay exactly as written in the extract, even when the answer is in another language.`,
    "The starter context may say whether the starter's job is a field role or an office role; use that classification when applying the handbook.",
    "Keep it concise: 2 to 5 sentences, factual, friendly and professional.",
    'Respond with JSON only, shaped exactly as {"answer": string, "citations": string[], "covered": boolean}.',
  ].join("\n");
}

function buildUserPrompt(input: HandbookDraftInput): string {
  const extract = input.sections
    .map((s) => `### ${s.title}\n${s.body}`)
    .join("\n\n");
  const context = input.starterContext
    ? `\nStarter context: ${input.starterContext}`
    : "";
  return `Employee handbook extract:\n\n${extract}\n${context}\n\nQuestion: ${input.question}`;
}

function normaliseCitations(
  raw: unknown,
  answer: string,
  sections: HandbookSectionInput[],
): string[] {
  const byLower = new Map(
    sections.map((s) => [s.title.trim().toLowerCase(), s.title]),
  );
  const cited = new Set<string>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item !== "string") continue;
      const match = byLower.get(item.trim().toLowerCase());
      if (match) cited.add(match);
    }
  }
  // Also accept sections the model named inline but forgot to list.
  const answerLower = answer.toLowerCase();
  for (const s of sections) {
    if (answerLower.includes(s.title.toLowerCase())) cited.add(s.title);
  }
  return sections.map((s) => s.title).filter((t) => cited.has(t));
}

export async function draftHandbookAnswer(
  input: HandbookDraftInput,
): Promise<HandbookDraft> {
  const completion = await openai.chat.completions.create(
    {
      model: HANDBOOK_MODEL,
      max_completion_tokens: 8192,
      reasoning_effort: "low",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt(input.language) },
        { role: "user", content: buildUserPrompt(input) },
      ],
    },
    { timeout: REQUEST_TIMEOUT_MS, maxRetries: 1 },
  );

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new HandbookAiError("The AI model returned an empty response.");
  }

  let parsed: { answer?: unknown; citations?: unknown; covered?: unknown };
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new HandbookAiError("The AI model returned an unreadable response.");
  }

  const answer = typeof parsed.answer === "string" ? parsed.answer.trim() : "";
  if (!answer) {
    throw new HandbookAiError("The AI model returned an empty answer.");
  }

  const citations = normaliseCitations(parsed.citations, answer, input.sections);
  const covered = parsed.covered !== false && citations.length > 0;

  return {
    answer,
    citations,
    covered,
    model: completion.model || HANDBOOK_MODEL,
  };
}
