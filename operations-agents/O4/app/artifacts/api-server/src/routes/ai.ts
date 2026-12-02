import { Router, type IRouter } from "express";
import { z } from "zod/v4";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  DraftServicePlanBody,
  DraftServicePlanResponse,
} from "@workspace/api-zod";

/**
 * POST /api/ai/service-plan
 * Drafts site-grouped service bookings for selected overdue assets using a
 * fast model through Replit AI Integrations. The output is a draft for the
 * planner to edit: it never confirms bookings or marks services done.
 * On any failure it returns an error; it never substitutes canned text.
 */
const router: IRouter = Router();

const MODEL = "gpt-5.4-mini";

/** What we ask the model to return (server adds model/generatedAt/language). */
const ModelOutput = z.object({
  summary: z.string().min(1),
  groups: z
    .array(
      z.object({
        site: z.string().min(1),
        priorityNote: z.string().min(1),
        bookings: z
          .array(
            z.object({
              assetId: z.string().min(1),
              priority: z.enum(["P1", "P2", "P3"]),
              scope: z.string().min(1),
              suggestedTechnician: z.string().min(1),
              suggestedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
              rationale: z.string().min(1),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

function buildPrompt(body: z.infer<typeof DraftServicePlanBody>) {
  const languageName = body.language === "fr" ? "French" : "English";
  const system = [
    `You are a maintenance planning assistant for ${body.companyName}, a facilities and field-services company.`,
    `You draft service bookings for overdue plant equipment. A human planner reviews and edits everything you write.`,
    `Write ALL natural-language text (summary, priorityNote, scope, rationale) in ${languageName}.`,
    `Keep asset IDs, site names and technician names exactly as given. Refer to equipment types in ${languageName} in your text.`,
    `Rules:`,
    `- Today is ${body.today}. Propose visit dates on working days (Monday to Friday) after today, within the next 15 working days. Most overdue and safety-critical assets go first.`,
    `- Group bookings by site, one group per site that has selected assets, and include every selected asset exactly once.`,
    `- Priority: P1 = safety-critical (generators, lifts) or more than 14 days overdue; P2 = high criticality; P3 = otherwise.`,
    `- Suggest one technician per booking from the provided list only. Match the work: electrical work (generators, fire panels) suits the electrical technician; mechanical work (boilers, chillers, air handlers) suits the maintenance technician. Lifts are mechanical with electrical safety circuits; choose the best fit.`,
    `- scope: one or two concise sentences describing the service tasks appropriate for the equipment type.`,
    `- rationale: one short sentence explaining the priority and date.`,
    `- priorityNote: one or two sentences per site on sequencing and access constraints worth confirming.`,
    `- summary: two or three sentences. State that technician availability and scope need planner confirmation. Do not claim any booking is confirmed or any service is completed.`,
    `Respond with a single JSON object only, matching this shape:`,
    `{"summary": string, "groups": [{"site": string, "priorityNote": string, "bookings": [{"assetId": string, "priority": "P1"|"P2"|"P3", "scope": string, "suggestedTechnician": string, "suggestedDate": "YYYY-MM-DD", "rationale": string}]}]}`,
  ].join("\n");

  const user = JSON.stringify(
    {
      today: body.today,
      technicians: body.technicians,
      overdueAssets: body.assets,
    },
    null,
    2,
  );
  return { system, user };
}

router.post("/ai/service-plan", async (req, res) => {
  const parsed = DraftServicePlanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request: select at least one asset and include technicians." });
    return;
  }
  const body = parsed.data;
  const { system, user } = buildPrompt(body);

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      reasoning_effort: "low",
      max_completion_tokens: 6000,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      req.log.error({ finishReason: completion.choices[0]?.finish_reason }, "AI returned no content");
      res.status(502).json({ error: "The AI service returned an empty response. Please retry." });
      return;
    }

    let json: unknown;
    try {
      json = JSON.parse(content);
    } catch {
      req.log.error("AI returned invalid JSON");
      res.status(502).json({ error: "The AI service returned an unreadable response. Please retry." });
      return;
    }

    const output = ModelOutput.safeParse(json);
    if (!output.success) {
      req.log.error({ issues: output.error.issues.slice(0, 5) }, "AI output failed validation");
      res.status(502).json({ error: "The AI response did not match the expected plan format. Please retry." });
      return;
    }

    // Keep only the assets that were actually requested.
    const requested = new Set(body.assets.map((a) => a.assetId));
    const groups = output.data.groups
      .map((g) => ({ ...g, bookings: g.bookings.filter((b) => requested.has(b.assetId)) }))
      .filter((g) => g.bookings.length > 0);
    if (groups.length === 0) {
      res.status(502).json({ error: "The AI response did not include any of the selected assets. Please retry." });
      return;
    }

    const result = DraftServicePlanResponse.parse({
      summary: output.data.summary,
      groups,
      model: completion.model || MODEL,
      generatedAt: new Date().toISOString(),
      language: body.language,
    });
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "AI service-plan request failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `The AI service could not draft the plan: ${message}` });
  }
});

export default router;
