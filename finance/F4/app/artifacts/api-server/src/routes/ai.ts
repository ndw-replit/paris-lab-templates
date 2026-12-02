import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  DraftCloseCommunicationBody,
  DraftCloseCommunicationResponse,
  type CloseDraftInput,
  type CloseDraftTask,
} from "@workspace/api-zod";

// Fast model for interactive drafting; reasoning disabled to keep latency ~2s.
const AI_MODEL = "gpt-5.4-mini";

type DraftInput = CloseDraftInput;
type DraftTask = CloseDraftTask;

const router: IRouter = Router();

const LABELS = {
  en: { owner: "owner", due: "due", day: "Day", status: "status", late: "late", blocked: "blocked", note: "blocker note" },
  fr: { owner: "responsable", due: "échéance", day: "Jour", status: "statut", late: "en retard", blocked: "bloquée", note: "note de blocage" },
} as const;

function describeTask(t: DraftTask, lang: DraftInput["language"]): string {
  const l = LABELS[lang];
  const flags = [t.late ? l.late : null, t.blocked ? l.blocked : null]
    .filter(Boolean)
    .join(", ");
  return [
    `${t.id} "${t.title}"`,
    `${l.owner}: ${t.owner}`,
    `${l.due}: ${l.day} ${t.dueDay}`,
    `${l.status}: ${t.status}${flags ? ` (${flags})` : ""}`,
    t.note ? `${l.note}: ${t.note}` : null,
  ]
    .filter(Boolean)
    .join(" | ");
}

function buildPrompt(input: DraftInput): { system: string; user: string } {
  const languageName = input.language === "fr" ? "French" : "English";
  const system = [
    `You draft internal month-end close communications for the finance team of ${input.companyName}.`,
    `Write ONLY in ${languageName}, including every label, day reference ("${input.language === "fr" ? "Jour 2" : "Day 2"}") and sentence. Keep task IDs, task titles, people's names, record IDs and quoted notes exactly as given (do not translate them).`,
    "Be factual, concise and professional. Never invent numbers, tasks, dates or people that are not in the input.",
    "Do not mention AI. Do not use emojis or markdown headings. Plain text body with short paragraphs or simple '- ' bullet lines.",
    'Respond with a JSON object: {"subject": string, "body": string}.',
  ].join("\n");

  const header = [
    `Close period: ${input.closePeriod}. Today: ${input.todayLabel ?? ""} (close ${LABELS[input.language].day} ${input.closeDay}).`,
    `Author (sign the message as): ${input.author.name}, ${input.author.title}.`,
  ];

  if (input.kind === "reminder") {
    const task = input.task;
    const lines = [
      ...header,
      "Write an owner reminder email about this close task:",
      task ? describeTask(task, input.language) : "(no task supplied)",
      `Recipient: ${input.recipientName ?? task?.owner ?? ""}.`,
      task?.blocked
        ? "Goal: the task is blocked. Politely ask what is needed to unblock it, reference the blocker note, and ask for the expected resolution date. 80-140 words."
        : task?.late
          ? "Goal: the task is late. Politely but clearly ask for a status update and an expected completion time today. Do not mention blockers. 80-140 words."
          : "Goal: the task is not late yet. Send a friendly heads-up about its due day and ask the owner to confirm it is on track. Do not mention blockers. 60-120 words.",
    ];
    return { system, user: lines.join("\n") };
  }

  const c = input.checklist;
  const lines = [
    ...header,
    "Write the daily CFO status note for the close, addressed to the CFO.",
    c
      ? `Completion: ${c.doneTasks} of ${c.totalTasks} tasks done (${c.completionPct}%).`
      : "(no checklist supplied)",
    c && c.lateTasks.length
      ? `Late tasks:\n${c.lateTasks.map((t) => `- ${describeTask(t, input.language)}`).join("\n")}`
      : "Late tasks: none.",
    c && c.blockedTasks.length
      ? `Blocked tasks:\n${c.blockedTasks.map((t) => `- ${describeTask(t, input.language)}`).join("\n")}`
      : "Blocked tasks: none.",
    c && c.dueTodayOpenTasks.length
      ? `Open tasks due today:\n${c.dueTodayOpenTasks.map((t) => `- ${describeTask(t, input.language)}`).join("\n")}`
      : "Open tasks due today: none.",
    "Structure: one-line headline with the completion share, then late owners with their tasks, then blockers (with the blocker note), then today's focus and the actions requested. 120-200 words.",
  ];
  return { system, user: lines.join("\n") };
}

router.post("/ai/close-draft", async (req, res) => {
  const parsed = DraftCloseCommunicationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid draft request." });
    return;
  }
  const input = parsed.data;
  const { system, user } = buildPrompt(input);

  try {
    const completion = await openai.chat.completions.create({
      model: AI_MODEL,
      reasoning_effort: "none",
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    } as Parameters<typeof openai.chat.completions.create>[0] & {
      stream?: false;
    });

    const content = completion.choices[0]?.message?.content ?? "";
    let draft: { subject?: unknown; body?: unknown };
    try {
      draft = JSON.parse(content);
    } catch {
      throw new Error("The AI response could not be read.");
    }
    if (typeof draft.subject !== "string" || typeof draft.body !== "string") {
      throw new Error("The AI response was incomplete.");
    }

    const result = DraftCloseCommunicationResponse.parse({
      subject: draft.subject.trim(),
      body: draft.body.trim(),
      model: AI_MODEL,
    });
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "AI close draft failed");
    const message =
      err instanceof Error && err.message
        ? err.message
        : "The AI service did not respond.";
    res.status(502).json({ error: message });
  }
});

export default router;
