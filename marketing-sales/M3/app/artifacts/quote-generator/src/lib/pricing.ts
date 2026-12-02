import type { Authority, Band, PriceItem, QuoteLine } from '@/data/types';
import { priceList } from '@/data/seed';

export const REP_LIMIT = 5;
export const DIRECTOR_LIMIT = 10;

export interface PricedLine {
  priceItemId: QuoteLine['priceItemId'];
  service: string;
  unit: string;
  unitCode: PriceItem['unitCode'];
  quantity: number;
  unitPrice: number;
  annualTotal: number;
}

export interface Totals {
  lines: PricedLine[];
  annualList: number;
  annualSaving: number;
  annualNet: number;
  termNet: number;
}

export function lineAnnualTotal(quantity: number, unitPrice: number): number {
  return quantity * unitPrice;
}

export function priceItem(id: QuoteLine['priceItemId']): PriceItem {
  const item = priceList.find((p) => p.id === id);
  if (!item) throw new Error(`Unknown price item ${id}`);
  return item;
}

export function priceLines(lines: QuoteLine[]): PricedLine[] {
  return lines.map((l) => {
    const item = priceItem(l.priceItemId);
    return {
      priceItemId: item.id,
      service: item.service,
      unit: item.unit,
      unitCode: item.unitCode,
      quantity: l.quantity,
      unitPrice: item.unitPrice,
      annualTotal: lineAnnualTotal(l.quantity, item.unitPrice),
    };
  });
}

/** Totals are always computed from lines — never stored. */
export function computeTotals(lines: QuoteLine[], discountPercent: number, termYears: number): Totals {
  const priced = priceLines(lines);
  const annualList = priced.reduce((s, l) => s + l.annualTotal, 0);
  const annualSaving = (annualList * discountPercent) / 100;
  const annualNet = annualList - annualSaving;
  const termNet = annualNet * termYears;
  return { lines: priced, annualList, annualSaving, annualNet, termNet };
}

export function requiredAuthority(discountPercent: number): Authority {
  if (discountPercent <= REP_LIMIT) return 'rep';
  if (discountPercent <= DIRECTOR_LIMIT) return 'director';
  return 'cfo';
}

export function discountBand(discountPercent: number): Band {
  const a = requiredAuthority(discountPercent);
  return a === 'rep' ? 'low' : a === 'director' ? 'mid' : 'high';
}
