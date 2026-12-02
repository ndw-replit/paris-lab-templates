import { Router, type IRouter } from "express";
import {
  DraftResearchScriptBody,
  DraftResearchScriptResponse,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

// Fast model for interactive drafting; the call must return within seconds.
const MODEL = "gpt-5.4-mini";
const TIMEOUT_MS = 45_000;

const TASK_KEYS = ["book", "reschedule_cancel", "track"] as const;

const LANGUAGE_NAMES: Record<"en" | "fr", string> = {
  en: "English",
  fr: "French (français)",
};

const SCRIPT_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["tasks"],
  properties: {
    tasks: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["key", "title", "scenario", "successCriteria", "linkedGaps"],
        properties: {
          key: { type: "string", enum: [...TASK_KEYS] },
          title: { type: "string" },
          scenario: { type: "string" },
          successCriteria: {
            type: "array",
            minItems: 2,
            maxItems: 5,
            items: { type: "string" },
          },
          linkedGaps: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
} as const;

router.post("/research/draft-script", async (req, res) => {
  const parsed = DraftResearchScriptBody.safeParse(req.body);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join(".") || "body");
    res
      .status(400)
      .json({ error: "Invalid request fields: " + Array.from(new Set(fields)).join(", ") });
    return;
  }
  const input = parsed.data;
  const languageName = LANGUAGE_NAMES[input.language];
  const groupNames = Array.from(new Set(input.gaps.map((g) => g.group)));

  const gapLines = input.gaps.length
    ? input.gaps
        .map(
          (g) =>
            `- [${g.group}] severity: ${g.severity}; status: ${g.status}` +
            (g.screen ? `; screen: ${g.screen}` : "") +
            (g.notes ? `; notes: ${g.notes}` : ""),
        )
        .join("\n")
    : "- (no gaps recorded)";

  const system = [
    "You are a senior UX researcher at a facilities and field-services company.",
    "You write moderated usability-test scripts for a booking flow that building managers use to book a technician.",
    `Write everything in ${languageName}. Every title, scenario and success criterion must be in ${languageName}.`,
    "Return exactly three tasks, in this order, with these keys:",
    '1. key "book": book a technician through the four-screen flow (choose site, describe the problem with up to 3 photos, pick a morning or afternoon slot, confirmation).',
    '2. key "reschedule_cancel": move an existing booking to another slot or cancel it with a reason.',
    '3. key "track": follow the technician\'s progress on an existing booking.',
    "Each scenario is the realistic prompt the moderator reads aloud to the participant (2-3 sentences, no leading hints about where to click).",
    "Each task has 3-4 observable, measurable success criteria.",
    "Design the tasks so they probe the recorded missing-state gaps (error states, cancellation/moving, tracking, accessibility).",
    `linkedGaps must only contain group names copied exactly from this list: ${JSON.stringify(groupNames)}.`,
  ].join("\n");

  const user = [
    `Flow version: ${input.flowVersion ?? "not specified"}`,
    `Participants: ${input.participantProfile ?? "building managers"}`,
    "",
    "Design brief:",
    input.brief,
    "",
    "Recorded gaps:",
    gapLines,
  ].join("\n");

  try {
    const completion = await openai.chat.completions.create(
      {
        model: MODEL,
        max_completion_tokens: 8192,
        reasoning_effort: "low",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "research_script",
            strict: true,
            schema: SCRIPT_JSON_SCHEMA as unknown as Record<string, unknown>,
          },
        },
      },
      { timeout: TIMEOUT_MS, maxRetries: 1 },
    );

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      req.log.warn({ finish: completion.choices[0]?.finish_reason }, "Empty AI response");
      res.status(502).json({ error: "The AI service returned an empty response." });
      return;
    }

    let raw: unknown;
    try {
      raw = JSON.parse(content);
    } catch {
      res.status(502).json({ error: "The AI service returned a response that could not be read." });
      return;
    }

    const tasksRaw = (raw as { tasks?: unknown }).tasks;
    const tasks = Array.isArray(tasksRaw) ? tasksRaw : [];
    const ordered = TASK_KEYS.map((key) =>
      tasks.find((t) => (t as { key?: string })?.key === key),
    );
    if (ordered.some((t) => !t)) {
      res.status(502).json({ error: "The AI service did not return the three required tasks." });
      return;
    }

    const allowed = new Set(groupNames);
    const draft = DraftResearchScriptResponse.safeParse({
      language: input.language,
      model: completion.model ?? MODEL,
      generatedAt: new Date().toISOString(),
      tasks: ordered.map((t) => {
        const task = t as {
          key: string;
          title: string;
          scenario: string;
          successCriteria: string[];
          linkedGaps: string[];
        };
        return {
          ...task,
          linkedGaps: task.linkedGaps.filter((g) => allowed.has(g)),
        };
      }),
    });

    if (!draft.success) {
      req.log.warn({ issues: draft.error.issues }, "AI response failed validation");
      res.status(502).json({ error: "The AI service returned an incomplete script." });
      return;
    }

    res.json(draft.data);
  } catch (err) {
    req.log.error({ err }, "AI research script drafting failed");
    const message =
      err instanceof Error && err.name === "APIConnectionTimeoutError"
        ? "The AI service did not respond in time."
        : "The AI service could not draft the script right now.";
    res.status(502).json({ error: message });
  }
});

export default router;
