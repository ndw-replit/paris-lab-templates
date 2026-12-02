import type { AuditChange, WorkspaceData } from "@/data/types";
import { personName } from "./domain";

type I = { tx: (k: string, p?: Record<string, string | number>) => string; fmtDate: (iso: string) => string; fmtNumber: (n: number) => string };

export function formatChangeValue(c: AuditChange, v: string | undefined, ws: WorkspaceData, i: I): string {
  if (v === undefined || v === "") return "–";
  switch (c.kind) {
    case "status":
      return i.tx(`status.${v}`);
    case "date":
      return i.fmtDate(v);
    case "person":
      return personName(ws, v);
    case "role":
      return i.tx(`role.${v}`);
    case "section":
      return i.tx(`section.${v}`);
    case "integration_status":
      return i.tx(`integration.status.${v}`);
    case "number":
      return i.fmtNumber(Number(v));
    default:
      if (c.field === "taskStatus") return i.tx(`audit.task.${v}`);
      return v;
  }
}

export function formatChange(c: AuditChange, ws: WorkspaceData, i: I): string {
  const label = i.tx(`audit.field.${c.field}`);
  const after = formatChangeValue(c, c.after, ws, i);
  if (c.before === undefined) return `${label}: ${after}`;
  return `${label}: ${formatChangeValue(c, c.before, ws, i)} → ${after}`;
}
