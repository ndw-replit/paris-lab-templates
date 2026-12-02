import { Router, type IRouter } from "express";
import { DraftAppSpecBody, DraftAppSpecResponse } from "@workspace/api-zod";

const router: IRouter = Router();

// Fast model for an interactive, click-to-draft feature.
const MODEL = "gpt-5.4-mini";
const TIMEOUT_MS = 45_000;

const LANGUAGE_NAMES = { en: "English", fr: "French" } as const;

const item = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string" },
    description: { type: "string" },
  },
  required: ["name", "description"],
} as const;

const draftSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    purpose: { type: "string" },
    pages: { type: "array", items: item },
    roles: { type: "array", items: item },
    dataFields: { type: "array", items: item },
    approvalStep: { type: "string" },
    retirementChecks: { type: "array", items: { type: "string" } },
  },
  required: ["purpose", "pages", "roles", "dataFields", "approvalStep", "retirementChecks"],
} as const;

type Item = { name: string; description: string };
const cleanItems = (xs: Item[]) =>
  xs
    .map((x) => ({ name: x.name.trim(), description: x.description.trim() }))
    .filter((x) => x.name.length > 0);

router.post("/ai/app-spec-draft", async (req, res) => {
  const parsed = DraftAppSpecBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid app spec input." });
    return;
  }
  const input = parsed.data;
  const languageName = LANGUAGE_NAMES[input.language];

  const systemPrompt = [
    `You are a senior product manager at ${input.companyName}, a facilities and field-services company. You turn a critical spreadsheet into a one-page specification for a small internal app called "${input.appName}" that will replace it.`,
    `Write ONLY in ${languageName}. Keep person names, spreadsheet names, tab names, column names, macro names and record IDs exactly as given.`,
    ...(input.language === "fr"
      ? [
          "Never leave English words in the French text except the names given. Use these French terms: owner = responsable, backup owner = responsable suppléant, spreadsheet = tableur, workbook = classeur, approval = approbation, go-live = mise en service.",
        ]
      : []),
    "Use only the facts provided. Never invent numbers, dates, people or incidents. Every page, role and data field must be traceable to the recorded tabs, columns, macros, usage or issues.",
    "purpose: 2-3 sentences: what the app does, who uses it, and which recorded risk it removes (single owner, macros, errors, hours of manual upkeep).",
    "pages: 3 to 5 pages; name = short page title, description = one sentence on what users do there. Replace each macro with an explicit feature.",
    "roles: 2 to 4 roles; name = role, description = what the role can do. Include the data owner and backup owner.",
    "dataFields: 5 to 10 fields derived from the recorded columns; name = field name, description = type and validation rule in a few words.",
    "approvalStep: one or two sentences on who approves what inside the app, with segregation of duties (the person who enters a record cannot approve it).",
    "retirementChecks: 3 to 5 concrete checks to pass before the spreadsheet is retired (data migrated and reconciled, parallel run, backup owner trained, each recorded issue prevented, read-only archive).",
    "Plain text only, no markdown, no emojis.",
  ].join("\n");

  if (!process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || !process.env.AI_INTEGRATIONS_OPENAI_API_KEY) {
    res.status(503).json({ error: "The AI service is not configured on this server, so the app spec cannot be drafted." });
    return;
  }

  try {
    // Loaded lazily: the client throws at import time when the AI integration is not provisioned.
    const { openai } = await import("@workspace/integrations-openai-ai-server");
    const completion = await openai.chat.completions.create(
      {
        model: MODEL,
        max_completion_tokens: 8192,
        reasoning_effort: "low",
        response_format: {
          type: "json_schema",
          json_schema: { name: "app_spec_draft", strict: true, schema: draftSchema },
        },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify({ appName: input.appName, spreadsheet: input.spreadsheet }) },
        ],
      },
      { timeout: TIMEOUT_MS, maxRetries: 1 },
    );

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      req.log.error({ completion }, "AI returned an empty app spec");
      res.status(502).json({ error: "The AI service returned an empty app spec." });
      return;
    }

    const raw = JSON.parse(content) as {
      purpose: string;
      pages: Item[];
      roles: Item[];
      dataFields: Item[];
      approvalStep: string;
      retirementChecks: string[];
    };

    const pages = cleanItems(raw.pages).slice(0, 5);
    if (!raw.purpose.trim() || pages.length < 3) {
      res.status(502).json({ error: "The AI service returned an incomplete app spec." });
      return;
    }

    const data = DraftAppSpecResponse.parse({
      language: input.language,
      purpose: raw.purpose.trim(),
      pages,
      roles: cleanItems(raw.roles),
      dataFields: cleanItems(raw.dataFields),
      approvalStep: raw.approvalStep.trim(),
      retirementChecks: raw.retirementChecks.map((c) => c.trim()).filter(Boolean),
      model: MODEL,
      generatedAt: new Date().toISOString(),
    });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "App spec draft failed");
    const message =
      err instanceof Error && err.message
        ? `The AI service could not draft the app spec: ${err.message}`
        : "The AI service could not draft the app spec.";
    res.status(502).json({ error: message });
  }
});

export default router;
