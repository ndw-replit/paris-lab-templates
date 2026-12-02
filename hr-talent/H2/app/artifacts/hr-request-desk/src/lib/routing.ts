import type { Destination, HRRequest, MissingField, Packet, RequestType, RouteId } from "@/lib/types";
import type { TKey } from "@/i18n/translations";

export const DIRECTOR_THRESHOLD_EUR = 1200;

export function seedRoute(type: RequestType, amount: number | null): RouteId {
  switch (type) {
    case "certificate":
    case "payslip":
      return "handbook";
    case "leave":
    case "remote":
      return "manager";
    case "training":
      return (amount ?? 0) > DIRECTOR_THRESHOLD_EUR ? "director" : "budget";
  }
}

export function defaultDestination(route: RouteId): Destination {
  return ({ handbook: "employee", manager: "manager", director: "director", budget: "budget" } as const)[route];
}

export function isScopedType(type: RequestType): boolean {
  return type === "certificate" || type === "payslip";
}

export function targetKey(type: RequestType): TKey {
  if (type === "certificate") return "target.3days";
  if (type === "payslip") return "target.2days";
  return "target.none";
}

export function rationaleKey(req: HRRequest): TKey {
  if (req.route !== seedRoute(req.type, req.amountEur)) return "rationale.manual";
  if (req.type === "training") return req.route === "director" ? "rationale.trainingAbove" : "rationale.trainingWithin";
  return `rationale.${req.type}` as TKey;
}

export function outcomeKey(route: RouteId): TKey {
  return `outcome.${route}` as TKey;
}

export function missingFields(req: HRRequest): MissingField[] {
  const base: MissingField[] = ["receiptDate", "managerName"];
  if (req.type === "leave") base.push("leaveDates");
  if (req.type === "remote") base.push("employeeRole", "office");
  if (req.type === "training") {
    base.push("trainingSpend");
    if (req.route === "budget" && !req.allowance) base.push("remainingAllowance");
  }
  if (req.type === "payslip") base.push("payslipDetails");
  return base;
}

/** A training request above the threshold must stay with the HR director. */
export function routeMoveBlock(req: HRRequest, to: RouteId): TKey | null {
  if (req.type === "training" && (req.amountEur ?? 0) > DIRECTOR_THRESHOLD_EUR && to !== "director") {
    return "reason.aboveThreshold";
  }
  return null;
}

export function isPrepared(p: Packet): boolean {
  return p.createdBy !== null;
}
