import { Router, type IRouter } from "express";
import {
  DraftGapResolutionBody,
  DraftGapResolutionResponse,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

// Fast small model so drafts return within ~2-4 seconds during live workshops.
const MODEL = "gpt-5.4-mini";
const REQUEST_TIMEOUT_MS = 30_000;

const LANGUAGE_NAMES: Record<"en" | "fr", string> = {
  en: "English",
  fr: "French (France)",
};

function buildPrompt(input: ReturnType<typeof DraftGapResolutionBody.parse>) {
  const roster = input.technicians
    .map(
      (t) => `- ${t.techId} ${t.name} — area: ${t.area} — skills: ${t.skills.join(", ")}`,
    )
    .join("\n");
  const ops =
    input.operationsContext && input.operationsContext.length > 0
      ? input.operationsContext.map((o) => `- ${o}`).join("\n")
      : "- none";

  const system = `You draft gap-resolution documents for ${input.companyName}, a facilities and field-services company.
A visit request could not be matched internally because no technician has the required skill in the request's area.
Write two texts, both entirely in ${LANGUAGE_NAMES[input.language]}:

1. "coverRequest": an internal cover request addressed to the Field Operations Lead for approval. State the visit, site, area, skill needed and preferred window; explain exactly why internal matching failed using the roster; propose the cover route (specialist subcontractor for skills nobody holds; for a skill that exists only outside the area, an area subcontractor or an explicitly named out-of-area technician, clearly flagged as cross-area and requiring approval); list what must be checked for feasibility (availability, duration, travel, cost). State that this is a proposal pending approval: nothing is booked or ordered.
2. "customerUpdate": a short, courteous message to the site contact acknowledging the request, saying specialist cover is being arranged for the preferred window, and that a confirmed time will follow. Do not promise a confirmed time or a named technician.

Hard rules:
- Never claim a visit, technician or subcontractor is confirmed or booked.
- Never silently widen the area: any technician outside the request's area may only be mentioned as an explicit cross-area option needing approval.
- Operations requests listed are reference context only; never present them as approved spend or funded cover.
- Do not invent subcontractor company names, prices, phone numbers or email addresses.
- Plain text only, no markdown headings or bold. Short paragraphs; simple "- " bullet lines are allowed. Cover request under 160 words, customer update under 90 words.
Respond with a JSON object: {"coverRequest": string, "customerUpdate": string}.`;

  const user = `Unmatched visit:
- Request: ${input.requestId}
- Site: ${input.site}
- Area: ${input.area}
- Skill needed: ${input.skillNeeded}
- Preferred window: ${input.preferredSlot}
- Currently proposed time: ${input.proposedTime ?? "not set (within window)"}
- Gap reason: ${input.gapReason}

Technician roster (tech id, name, area, skills):
${roster}

Operations requests (reference only, not approved spend):
${ops}

Maker notes: ${input.makerNotes?.trim() ? input.makerNotes : "none"}`;

  return { system, user };
}

router.post("/ai/gap-resolution", async (req, res): Promise<void> => {
  const parsed = DraftGapResolutionBody.safeParse(req.body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    res.status(400).json({
      error: `Invalid request: ${first ? `${first.path.join(".")} ${first.message}` : "malformed body"}`,
    });
    return;
  }

  const { system, user } = buildPrompt(parsed.data);

  let content: string | null | undefined;
  try {
    const completion = await openai.chat.completions.create(
      {
        model: MODEL,
        max_completion_tokens: 8192,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      },
      { timeout: REQUEST_TIMEOUT_MS },
    );
    content = completion.choices[0]?.message?.content;
  } catch (err) {
    req.log.error({ err }, "AI gap-resolution call failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `AI service error: ${message}` });
    return;
  }

  if (!content) {
    req.log.error("AI gap-resolution returned empty content");
    res.status(502).json({ error: "The AI service returned an empty response." });
    return;
  }

  let draft: { coverRequest?: unknown; customerUpdate?: unknown };
  try {
    draft = JSON.parse(content);
  } catch {
    req.log.error("AI gap-resolution returned invalid JSON");
    res.status(502).json({ error: "The AI service returned an unreadable response." });
    return;
  }

  if (
    typeof draft.coverRequest !== "string" ||
    typeof draft.customerUpdate !== "string" ||
    !draft.coverRequest.trim() ||
    !draft.customerUpdate.trim()
  ) {
    req.log.error("AI gap-resolution response missing fields");
    res.status(502).json({ error: "The AI service response was incomplete." });
    return;
  }

  res.json(
    DraftGapResolutionResponse.parse({
      coverRequest: draft.coverRequest.trim(),
      customerUpdate: draft.customerUpdate.trim(),
      model: MODEL,
      generatedAt: new Date().toISOString(),
    }),
  );
});

export default router;
