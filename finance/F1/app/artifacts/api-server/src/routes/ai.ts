import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  DraftCommentaryBody,
  DraftCommentaryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// Fast, low-latency model for short commentary drafts.
const COMMENTARY_MODEL = "gpt-5.4-mini";

const LANGUAGE_NAMES: Record<"en" | "fr", string> = {
  en: "English",
  fr: "French",
};

function formatSigned(value: number, digits = 0): string {
  const fixed = value.toFixed(digits);
  return value > 0 ? `+${fixed}` : fixed;
}

router.post("/ai/commentary-draft", async (req, res) => {
  const parsed = DraftCommentaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid commentary request." });
    return;
  }
  const input = parsed.data;
  const languageName = LANGUAGE_NAMES[input.language];

  const lines: string[] = [];
  lines.push(`Company: ${input.companyName ?? "the company"}`);
  lines.push(`Cost centre: ${input.costCentre} (owner: ${input.ownerName})`);
  lines.push(
    `Month ${input.month}: budget EUR ${input.budgetEurK}k, actual EUR ${input.actualEurK}k, variance ${formatSigned(input.varianceEurK)} EUR k (${formatSigned(input.variancePct, 1)}%).`,
  );
  if (input.trend && input.trend.length > 0) {
    lines.push("Monthly trend (EUR k):");
    for (const t of input.trend) {
      lines.push(
        `- ${t.month}: budget ${t.budgetEurK}, actual ${t.actualEurK}, variance ${formatSigned(t.variancePct, 1)}%`,
      );
    }
  }
  if (input.ownerEmail) {
    lines.push(
      `Owner email (${input.ownerEmail.date}, from ${input.ownerEmail.from}, subject "${input.ownerEmail.subject}"): ${input.ownerEmail.body}`,
    );
  } else {
    lines.push("Owner email: none received.");
  }
  if (input.ticketTrend && input.ticketTrend.length > 0) {
    lines.push(
      "Service tickets by month (emergency call-outs / planned maintenance / repair requests):",
    );
    for (const t of input.ticketTrend) {
      lines.push(
        `- ${t.month}: ${t.emergencyCallOuts} / ${t.plannedMaintenance} / ${t.repairRequests}`,
      );
    }
  }

  const systemPrompt = [
    "You are an FP&A analyst writing month-end variance commentary for the CFO.",
    `Write in ${languageName} only.`,
    "Write exactly two or three sentences, plain text, no bullet points, no headings, no quotation marks around the answer.",
    "State the variance in EUR k and percent, explain the main drivers using only the facts provided, quantify drivers where the facts give amounts, and say whether the overspend is one-off or expected to continue.",
    "Do not invent numbers, people or causes that are not in the facts. Use the euro sign with k for thousands (for example €140k).",
  ].join(" ");

  try {
    const completion = await openai.chat.completions.create({
      model: COMMENTARY_MODEL,
      max_completion_tokens: 8192,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: lines.join("\n") },
      ],
    });
    const text = completion.choices[0]?.message?.content?.trim() ?? "";
    if (!text) {
      req.log.error({ model: COMMENTARY_MODEL }, "AI returned an empty draft");
      res
        .status(502)
        .json({ error: "The AI service returned an empty draft. Please retry." });
      return;
    }
    const data = DraftCommentaryResponse.parse({
      text,
      model: COMMENTARY_MODEL,
      language: input.language,
    });
    res.json(data);
  } catch (err) {
    req.log.error({ err }, "AI commentary draft failed");
    const message =
      err instanceof Error ? err.message : "Unknown error from the AI service.";
    res
      .status(502)
      .json({ error: `The AI service could not draft the commentary: ${message}` });
  }
});

export default router;
