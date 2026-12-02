import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { DraftReplyBody, DraftReplyResponse } from "@workspace/api-zod";

const router: IRouter = Router();

// Fast, low-latency model: drafts must come back within a few seconds.
const DRAFT_MODEL = "gpt-5.4-mini";

// Anything outside Latin, Latin-1/Extended, general punctuation and the euro sign.
const NON_LATIN = /[^\u0000-\u024F\u2000-\u206F\u20AC]/;

type DraftInput = ReturnType<typeof DraftReplyBody.parse>;

function buildPrompt(input: DraftInput): { system: string; user: string } {
  const languageName = input.language === "fr" ? "French" : "English";
  const signature = [input.authorName, input.authorRole, input.companyName]
    .filter(Boolean)
    .join(" / ");

  const sharedRules = [
    `Write entirely in ${languageName}.`,
    `You write on behalf of ${input.companyName}, a facilities and field-services company.`,
    "Output only the message text: a greeting, a concise body (80 to 160 words) and a sign-off. No subject line, no markdown, no bullet symbols, no square-bracket fields to fill in.",
    `End with a short ${languageName} closing (for example "${input.language === "fr" ? "Cordialement," : "Kind regards,"}"), then put each of these on its own line, with no trailing punctuation: ${signature}`,
    "Greet the named contact person if one is given; otherwise greet the organisation politely.",
    "Be calm, specific and honest. Do not promise exact arrival times, costs or outcomes that are not in the facts given.",
    "Do not invent facts, names, reference numbers or diagnoses beyond what is provided.",
    "Do not say the ticket is closed or resolved.",
  ];

  if (input.mode === "problem") {
    const p = input.problem;
    const system = [
      "You draft one shared customer update that will be sent to every site linked to a problem record.",
      ...sharedRules,
      "The cause is NOT confirmed. Never assert a confirmed diagnosis or root cause. If a hypothesis is given, describe it only as a line of investigation, using hedged language.",
      "Address the sites collectively (for example, the schools affected), not one named recipient.",
    ].join("\n");
    const user = [
      `Problem record: ${p?.id ?? ""} - ${p?.title ?? ""}`,
      `Fault: ${p?.fault ?? ""}`,
      `Investigation stage: ${p?.stage ?? "unknown"}`,
      `Cause hypothesis (unconfirmed): ${p?.causeHypothesis?.trim() || "none recorded yet"}`,
      `Investigation notes: ${p?.investigationNotes?.trim() || "none"}`,
      `Affected sites (${p?.schools.length ?? 0}): ${p?.schools.join(", ") ?? ""}`,
      `Linked tickets: ${p?.linkedTicketIds.join(", ") ?? ""}`,
      input.currentDraft?.trim()
        ? `Current draft to improve (keep its intent):\n${input.currentDraft}`
        : "",
      "Draft the shared update now.",
    ]
      .filter(Boolean)
      .join("\n");
    return { system, user };
  }

  const t = input.ticket;
  const system = [
    "You draft one customer reply for a single support ticket.",
    ...sharedRules,
    "Acknowledge the issue and the wait, explain the next step (triage and dispatch of the right team), and invite the customer to reply with any safety concern.",
    "Treat the source priority only as the priority recorded by the source system; do not call the situation safe or unsafe.",
  ].join("\n");
  const user = [
    `Ticket: ${t?.id ?? ""}`,
    `Subject: ${t?.subject ?? ""}`,
    `Category: ${t?.category ?? ""}`,
    `Channel: ${t?.channel ?? ""}`,
    `Customer: ${t?.customerName ?? "unknown"}${t?.site ? ` (${t.site})` : ""}`,
    `Waiting time so far: ${t?.waitingHours ?? "?"} hours`,
    `Source priority: ${t?.priority ?? ""}`,
    t?.triageNote?.trim() ? `Internal triage note (do not quote verbatim): ${t.triageNote}` : "",
    input.currentDraft?.trim()
      ? `Current draft to improve (keep its intent):\n${input.currentDraft}`
      : "",
    "Draft the reply now.",
  ]
    .filter(Boolean)
    .join("\n");
  return { system, user };
}

router.post("/ai/draft-reply", async (req, res) => {
  const parsed = DraftReplyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid draft request." });
    return;
  }
  const input = parsed.data;
  if (input.mode === "ticket" && !input.ticket) {
    res.status(400).json({ error: "A ticket is required to draft a reply." });
    return;
  }
  if (input.mode === "problem" && !input.problem) {
    res.status(400).json({ error: "A problem record is required to draft a shared update." });
    return;
  }

  const { system, user } = buildPrompt(input);

  const generate = async (): Promise<string> => {
    const completion = await openai.chat.completions.create(
      {
        model: DRAFT_MODEL,
        max_completion_tokens: 8192,
        reasoning_effort: "low",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      },
      { timeout: 30_000, maxRetries: 1 },
    );
    const raw = completion.choices[0]?.message?.content ?? "";
    // Strip markdown hard-break spaces at line ends.
    return raw.replace(/[ \t]+$/gm, "").trim();
  };

  try {
    let text = await generate();
    // English and French drafts must stay in Latin script; small fast models
    // occasionally emit stray tokens from other scripts, so regenerate once.
    if (!text || NON_LATIN.test(text)) {
      req.log.warn({ mode: input.mode, empty: !text }, "AI draft rejected, regenerating");
      text = await generate();
    }
    if (!text || NON_LATIN.test(text)) {
      req.log.warn({ mode: input.mode }, "AI draft unusable after retry");
      res.status(502).json({ error: "The AI service returned an unusable draft. Please retry." });
      return;
    }
    const data = DraftReplyResponse.parse({
      text,
      model: DRAFT_MODEL,
      generatedAt: new Date().toISOString(),
    });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "AI draft failed");
    res.status(502).json({ error: "The AI service could not produce a draft right now. Please retry." });
  }
});

export default router;
