import { openai } from "@workspace/integrations-openai-ai-server";
import type { DraftAccountBriefBody } from "@workspace/api-zod";

// Fast model with light reasoning: drafts return within a few seconds.
export const BRIEF_MODEL = "gpt-5.4-mini";

type DraftInput = ReturnType<typeof DraftAccountBriefBody.parse>;

export interface RawPoint {
  text: string;
  evidenceIds: string[];
  unresolved: boolean;
}

export interface RawStakeholder {
  name: string;
  role: string;
  priority: string;
  questions: string[];
  evidenceIds: string[];
}

export interface RawBrief {
  stakeholders: RawStakeholder[];
  priorities: RawPoint[];
  competitorPosition: RawPoint[];
  risks: RawPoint[];
  talkingPoints: RawPoint[];
  questions: RawPoint[];
}

export class BriefDraftError extends Error {}

const pointSchema = {
  type: "object",
  additionalProperties: false,
  required: ["text", "evidenceIds", "unresolved"],
  properties: {
    text: { type: "string" },
    evidenceIds: { type: "array", items: { type: "string" } },
    unresolved: { type: "boolean" },
  },
} as const;

const pointList = { type: "array", items: pointSchema } as const;

const briefJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "stakeholders",
    "priorities",
    "competitorPosition",
    "risks",
    "talkingPoints",
    "questions",
  ],
  properties: {
    stakeholders: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "role", "priority", "questions", "evidenceIds"],
        properties: {
          name: { type: "string" },
          role: { type: "string" },
          priority: { type: "string" },
          questions: { type: "array", items: { type: "string" } },
          evidenceIds: { type: "array", items: { type: "string" } },
        },
      },
    },
    priorities: pointList,
    competitorPosition: pointList,
    risks: pointList,
    talkingPoints: pointList,
    questions: pointList,
  },
} as const;

function systemPrompt(input: DraftInput): string {
  const fr = input.language === "fr";
  const languageName = fr ? "French" : "English";
  return [
    `You prepare one-page account briefs for ${input.companyName}'s leadership before client meetings.`,
    `Write every text field entirely in ${languageName}, including dates, months and connecting words (the evidence may be in another language; translate it). Keep people names, company names, competitor names and clause numbers exactly as given.`,
    fr
      ? "Format money and dates the French way, e.g. 2 500 €, 1,1 M€, 50 000 €, 1er décembre 2026, 3 %."
      : "Format money and dates the English way, e.g. €2,500, €1.1M, €50,000, 1 December 2026, 3%.",
    "",
    "Rules:",
    "- Use ONLY the evidence supplied. Never invent people, numbers, dates, competitors, prices or commitments. Keep every figure exactly as in the evidence.",
    "- Every point must cite the ids of the evidence items that support it in evidenceIds (use the exact ids supplied).",
    "- Set unresolved=true when the evidence does not fully establish the claim (for example something that still needs confirmation, or a gap in the evidence). Say what is missing in the text. Otherwise unresolved=false.",
    "- If evidence for a section is missing, add a single unresolved point stating that the information is unavailable. Do not infer it.",
    "- Penalties or financial exposure: compute only from contract clauses. Give the explicit total in one sentence (number of incidents x amount per incident = total, formatted as above), state the condition (e.g. 'if both incidents qualify as emergency-response failures'), compare it with any annual cap, and say plainly these are not confirmed charges unless the evidence confirms them. Mark such a point unresolved when qualification is not confirmed.",
    "- Payment timing changes: report the move exactly as stated (amount, from which week to which week, and why). If the deal or finance evidence gives the renewal or contract amount, say in the same point that this amount is unchanged unless the evidence says it changed.",
    "- Never write amounts with the 'EUR' prefix; always use the € symbol formatted as above.",
    "- Stakeholders: include every stakeholder supplied, keep name, role and priority as given (translate only generic role or priority wording), and write exactly three open questions per stakeholder tailored to their priority. Questions must not promise discounts, concessions or new commitments.",
    "- priorities: the client's stated priorities. competitorPosition: competitor facts and what is unknown about them. risks: sourced commercial, operational, contractual and payment risks. talkingPoints: concise points the team should lead with, grounded in contract obligations and evidence, without offering concessions. questions: open questions the team must resolve or ask in the meeting.",
    "- Keep each point to one or two crisp sentences. Aim for 3-6 points per section.",
  ].join("\n");
}

function userPrompt(input: DraftInput): string {
  const evidence = input.evidence
    .map(
      (e) =>
        `[${e.id}] (${e.kind}; ${e.source}) ${e.title}\n${e.text}`,
    )
    .join("\n\n");
  const stakeholders = input.stakeholders.length
    ? input.stakeholders
        .map((s) => `- ${s.name} | ${s.role} | priority: ${s.priority}`)
        .join("\n")
    : "(none recorded)";
  return [
    `Account: ${input.account.name}`,
    `Deal: ${input.account.dealName}, EUR ${input.account.amountEur}, stage ${input.account.stage}, close date ${input.account.closeDate}, owner ${input.account.owner}`,
    `Meeting: ${input.meeting.title} on ${input.meeting.date} (brief due ${input.meeting.briefDueDate})`,
    "",
    "Stakeholders:",
    stakeholders,
    "",
    "Evidence:",
    evidence || "(no evidence supplied)",
  ].join("\n");
}

export async function draftBrief(input: DraftInput): Promise<{
  brief: RawBrief;
  model: string;
}> {
  const completion = await openai.chat.completions.create({
    model: BRIEF_MODEL,
    reasoning_effort: "none",
    max_completion_tokens: 8192,
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "account_brief",
        strict: true,
        schema: briefJsonSchema as unknown as Record<string, unknown>,
      },
    },
    messages: [
      { role: "system", content: systemPrompt(input) },
      { role: "user", content: userPrompt(input) },
    ],
  });

  const choice = completion.choices[0];
  const content = choice?.message?.content;
  if (!content) {
    throw new BriefDraftError(
      choice?.message?.refusal ?? "The AI service returned an empty response.",
    );
  }

  let parsed: RawBrief;
  try {
    parsed = JSON.parse(content) as RawBrief;
  } catch {
    throw new BriefDraftError("The AI service returned a response that could not be read.");
  }

  return { brief: sanitize(parsed, input), model: completion.model ?? BRIEF_MODEL };
}

// Keep citations honest: drop ids that were not supplied and flag uncited points.
function sanitize(brief: RawBrief, input: DraftInput): RawBrief {
  const known = new Set(input.evidence.map((e) => e.id));
  const cleanIds = (ids: string[]) =>
    Array.from(new Set(ids.filter((id) => known.has(id))));
  const cleanPoints = (points: RawPoint[]) =>
    points
      .filter((p) => p.text.trim().length > 0)
      .map((p) => {
        const evidenceIds = cleanIds(p.evidenceIds);
        return {
          text: p.text.trim(),
          evidenceIds,
          unresolved: p.unresolved || evidenceIds.length === 0,
        };
      });

  return {
    stakeholders: brief.stakeholders.map((s) => ({
      name: s.name,
      role: s.role,
      priority: s.priority,
      questions: s.questions
        .map((q) => q.trim())
        .filter((q) => q.length > 0)
        .slice(0, 3),
      evidenceIds: cleanIds(s.evidenceIds),
    })),
    priorities: cleanPoints(brief.priorities),
    competitorPosition: cleanPoints(brief.competitorPosition),
    risks: cleanPoints(brief.risks),
    talkingPoints: cleanPoints(brief.talkingPoints),
    questions: cleanPoints(brief.questions),
  };
}
