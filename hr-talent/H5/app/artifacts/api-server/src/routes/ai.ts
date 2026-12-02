import { Router, type IRouter } from "express";
import { DraftLeadershipSummaryBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

// Fast model for interactive drafting; the summary must come back within seconds.
const MODEL = "gpt-5.4-mini";

type Snapshot = {
  site: string;
  month: string;
  plannedHeadcount: number;
  actualHeadcount: number;
  hires: number;
  leavers: number;
};

function pct(gap: number, planned: number): string {
  if (planned === 0) return "n/a";
  return `${((gap / planned) * 100).toFixed(1)}%`;
}

function isStrictlyRising(values: number[]): boolean {
  if (values.length < 3) return false;
  const last = values.slice(-3);
  return last[0] < last[1] && last[1] < last[2];
}

/**
 * Pre-computes the facts the summary must cite so the model never does the
 * arithmetic itself. Reported actuals are used exactly as given: they are
 * point-in-time snapshots and are never rebuilt from hires minus leavers.
 */
function buildFacts(snapshots: Snapshot[], month: string): string {
  const sites = [...new Set(snapshots.map((s) => s.site))];
  const months = [...new Set(snapshots.map((s) => s.month))]
    .filter((m) => m <= month)
    .sort();
  const lines: string[] = [];

  for (const site of sites) {
    const rows = snapshots
      .filter((s) => s.site === site && s.month <= month)
      .sort((a, b) => a.month.localeCompare(b.month));
    const current = rows.find((r) => r.month === month);
    if (!current) continue;
    const gap = current.actualHeadcount - current.plannedHeadcount;
    const leaverSeries = rows.map((r) => r.leavers);
    lines.push(
      `- ${site} (${month}): planned ${current.plannedHeadcount}, reported actual ${current.actualHeadcount}, gap ${gap} (${pct(gap, current.plannedHeadcount)}), ${gap < 0 ? "BELOW PLAN" : "on or above plan"}; hires ${current.hires}, leavers ${current.leavers}; leavers by month ${rows
        .map((r) => `${r.month}: ${r.leavers}`)
        .join(", ")}; rising leaver trend (strictly rising over last three observations): ${
        leaverSeries.length < 3 ? "insufficient history" : isStrictlyRising(leaverSeries) ? "YES" : "no"
      }`,
    );
  }

  if (sites.length > 1) {
    const totalsByMonth = months.map((m) => {
      const rows = snapshots.filter((s) => s.month === m);
      return {
        month: m,
        planned: rows.reduce((a, r) => a + r.plannedHeadcount, 0),
        actual: rows.reduce((a, r) => a + r.actualHeadcount, 0),
        hires: rows.reduce((a, r) => a + r.hires, 0),
        leavers: rows.reduce((a, r) => a + r.leavers, 0),
      };
    });
    const cur = totalsByMonth.find((t) => t.month === month);
    if (cur) {
      const gap = cur.actual - cur.planned;
      lines.push(
        `- ALL SITES TOTAL (${month}): planned ${cur.planned}, reported actual ${cur.actual}, gap ${gap} (${pct(gap, cur.planned)}); hires ${cur.hires}, leavers ${cur.leavers}; total leavers by month ${totalsByMonth
          .map((t) => `${t.month}: ${t.leavers}`)
          .join(", ")}; rising: ${isStrictlyRising(totalsByMonth.map((t) => t.leavers)) ? "YES" : "no"}`,
      );
    }
  }

  return lines.join("\n");
}

router.post("/ai/leadership-summary", async (req, res) => {
  const parsed = DraftLeadershipSummaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request: " + parsed.error.message });
    return;
  }
  const body = parsed.data;
  if (body.snapshots.length === 0) {
    res.status(400).json({ error: "No reported snapshots were provided for this scope." });
    return;
  }

  const isFr = body.language === "fr";
  const facts = buildFacts(body.snapshots, body.month);
  const scenario = body.scenario ?? null;
  const scenarioBlock = scenario
    ? `Scenario "${scenario.name}" for ${scenario.site} (a FORECAST, not reported data): opening actual ${scenario.openingActual} at ${scenario.openingMonth}, +${scenario.monthlyHires} hires and -${scenario.monthlyLeavers} leavers per month, horizon ${scenario.horizonMonths} months, threshold ${scenario.threshold}. Projected closing headcount: ${scenario.projections
        .map((p) => `${p.month}: ${p.closingHeadcount}`)
        .join(", ")}. First month below threshold: ${scenario.firstMonthBelowThreshold ?? "none within horizon"}.`
    : "No scenario selected.";

  const sectionLabels = isFr
    ? {
        reported: "Données déclarées (instantanés Workday)",
        forecast: "Prévision (scénario, non déclarée)",
        actions: "Actions recommandées",
      }
    : {
        reported: "Reported data (Workday snapshots)",
        forecast: "Forecast (scenario, not reported data)",
        actions: "Recommended actions",
      };

  const system = [
    `You draft monthly workforce leadership summaries for the executive team of ${body.companyName}, a facilities and field-services company.`,
    isFr
      ? "Write entirely in French (professional business French)."
      : "Write entirely in British English.",
    "Rules:",
    "- Never name or identify individual employees.",
    "- Use only the figures provided. Do not invent numbers. Do not recompute headcount from hires minus leavers: reported actuals are point-in-time snapshots.",
    "- Cite the headcount gap versus plan (absolute and %) and the leaver trend for the scope.",
    "- Clearly separate reported data from forecasts. Forecast figures must only appear in the forecast section and be described as projections.",
    "- Be concise: 120 to 200 words. Plain text, no markdown headings, no bold, no emojis.",
    `- Structure: one headline sentence; then a line "${sectionLabels.reported}:" followed by 2-3 bullet lines starting with "- "; then a line "${sectionLabels.forecast}:" followed by 1-2 bullet lines (or one line saying no scenario was included); then a line "${sectionLabels.actions}:" followed by 2 bullet lines.`,
  ].join("\n");

  const user = [
    `Scope: ${body.scope}. Reporting month: ${body.month}.`,
    "Reported facts (from Workday headcount snapshots):",
    facts,
    "",
    scenarioBlock,
  ].join("\n");

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      max_completion_tokens: 8192,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    });
    const text = completion.choices[0]?.message?.content?.trim();
    if (!text) {
      req.log.error({ completionId: completion.id }, "AI returned an empty summary");
      res.status(502).json({ error: "The AI service returned an empty response." });
      return;
    }
    res.json({ text, model: MODEL, generatedAt: new Date().toISOString() });
  } catch (err) {
    req.log.error({ err }, "AI leadership summary draft failed");
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: `The AI service could not draft the summary: ${message}` });
  }
});

export default router;
