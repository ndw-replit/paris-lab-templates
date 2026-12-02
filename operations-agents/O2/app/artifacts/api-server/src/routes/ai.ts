import { Router, type IRouter } from "express";
import { SuggestFixBody, SuggestFixResponse } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

// Fast model for interactive drafting; the response must come back within seconds.
const MODEL = "gpt-5.4-mini";
const TIMEOUT_MS = 30_000;

const LANGUAGE_NAMES: Record<"en" | "fr", string> = {
  en: "English",
  fr: "French",
};

function buildSystemPrompt(language: "en" | "fr"): string {
  return [
    "You are a senior field-service dispatcher for a facilities company.",
    "You draft a fix for ONE scheduled job that fails scheduling checks (area, skill, vehicle, overlap).",
    "Rules:",
    "- Only propose resources that appear in the provided crews list or externalOptions list, referenced by their exact id.",
    "- A roster crew resolves the job only if its area and skill both match the job, it has a vehicle, and none of its busySlots overlap the job's time window.",
    "- External crew options (for example a subcontractor) supply their own vehicle unless their label says otherwise.",
    "- Never claim an external option is available. If you rely on one, list it in dependencies with the condition that must be confirmed.",
    "- An external option counts as a valid fix once its condition is confirmed: if one would resolve every failed check, propose it (with its dependency) rather than reporting that no fix exists.",
    "- Only if neither roster crews nor external options can resolve every failed check, say so plainly in the explanation and list what is still needed in dependencies.",
    "- proposedCrewId: crew id or external crew option id, or null to keep the current crew.",
    "- proposedVehicleId: vehicle id from a crew or an external vehicle option id, or null to keep the current vehicle.",
    "- resolution: one short sentence (max 20 words).",
    "- explanation: 2 to 4 short sentences referencing the failed checks and why the proposal addresses them.",
    "- dependencies: short strings, one per unconfirmed resource or verification step. Empty array if none.",
    `- Write resolution, explanation and dependencies entirely in ${LANGUAGE_NAMES[language]}, translating domain words naturally (the JSON field names are English but your prose must not mix languages). Keep ids, crew names, vehicle ids and place names exactly as given.`,
    "- Refer to times as HH:mm and do not repeat ISO dates.",
    'Respond with a single JSON object: {"resolution": string, "proposedCrewId": string|null, "proposedVehicleId": string|null, "explanation": string, "dependencies": string[]}',
  ].join("\n");
}

router.post("/ai/suggest-fix", async (req, res) => {
  const parsed = SuggestFixBody.safeParse(req.body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    res.status(400).json({
      error: `Invalid request: ${first ? `${first.path.join(".")} ${first.message}` : "malformed body"}`,
    });
    return;
  }
  const input = parsed.data;

  const crewIds = new Set(input.crews.map((c) => c.id));
  const vehicleIds = new Set(
    input.crews.map((c) => c.vehicleId).filter((v): v is string => !!v),
  );
  const externalById = new Map(input.externalOptions.map((o) => [o.id, o]));
  for (const o of input.externalOptions) {
    if (o.kind === "crew") crewIds.add(o.id);
    else vehicleIds.add(o.id);
  }

  let content: string | null | undefined;
  try {
    const completion = await openai.chat.completions.create(
      {
        model: MODEL,
        max_completion_tokens: 8192,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: buildSystemPrompt(input.language) },
          {
            role: "user",
            content: JSON.stringify({
              job: input.job,
              failedChecks: input.failedChecks,
              // The job being fixed must never count as an overlap with itself.
              crews: input.crews.map((c) => ({
                ...c,
                busySlots: c.busySlots.filter((s) => !s.includes(input.job.id)),
              })),
              externalOptions: input.externalOptions,
            }),
          },
        ],
      },
      { timeout: TIMEOUT_MS },
    );
    content = completion.choices[0]?.message?.content;
  } catch (err) {
    req.log.error({ err }, "AI suggest-fix call failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `AI service error: ${message}` });
    return;
  }

  if (!content) {
    res.status(502).json({ error: "AI service returned an empty response" });
    return;
  }

  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(content) as Record<string, unknown>;
  } catch {
    req.log.error({ content }, "AI suggest-fix returned non-JSON");
    res.status(502).json({ error: "AI service returned an unreadable response" });
    return;
  }

  const asId = (v: unknown, allowed: Set<string>): string | null =>
    typeof v === "string" && allowed.has(v) ? v : null;

  const resolution = typeof raw["resolution"] === "string" ? raw["resolution"].trim() : "";
  const explanation = typeof raw["explanation"] === "string" ? raw["explanation"].trim() : "";
  if (!resolution || !explanation) {
    res.status(502).json({ error: "AI service returned an incomplete draft" });
    return;
  }

  const proposedCrewId = asId(raw["proposedCrewId"], crewIds);
  const proposedVehicleId = asId(raw["proposedVehicleId"], vehicleIds);
  const dependencies = Array.isArray(raw["dependencies"])
    ? raw["dependencies"].filter((d): d is string => typeof d === "string" && d.trim() !== "").map((d) => d.trim())
    : [];

  // Unavailable resources must always remain explicit dependencies.
  for (const id of [proposedCrewId, proposedVehicleId]) {
    const option = id ? externalById.get(id) : undefined;
    if (option && !dependencies.some((d) => d.includes(option.id))) {
      dependencies.push(`${option.id}: ${option.condition}`);
    }
  }

  const result = SuggestFixResponse.parse({
    resolution,
    proposedCrewId,
    proposedVehicleId,
    explanation,
    dependencies,
    model: MODEL,
  });
  res.json(result);
});

export default router;
