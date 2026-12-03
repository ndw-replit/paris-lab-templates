import { optimise, OPTION_CODES, type LeadershipSummaryRequest } from "@workspace/api-zod";

export const RECOMMENDATION_MODEL = "gpt-5.4-mini";
export class RecommendationError extends Error {
  constructor(public readonly kind: "input" | "output", message: string) { super(message); }
}

/** The route and one-off checks use this same server-computed brief. */
export function buildRecommendationBrief(body: LeadershipSummaryRequest) {
  const fr = body.language === "fr";
  let result;
  try { result = optimise(body.need, body.rates, body.inputs); }
  catch { throw new RecommendationError("input", "Invalid rates or assignment inputs."); }
  if (!result.feasible) throw new RecommendationError("input", "No mix meets these limits.");
  const locale = fr ? "fr-FR" : "en-US";
  const number = (n: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }).format(n);
  const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
  const plural = (n: number, one: string, other: string) => `${number(n)} ${new Intl.PluralRules(locale).select(n) === "one" ? one : other}`;
  const seats = (n: number) => plural(n, fr ? "poste" : "seat", fr ? "postes" : "seats");
  const localSeats = (n: number) => plural(n, fr ? "poste local" : "local seat", fr ? "postes locaux" : "local seats");
  const months = (n: number) => plural(n, fr ? "mois" : "month", fr ? "mois" : "months");
  const optionNames = fr
    ? { hire: ["recrue locale", "recrues locales"], train: ["salarié en formation", "salariés en formation"], redeploy: ["salarié redéployé", "salariés redéployés"], contractor: ["prestataire", "prestataires"] }
    : { hire: ["local hire", "local hires"], train: ["employee in training", "employees in training"], redeploy: ["redeployed employee", "redeployed employees"], contractor: ["contractor", "contractors"] };
  const selectedOptions = OPTION_CODES.filter(option => result.mix![option] > 0).map(option => {
    const seatCount = result.mix![option];
    const contractorBridgeMonths = result.options.find(o => o.option === option)!.bridgeMonths;
    return {
      option, seatCount, contractorBridgeMonths,
      seatCountLabel: plural(seatCount, optionNames[option][0], optionNames[option][1]),
      contractorBridgeDurationLabel: months(contractorBridgeMonths),
    };
  });
  const join = (parts: string[]) => parts.length < 2 ? parts[0] : `${parts.slice(0, -1).join(", ")} ${fr ? "et" : "and"} ${parts[parts.length - 1]}`;
  const contractorBridgingSentence = fr
    ? `Les prestataires couvrent ${join(selectedOptions.map(o => `${o.contractorBridgeDurationLabel} pour ${o.seatCountLabel}`))}.`
    : `Contractors bridge ${join(selectedOptions.map(o => `${o.contractorBridgeDurationLabel} for ${o.seatCountLabel}`))}.`;
  const closingSentence = fr
    ? "Tous les montants sont des estimations de planification, pas des dépenses constatées."
    : "All figures are planning estimates, not reported spend.";
  const bindingLabels = {
    local_min: fr ? `Minimum local atteint : ${localSeats(result.limits.localMin)}.` : `In-country minimum reached: ${localSeats(result.limits.localMin)}.`,
    senior_cover: fr ? `Couverture senior : au plus ${localSeats(result.limits.localMax)} ; les recrues et salariés en formation ne couvrent pas le niveau 3+.` : `Senior cover: at most ${localSeats(result.limits.localMax)}; local hires and employees in training cannot cover Level 3+ seats.`,
    contractor_cap: fr ? `Plafond prestataires atteint : ${seats(result.limits.contractorMax)} ; couverture temporaire des délais exclue.` : `Contractor cap reached: ${seats(result.limits.contractorMax)} assigned, excluding temporary bridging.`,
    training_cap: fr ? `Capacité de formation atteinte : ${seats(result.limits.trainMax)}.` : `Training capacity reached: ${seats(result.limits.trainMax)}.`,
  };
  const facts = {
    scope: body.need.need, seats: body.need.seats, durationMonths: body.inputs.durationMonths, startsInMonths: body.inputs.startsInMonths,
    recommendedMix: selectedOptions.map(o => o.seatCountLabel).join("; "),
    totalAssignmentCost: money(result.totalCost!), allContractor: money(result.allContractor), saving: money(result.saving!),
    savingPercent: new Intl.NumberFormat(locale, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(result.savingPct!),
    bindingLimitsAndReasons: result.binding.map(k => bindingLabels[k]),
    selectedOptions, contractorBridgingSentence, closingSentence,
  };
  const system = [
    `Draft a staffing cost recommendation for the Compensation & Benefits Manager at ${body.companyName}. At most 120 words; aim for 95–110 words. Plain text.`,
    fr ? "Write entirely in idiomatic professional French, translating locations, roles and headings. Use 'combinaison recommandée', 'coût total de mission', 'économie par rapport au tout-prestataires' and 'limites contraignantes'. Do not use the anglicisms staffing, mix or versus, or the phrases 'coût d’assignation' and 'contraintes qui lient'." : "Write entirely in professional British English.",
    "Use only the server-computed facts. Never do arithmetic, invent, round, sum or recompute numbers. Copy the total assignment cost, saving and saving percentage exactly as provided.",
    "State the recommended whole-seat mix, assignment total and saving versus all-contractor. Explain which limits bind and why.",
    "selectedOptions contains ONLY options in the recommended mix, each with its labelled seat count and the EXACT number of months contractors bridge for those seats. Never mention a zero-seat option.",
    "State contractor bridging months exactly as given, only for options in the mix, in ONE plain sentence. Copy contractorBridgingSentence verbatim, including zero bridge months for selected options. Never claim there is no bridging when any selected option has positive bridge months.",
    "Do not confuse bridge months per option with assignment duration, selected seat count, or total seat-months. No arithmetic is needed.",
    "Finish by copying closingSentence verbatim. Do not use an abstract comparison between reported pay/rate inputs and assignment costs.",
    "Do not name any individuals or real company divisions. Do not make company-wide claims.",
    "Never use these words: demo, sample, synthetic, mock, fictional, dummy, placeholder, test.",
  ].join("\n");
  return { result, facts, system };
}

const normalise = (text: string) => text.normalize("NFKC").replace(/\s+/g, " ").trim();
export function validateRecommendation(text: string, brief: ReturnType<typeof buildRecommendationBrief>) {
  const normalized = normalise(text);
  return !!normalized && normalized.split(" ").length <= 120
    && !/\b(demo|sample|synthetic|mock|fictional|dummy|placeholder|test)\b/i.test(text)
    && normalized.includes(normalise(brief.facts.contractorBridgingSentence))
    && normalized.endsWith(normalise(brief.facts.closingSentence))
    && [brief.facts.totalAssignmentCost, brief.facts.saving, brief.facts.savingPercent].every(value => normalized.includes(normalise(value)));
}

export async function draftCostRecommendation(body: LeadershipSummaryRequest) {
  const brief = buildRecommendationBrief(body);
  const { openai } = await import("@workspace/integrations-openai-ai-server");
  const completion = await openai.chat.completions.create({
    model: RECOMMENDATION_MODEL, max_completion_tokens: 8192, reasoning_effort: "low",
    messages: [{ role: "system", content: brief.system }, { role: "user", content: JSON.stringify(brief.facts) }],
  });
  const text = completion.choices[0]?.message?.content?.trim() ?? "";
  if (!validateRecommendation(text, brief)) throw new RecommendationError("output", "The AI response was empty or non-compliant.");
  return { text, model: RECOMMENDATION_MODEL, generatedAt: new Date().toISOString() };
}
