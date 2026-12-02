import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { DraftAssessmentBody } from "@workspace/api-zod";
import { z } from "zod";

/**
 * AI route: "Assess application".
 *
 * The model only WRITES explanations. Every pass/fail result is computed here
 * deterministically from the application's evidence, so the AI can never change
 * whether a must-have is met. Only evidence fields are sent to the model: no
 * name, age, gender, nationality or any other personal attribute.
 */

const MODEL = "gpt-5-mini";

type Body = z.infer<typeof DraftAssessmentBody>;
type CriterionKey =
  | "years_hvac"
  | "f_gas_cat1"
  | "licence_b"
  | "br_clearance"
  | "english"
  | "location";
type CriterionResult = "pass" | "fail" | "not_provided" | "info";

interface DeterministicCriterion {
  criterion: CriterionKey;
  mustHave: boolean;
  result: CriterionResult;
  evidence: string;
  rule: string;
}

function deterministicChecks(app: Body["application"]): DeterministicCriterion[] {
  const english = app.english?.trim() ? app.english.trim() : null;
  return [
    {
      criterion: "years_hvac",
      mustHave: true,
      result: app.yearsHvac >= 3 ? "pass" : "fail",
      evidence: `${app.yearsHvac} years of commercial HVAC`,
      rule: "Must have: 3+ years of commercial HVAC",
    },
    {
      criterion: "f_gas_cat1",
      mustHave: true,
      result: app.fGasCat1 ? "pass" : "fail",
      evidence: app.fGasCat1 ? "F-gas category 1: yes" : "F-gas category 1: no",
      rule: "Must have: F-gas certificate category 1",
    },
    {
      criterion: "licence_b",
      mustHave: true,
      result: app.licenceB ? "pass" : "fail",
      evidence: app.licenceB ? "Driving licence B: yes" : "Driving licence B: no",
      rule: "Must have: driving licence B",
    },
    {
      criterion: "br_clearance",
      mustHave: false,
      result: app.brClearance ? "pass" : "fail",
      evidence: app.brClearance
        ? "Electrical clearance (habilitation BR): yes"
        : "Electrical clearance (habilitation BR): no",
      rule: "Nice to have: electrical clearance (habilitation BR)",
    },
    {
      criterion: "english",
      mustHave: false,
      result: english ? "info" : "not_provided",
      evidence: english ? `English: ${english}` : "English: not provided in the application",
      rule: "Nice to have: English. If not provided, it is unknown, not absent, and must not count against the candidate.",
    },
    {
      criterion: "location",
      mustHave: false,
      result: "info",
      evidence: `Location: ${app.location}`,
      rule: "Context only, not a must-have: the role is based in Lyon with a call-out rota.",
    },
  ];
}

const ModelOutput = z.object({
  criteria: z.array(
    z.object({
      criterion: z.string(),
      explanation: z.string(),
    }),
  ),
  summary: z.string(),
});

const router: IRouter = Router();

router.post("/assessments/draft", async (req, res) => {
  const parsed = DraftAssessmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid assessment request." });
    return;
  }
  const body = parsed.data;
  const checks = deterministicChecks(body.application);
  const mustHavesMet = checks
    .filter((c) => c.mustHave)
    .every((c) => c.result === "pass");

  const languageName = body.language === "fr" ? "French" : "English";

  const system = [
    "You are an HR screening assistant drafting an evidence-based assessment of one job application for a recruiter, who will edit it before submission.",
    `Write every explanation and the summary in ${languageName}. Use a concise, factual, professional tone.`,
    "Base every statement ONLY on the evidence provided and the published criteria. Never invent facts.",
    "The pass/fail result of each criterion is already decided by deterministic rules and is given to you. Do not contradict it; explain it with reference to the evidence.",
    "Never use or infer age, gender, nationality, ethnicity, health, family situation, personality or any other personal trait. They are never scoring inputs.",
    "English evidence that is not provided is unknown, not absent: say it was not provided and that it is not scored against the candidate.",
    "Location is context only and is not a must-have; do not penalise it.",
    "Do not recommend contacting or rejecting the candidate; the decision belongs to humans.",
    "Refer to 'the application' or 'the candidate' without gendered pronouns (in French prefer 'la candidature'). Do not repeat the raw result codes (pass, fail, not_provided, info) in the text; express the outcome in natural language. Translate criterion names naturally into the output language, but keep place names exactly as given.",
    'Respond with JSON only, shaped exactly as: {"criteria":[{"criterion":"<key>","explanation":"<1-2 sentences>"}],"summary":"<2-3 sentences overall assessment>"}. Include one entry for each criterion key provided.',
  ].join("\n");

  const user = JSON.stringify(
    {
      job: { title: body.jobTitle, description: body.jobDescription },
      applicationId: body.application.applicationId,
      mustHavesMet,
      criteria: checks.map((c) => ({
        criterion: c.criterion,
        mustHave: c.mustHave,
        rule: c.rule,
        evidence: c.evidence,
        result: c.result,
      })),
      evidenceNotes: body.evidenceNotes ?? [],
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
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error("The AI model returned an empty response.");
    }
    const output = ModelOutput.parse(JSON.parse(content));
    const byKey = new Map(
      output.criteria.map((c) => [c.criterion, c.explanation.trim()]),
    );

    const missing = checks.filter((c) => !byKey.get(c.criterion));
    if (missing.length > 0) {
      throw new Error(
        `The AI model did not explain: ${missing.map((m) => m.criterion).join(", ")}.`,
      );
    }

    res.json({
      applicationId: body.application.applicationId,
      language: body.language,
      criteria: checks.map((c) => ({
        criterion: c.criterion,
        mustHave: c.mustHave,
        result: c.result,
        explanation: byKey.get(c.criterion) as string,
      })),
      mustHavesMet,
      summary: output.summary.trim(),
      model: MODEL,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "AI assessment draft failed");
    const message =
      err instanceof Error ? err.message : "The AI assessment could not be generated.";
    res.status(502).json({ error: message });
  }
});

export default router;
