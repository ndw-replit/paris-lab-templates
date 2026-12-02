import {
  COST_CENTRES,
  EMAILS,
  FIGURES,
  MONTHS,
  PEOPLE,
  type Commentary,
  type CostCentre,
  type Figure,
  type MonthId,
  type Person,
} from '@/data/seed';

/** A cost centre is flagged when variance_pct is strictly above this threshold. */
export const FLAG_THRESHOLD = 5.0;

export interface Row extends Figure {
  varianceK: number;
  flagged: boolean;
  cc: CostCentre;
  owner: Person;
}

export const personById = (id: string | null | undefined): Person | undefined =>
  id ? PEOPLE.find((p) => p.id === id) : undefined;

export const costCentreById = (id: string): CostCentre | undefined =>
  COST_CENTRES.find((c) => c.id === id);

export const isMonth = (m: string | null | undefined): m is MonthId =>
  !!m && (MONTHS as string[]).includes(m);

export function toRow(f: Figure): Row {
  const cc = costCentreById(f.costCentreId)!;
  return {
    ...f,
    varianceK: f.actual - f.budget,
    flagged: f.variancePct > FLAG_THRESHOLD,
    cc,
    owner: personById(cc.ownerId)!,
  };
}

export const rowsFor = (month: MonthId): Row[] =>
  FIGURES.filter((f) => f.month === month).map(toRow);

export const rowFor = (ccId: string, month: MonthId): Row | undefined => {
  const f = FIGURES.find((x) => x.costCentreId === ccId && x.month === month);
  return f ? toRow(f) : undefined;
};

export function totalsFor(month: MonthId) {
  const rows = rowsFor(month);
  const budget = rows.reduce((s, r) => s + r.budget, 0);
  const actual = rows.reduce((s, r) => s + r.actual, 0);
  const variance = actual - budget;
  return {
    budget,
    actual,
    variance,
    pct: budget ? (variance / budget) * 100 : 0,
    flagged: rows.filter((r) => r.flagged),
  };
}

/** Commentary due date: the 5th of the month following the close month. */
export function dueDateFor(month: MonthId): string {
  const [y, m] = month.split('-').map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return `${ny}-${String(nm).padStart(2, '0')}-05`;
}

export const commentaryFor = (list: Commentary[], ccId: string, month: MonthId) =>
  list.find((c) => c.costCentreId === ccId && c.month === month);

export const emailFor = (ccId: string) => EMAILS.find((e) => e.costCentreId === ccId);

const EN_MONTH = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' });
/** Record labels in the audit trail stay in English (they are data, not UI). */
export const monthLabelEn = (m: string) => EN_MONTH.format(new Date(`${m}-15T12:00:00`));

export const commentaryLabel = (ccId: string, month: string) =>
  `Commentary · ${costCentreById(ccId)?.name ?? ccId} · ${monthLabelEn(month)}`;

/** Every flagged (cost centre, month) pair across the loaded months. */
export function flaggedItems(commentaries: Commentary[]) {
  return MONTHS.flatMap((m) =>
    rowsFor(m)
      .filter((r) => r.flagged)
      .map((r) => ({ row: r, month: m, commentary: commentaryFor(commentaries, r.cc.id, m) })),
  );
}

export const OCT: MonthId = '2026-10';
export { COST_CENTRES };
