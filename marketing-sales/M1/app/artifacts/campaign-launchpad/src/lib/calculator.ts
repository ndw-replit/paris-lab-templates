export interface CalcInput {
  pupils: number;
  costPerPupil: number; // EUR per pupil per year
  savingRate: number; // percent, e.g. 10
  improvementCost: number; // EUR
}

export const CALC_DEFAULTS: CalcInput = {
  pupils: 600,
  costPerPupil: 200,
  savingRate: 10,
  improvementCost: 24000,
};

export function calculate(input: CalcInput) {
  const annualEnergyCost = input.pupils * input.costPerPupil;
  const annualSavings = annualEnergyCost * (input.savingRate / 100);
  const paybackMonths = annualSavings > 0 ? (input.improvementCost / annualSavings) * 12 : null;
  return {
    annualEnergyCost,
    annualSavings: Math.round(annualSavings * 100) / 100,
    paybackMonths: paybackMonths === null ? null : Math.round(paybackMonths * 10) / 10,
  };
}
