import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  DraftReconciliationNoteBody,
  DraftReconciliationNoteResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// Fast, low-latency model for one-click drafting of reconciliation notes.
const RECONCILIATION_MODEL = "gpt-5.4-mini";

const LANGUAGE_NAMES = { en: "English", fr: "French" } as const;

function buildSystemPrompt(
  companyName: string,
  language: "en" | "fr",
): string {
  return [
    `You are a senior financial controller at ${companyName}, a facilities and field-services company.`,
    `You draft the reconciliation note attached to a monthly job-cost pack for one site, before it is submitted to the CFO for approval.`,
    `The note compares the new costing system (total = hours x labour rate + parts + travel) with the totals from the legacy job-costing workbook.`,
    ``,
    `Write the note in ${LANGUAGE_NAMES[language]} only.`,
    `Rules:`,
    `- Plain text only. No markdown headings, no bold, no tables. Short paragraphs and "- " bullets are fine.`,
    `- 80 to 180 words.`,
    `- Start with one sentence stating the site, the period, the number of jobs, the system total and the workbook total, and whether the pack is within the tolerance.`,
    `- Then cover every job whose difference is not zero: job ID, difference in EUR and %, and the most likely cause based only on the inputs and rate versions provided (for example a workbook using a rate version that is not effective for the period, a parts or travel line counted twice, or rounding). If an existing explanation is provided, use it. If the cause cannot be determined from the data, say it must be confirmed with the site rather than inventing one.`,
    `- Mention the labour rate version(s) applied, with effective date.`,
    `- If the period is month-to-date, state that the figures are month-to-date and that a full closed month is required before retirement approval of the workbook.`,
    `- Use EUR amounts exactly as given. Do not invent jobs, people, figures or dates.`,
  ].join("\n");
}

router.post("/ai/reconciliation-note", async (req, res) => {
  const parsed = DraftReconciliationNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid reconciliation note request." });
    return;
  }
  const input = parsed.data;

  const context = {
    site: input.site,
    period: input.period,
    isMonthToDate: input.isMonthToDate ?? false,
    tolerancePct: input.tolerancePct,
    totals: {
      jobs: input.jobs.length,
      systemTotalEur: input.jobs.reduce((s, j) => s + j.totalEur, 0),
      workbookTotalEur: input.jobs.reduce((s, j) => s + j.workbookTotalEur, 0),
    },
    jobs: input.jobs,
    rateVersions: input.rates,
  };

  try {
    const completion = await openai.chat.completions.create({
      model: RECONCILIATION_MODEL,
      max_completion_tokens: 8192,
      reasoning_effort: "low",
      messages: [
        {
          role: "system",
          content: buildSystemPrompt(input.companyName, input.language),
        },
        {
          role: "user",
          content: `Draft the reconciliation note for this cost pack.\n\n${JSON.stringify(context, null, 2)}`,
        },
      ],
    });

    const note = completion.choices[0]?.message?.content?.trim();
    if (!note) {
      req.log.error("Reconciliation note model returned no content");
      res.status(502).json({ error: "The AI model returned an empty response." });
      return;
    }

    const body = DraftReconciliationNoteResponse.parse({
      note,
      language: input.language,
      model: RECONCILIATION_MODEL,
      generatedAt: new Date(),
    });
    res.json(body);
  } catch (err) {
    req.log.error({ err }, "Reconciliation note drafting failed");
    const message =
      err instanceof Error ? err.message : "The AI model call failed.";
    res.status(502).json({ error: `AI drafting failed: ${message}` });
  }
});

export default router;
