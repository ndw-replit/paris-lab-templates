import { Router, type IRouter } from "express";
import { DraftReplyBody, DraftReplyResponse } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

// Fast model with minimal reasoning so drafts return within a few seconds.
const MODEL = "gpt-5-mini";

const LANGUAGE_NAMES: Record<"en" | "fr", string> = {
  en: "English",
  fr: "French",
};

function buildSystemPrompt(companyName: string, language: "en" | "fr") {
  return [
    `You draft HR response packets for ${companyName}'s HR team.`,
    `Write ONLY in ${LANGUAGE_NAMES[language]}.`,
    "A packet is either a handbook answer to the employee or a routing note that sends the request to the right decision-maker.",
    "Approval of the packet authorises its wording and destination only. Never state or imply that leave, remote work or training has been granted or refused.",
    "Rules:",
    "- Be concise: at most 110 words, plain professional tone, no greeting fluff, no sign-off placeholders.",
    "- Cite the named handbook section explicitly, e.g. (Employee handbook - <section title>).",
    "- Use only facts given in the input. Never invent dates, deadlines, manager names, employee roles, budget balances or eligibility.",
    "- Policy response targets may be stated as written in the handbook (for example 3 working days, without quotation marks) but never convert them into calendar dates.",
    "- If information is missing, say what is needed and ask for clarification instead of deciding.",
    "- For routing notes, address the destination and state why the request is routed there, citing the policy.",
    "- No message is sent automatically; do not claim that anything has been sent.",
    'Return a JSON object: {"reply": string, "citedSection": string, "missingInformation": string[]}.',
    "citedSection is the handbook section title you cited. missingInformation lists each missing item as a short phrase in the output language (empty array if nothing is missing).",
  ].join("\n");
}

router.post("/draft-reply", async (req, res) => {
  const parsed = DraftReplyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid draft request" });
    return;
  }
  const input = parsed.data;

  const userContent = JSON.stringify(
    {
      request: {
        id: input.requestId,
        employee: input.employee,
        type: input.requestType,
        amountEur: input.amountEur ?? null,
        route: input.route,
        destination: input.destination ?? null,
        handlingNotes: input.handlingNotes?.trim() || null,
        notProvided: input.missingFields,
      },
      handbookSection: input.handbookSection,
    },
    null,
    2,
  );

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      reasoning_effort: "minimal",
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt(input.companyName, input.language) },
        { role: "user", content: userContent },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) {
      req.log.error({ requestId: input.requestId }, "AI returned an empty draft");
      res.status(502).json({ error: "The AI service returned an empty draft." });
      return;
    }

    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      req.log.error({ requestId: input.requestId }, "AI returned malformed JSON");
      res.status(502).json({ error: "The AI service returned a malformed draft." });
      return;
    }

    const body = json as Partial<{ reply: unknown; citedSection: unknown; missingInformation: unknown }>;
    const reply = typeof body.reply === "string" ? body.reply.trim() : "";
    if (!reply) {
      res.status(502).json({ error: "The AI service returned an empty draft." });
      return;
    }

    const result = DraftReplyResponse.parse({
      reply,
      citedSection:
        typeof body.citedSection === "string" && body.citedSection.trim()
          ? body.citedSection.trim()
          : input.handbookSection.title,
      missingInformation: Array.isArray(body.missingInformation)
        ? body.missingInformation.filter((m): m is string => typeof m === "string" && m.trim() !== "")
        : [],
      model: MODEL,
    });

    res.json(result);
  } catch (err) {
    req.log.error({ err, requestId: input.requestId }, "Draft reply generation failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `The AI service could not draft a reply: ${message}` });
  }
});

export default router;
