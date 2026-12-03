export type NeedId = "saudi" | "brazil" | "argentina";
export type OptionCode = "hire" | "train" | "redeploy" | "contractor";
export const OPTION_CODES: OptionCode[] = ["hire", "train", "redeploy", "contractor"];
export interface StaffingNeed {
  id: NeedId; need: string; location: string; role: string; seats: number;
  durationMonths: number; startsInMonths: number; level3Share: number;
  inCountryMin: number; contractorCap: number; trainingCap: number;
}
export interface OptionRate {
  needId: NeedId; option: OptionCode; monthlyPay: number; monthlyAllowances: number;
  oneOff: number; leadTimeMonths: number;
}
export interface PlannerInputs { durationMonths: number; startsInMonths: number; inCountryMin: number }
export interface SeatMix { hire: number; train: number; redeploy: number; contractor: number }
export interface CostedOption extends OptionRate { bridgeMonths: number; costPerSeat: number }
export type LimitCode = "local_min" | "senior_cover" | "contractor_cap" | "training_cap";
export interface SeatLimits { localMin: number; localMax: number; contractorMax: number; trainMax: number }
export interface PlanResult {
  inputs: PlannerInputs; options: CostedOption[]; limits: SeatLimits; feasible: boolean; mix: SeatMix | null;
  totalCost: number | null; costPerSeatMonth: number | null; allContractor: number; allRedeploy: number;
  saving: number | null; savingPct: number | null; binding: LimitCode[]; conflicts: LimitCode[];
  bridgeSeatMonths: number | null;
}
export const round6 = (value: number) => Math.round(value * 1e6) / 1e6;
export const defaultInputs = (n: StaffingNeed): PlannerInputs => ({ durationMonths: n.durationMonths, startsInMonths: n.startsInMonths, inCountryMin: n.inCountryMin });
export function seatLimits(need: StaffingNeed, inputs: PlannerInputs): SeatLimits {
  return {
    localMin: Math.ceil(round6(inputs.inCountryMin * need.seats)),
    localMax: Math.floor(round6((1 - need.level3Share) * need.seats)),
    contractorMax: Math.floor(round6(need.contractorCap * need.seats)),
    trainMax: Math.floor(round6(need.trainingCap * need.seats)),
  };
}
export function optimise(need: StaffingNeed, rates: OptionRate[], inputs: PlannerInputs = defaultInputs(need)): PlanResult {
  const ownRates = rates.filter(r => r.needId === need.id);
  const contractor = ownRates.find(r => r.option === "contractor");
  if (!contractor || ownRates.length !== OPTION_CODES.length || new Set(ownRates.map(r => r.option)).size !== OPTION_CODES.length) throw new Error("Each staffing need requires four distinct option rates.");
  if (inputs.durationMonths < 6 || inputs.durationMonths > 24 || inputs.startsInMonths < 0 || inputs.startsInMonths > 6 || inputs.inCountryMin < 0 || inputs.inCountryMin > 0.8) throw new Error("Planning inputs are outside the permitted range.");
  const contractorMonthly = contractor.monthlyPay + contractor.monthlyAllowances;
  const options = OPTION_CODES.map(option => {
    const rate = ownRates.find(r => r.option === option)!;
    const bridgeMonths = Math.max(0, rate.leadTimeMonths - inputs.startsInMonths);
    const costPerSeat = option === "contractor" ? contractorMonthly * inputs.durationMonths
      : rate.oneOff + (rate.monthlyPay + rate.monthlyAllowances) * (inputs.durationMonths - bridgeMonths) + contractorMonthly * bridgeMonths;
    return { ...rate, bridgeMonths, costPerSeat };
  });
  const costs = Object.fromEntries(options.map(o => [o.option, o.costPerSeat])) as Record<OptionCode, number>;
  const limits = seatLimits(need, inputs);
  let best: SeatMix | null = null;
  let bestCost = Infinity;
  for (let hire = 0; hire <= need.seats; hire++) {
    for (let train = 0; train <= need.seats - hire; train++) {
      const local = hire + train;
      if (local < limits.localMin || local > limits.localMax || train > limits.trainMax) continue;
      for (let redeploy = 0; redeploy <= need.seats - local; redeploy++) {
        const contractor = need.seats - local - redeploy;
        if (contractor > limits.contractorMax) continue;
        const total = hire * costs.hire + train * costs.train + redeploy * costs.redeploy + contractor * costs.contractor;
        const tie = Math.abs(total - bestCost) < 1e-6;
        if (total < bestCost - 1e-6 || (tie && best && (local > best.hire + best.train || (local === best.hire + best.train && redeploy > best.redeploy)))) {
          best = { hire, train, redeploy, contractor }; bestCost = total;
        }
      }
    }
  }
  const binding: LimitCode[] = [];
  if (best) {
    if (best.hire + best.train === limits.localMin) binding.push("local_min");
    if (best.hire + best.train === limits.localMax) binding.push("senior_cover");
    if (best.contractor === limits.contractorMax) binding.push("contractor_cap");
    if (best.train === limits.trainMax) binding.push("training_cap");
  }
  const conflicts: LimitCode[] = !best && limits.localMin > limits.localMax ? ["local_min", "senior_cover"] : !best ? ["local_min", "senior_cover", "contractor_cap", "training_cap"] : [];
  const allContractor = costs.contractor * need.seats;
  return {
    inputs: { ...inputs }, options, limits, feasible: !!best, mix: best, totalCost: best ? bestCost : null,
    costPerSeatMonth: best ? bestCost / need.seats / inputs.durationMonths : null,
    allContractor, allRedeploy: costs.redeploy * need.seats,
    saving: best ? allContractor - bestCost : null, savingPct: best ? (allContractor - bestCost) / allContractor : null,
    binding, conflicts,
    bridgeSeatMonths: best ? options.reduce((total, o) => total + best![o.option] * o.bridgeMonths, 0) : null,
  };
}
export function portfolio(needs: StaffingNeed[], rates: OptionRate[]) {
  const results = needs.map(n => optimise(n, rates));
  const recommended = results.reduce((sum, r) => sum + (r.totalCost ?? 0), 0);
  const allContractor = results.reduce((sum, r) => sum + r.allContractor, 0);
  return { results, recommended, allContractor, saving: allContractor - recommended, savingPct: (allContractor - recommended) / allContractor };
}
