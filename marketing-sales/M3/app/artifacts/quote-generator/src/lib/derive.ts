import { customerById } from '@/data/seed';
import type { Authority, Band, Customer, Quote, Version } from '@/data/types';
import { computeTotals, discountBand, requiredAuthority, type Totals } from '@/lib/pricing';
import { latestVersion, versionUpdatedAt } from '@/lib/workflow';

export interface QuoteRow {
  quote: Quote;
  v: Version;
  customer: Customer | undefined;
  totals: Totals;
  authority: Authority;
  band: Band;
  updatedAt: string;
}

export function toRow(quote: Quote): QuoteRow {
  const v = latestVersion(quote);
  return {
    quote,
    v,
    customer: customerById(quote.customerId),
    totals: computeTotals(v.lines, v.discountPercent, v.termYears),
    authority: requiredAuthority(v.discountPercent),
    band: discountBand(v.discountPercent),
    updatedAt: versionUpdatedAt(v),
  };
}

export function toRows(quotes: Quote[]): QuoteRow[] {
  return quotes.map(toRow);
}

export type Period = 'all' | 'last30' | 'nov' | 'oct';

export function periodRange(p: Period, today: string): { from: string; to: string } | null {
  if (p === 'all') return null;
  if (p === 'nov') return { from: '2026-11-01', to: '2026-11-30' };
  if (p === 'oct') return { from: '2026-10-01', to: '2026-10-31' };
  const d = new Date(`${today}T00:00:00`);
  d.setDate(d.getDate() - 30);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { from: iso, to: today };
}

export function inRange(at: string, range: { from?: string; to?: string } | null): boolean {
  if (!range) return true;
  const day = at.slice(0, 10);
  if (range.from && day < range.from) return false;
  if (range.to && day > range.to) return false;
  return true;
}
