import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  DraftRenewalBriefBody,
  DraftRenewalBriefResponse,
} from "@workspace/api-zod";

/**
 * The app's only server route: drafts a short manager briefing for one
 * expiring certification and its proposed renewal booking, via Replit AI
 * Integrations (no API key). Fails loudly — never returns canned text.
 */

const router: IRouter = Router();

// Fast, low-cost model; briefs must come back within a few seconds.
const MODEL = "gpt-5.4-mini";

function buildPrompt(input: DraftRenewalBriefBodyType): string {
  const lines = [
    `Company: ${input.companyName}`,
    `Today (as-of date): ${input.asOfDate}`,
    `Employee: ${input.employee}`,
    `Course: ${input.course}`,
    `Completed: ${input.completedDate}`,
    `Expires: ${input.expiryDate} (${input.daysRemaining} days remaining)`,
    `Proposed course date: ${input.proposedDate ?? "not set"}`,
    `Training provider: ${input.provider ?? "not set"}`,
    `Planning owner: ${input.planningOwner ?? "Unassigned"}`,
    `Coordinator notes: ${input.notes?.trim() ? input.notes.trim() : "none"}`,
    `Requirement policy: ${input.requirementSummary ?? "not provided"}`,
    `Technician link: ${input.technicianLinkStatus ?? "not provided"}`,
    `Missing evidence or information:`,
    ...(input.missingEvidence.length
      ? input.missingEvidence.map((m) => `- ${m}`)
      : ["- none identified"]),
  ];
  return lines.join("\n");
}

type DraftRenewalBriefBodyType = ReturnType<typeof DraftRenewalBriefBody.parse>;

router.post("/ai/renewal-brief", async (req, res): Promise<void> => {
  const parsed = DraftRenewalBriefBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const input = parsed.data;
  const language = input.language === "fr" ? "French" : "English";

  const system = [
    `You write short renewal briefings for line managers at ${input.companyName}, a facilities and field-services company.`,
    `Write entirely in ${language}.`,
    "Use only the facts provided. Never invent names, dates, providers, duties, technician links or coverage.",
    "If the employee has no linked technician record, say coverage cannot be confirmed; never call them compliant or covered.",
    "If the proposed date is after the expiry date, flag the lapse clearly. If no date is set, say a booking is still needed before expiry.",
    "Approval of a renewal plan only permits arranging a booking; it does not mean the course is completed.",
    `Write dates in long form in ${language} (for example "5 December 2026" or "5 décembre 2026"). Keep people, course and provider names exactly as given.`,
    "Format: a one-line headline, then 3 to 5 concise bullet points (situation, proposed booking, missing evidence, next action for the manager). Plain text with '-' bullets, no markdown headings, under 140 words.",
  ].join(" ");

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      max_completion_tokens: 8192,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: system },
        { role: "user", content: buildPrompt(input) },
      ],
    });
    const brief = completion.choices[0]?.message?.content?.trim();
    if (!brief) {
      req.log.error({ model: MODEL }, "AI returned an empty brief");
      res.status(502).json({ error: "The AI service returned an empty response." });
      return;
    }
    res.json(
      DraftRenewalBriefResponse.parse({
        brief,
        model: MODEL,
        generatedAt: new Date().toISOString(),
      }),
    );
  } catch (err) {
    req.log.error({ err }, "AI renewal brief failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `The AI service could not draft the brief: ${message}` });
  }
});

export default router;
