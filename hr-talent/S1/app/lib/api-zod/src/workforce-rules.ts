export const quarters = ["Q1", "Q2", "Q3", "Q4"] as const;
export type Quarter = typeof quarters[number];
export type LocationId = "saudi" | "us" | "argentina" | "brazil" | "guyana" | "norway";
export type JobId = "dd" | "mwd" | "fluids" | "field" | "maintenance";
export type Scope = LocationId | "all";
export type Metric = "headcount" | "senior";
export interface Location { id: LocationId; name: string; type: "Land" | "Offshore"; rotation: string; rotationFactor: number; rigs: Record<Quarter, number> }
export interface CrewRole { id: JobId; name: string; shortLabel: string; landSeats: number; offshoreSeats: number; seniorShare: number }
export interface Headcount { location: LocationId; role: JobId; headcount: number; senior: number }
export type Sliders = Record<LocationId, number>;
export interface Inputs { locations: Location[]; roles: CrewRole[]; headcounts: Headcount[] }
export interface ForecastCell {
  location: LocationId; role: JobId; quarter: Quarter; rigs: number; slider: number; seats: number; rotation: number; seniorShare: number;
  required: number; current: number; gap: number; seniorRequired: number; seniorCurrent: number; seniorGap: number;
}
// One arithmetic source for browser, frozen plans, verification and AI server.
export const ceil6 = (n: number) => Math.ceil(Number(n.toFixed(6)));
export const activityFactor = (slider: number) => 1 + slider / 100;
export const adjustedRigs = (rigs: number, slider: number) => Number((rigs * activityFactor(slider)).toFixed(6));
export function computeCells(input: Inputs, sliders: Sliders): ForecastCell[] {
  return quarters.flatMap(quarter => input.locations.flatMap(location => input.roles.map(role => {
    const snapshot = input.headcounts.find(h => h.location === location.id && h.role === role.id);
    if (!snapshot) throw new Error(`Missing headcount: ${location.id}/${role.id}`);
    const seats = location.type === "Land" ? role.landSeats : role.offshoreSeats;
    const slider = sliders[location.id];
    const required = ceil6(location.rigs[quarter] * activityFactor(slider) * seats * location.rotationFactor * 1.12);
    const seniorRequired = ceil6(required * role.seniorShare);
    return { location: location.id, role: role.id, quarter, rigs: location.rigs[quarter], slider, seats, rotation: location.rotationFactor, seniorShare: role.seniorShare, required, current: snapshot.headcount, gap: snapshot.headcount - required, seniorRequired, seniorCurrent: snapshot.senior, seniorGap: snapshot.senior - seniorRequired };
  })));
}
export function selectCells(cells: ForecastCell[], quarter: Quarter, scope: Scope = "all") { return cells.filter(c => c.quarter === quarter && (scope === "all" || c.location === scope)); }
export function values(c: ForecastCell, metric: Metric = "headcount") { return metric === "headcount" ? { required: c.required, current: c.current, gap: c.gap } : { required: c.seniorRequired, current: c.seniorCurrent, gap: c.seniorGap }; }
export function totals(cells: ForecastCell[], metric: Metric = "headcount") {
  return cells.reduce((a, c) => { const v = values(c, metric); return { required: a.required + v.required, current: a.current + v.current, shortfall: a.shortfall + Math.min(0, v.gap), surplus: a.surplus + Math.max(0, v.gap), gap: a.gap + v.gap }; }, { required: 0, current: 0, shortfall: 0, surplus: 0, gap: 0 });
}
export function topShortfalls(cells: ForecastCell[], metric: Metric = "headcount", count = 3) { return [...cells].filter(c => values(c, metric).gap < 0).sort((a, b) => values(a, metric).gap - values(b, metric).gap).slice(0, count); }
export function quarterlyTotals(cells: ForecastCell[], scope: Scope, metric: Metric) { return quarters.map(quarter => ({ quarter, ...totals(selectCells(cells, quarter, scope), metric) })); }
export function locationTotals(cells: ForecastCell[], input: Inputs, quarter: Quarter, scope: Scope, metric: Metric) { return input.locations.filter(l => scope === "all" || l.id === scope).map(l => ({ location: l.id, ...totals(selectCells(cells, quarter, l.id), metric), seniorGap: totals(selectCells(cells, quarter, l.id), "senior").gap })); }
