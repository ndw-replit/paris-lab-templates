import { ArrowRight } from "lucide-react";
import { useT } from "@/i18n";
import type { AuditEntry, Val } from "@/state/types";

export function useAuditFormat() {
  const { t, fmt } = useT();
  const val = (v: Val): string => {
    switch (v.kind) {
      case "status": return t(`status_${v.value}` as "status_draft");
      case "role": return t(`role_${v.value}` as "role_audit");
      case "taskStatus": return t(`taskStatus_${v.value}` as "taskStatus_done");
      case "integrationStatus": return t(`intStatus_${v.value}` as "intStatus_connected");
      case "date": return fmt(v.value, "short");
      case "datetime": return fmt(v.value, "datetime");
      default: return v.value;
    }
  };
  const vals = (vs?: Val[]) => (vs && vs.length ? vs.map(val).join(" · ") : "");
  const record = (e: AuditEntry) => t(`record_${e.record.kind}`, { ref: e.record.ref });
  const field = (e: AuditEntry) => (e.field ? t(`field_${e.field}`) + (e.task ? ` · ${t(`task_${e.task}`)}` : "") : "");
  return { val, vals, record, field };
}

export function ChangeCell({ entry }: { entry: AuditEntry }) {
  const { vals, field } = useAuditFormat();
  const b = vals(entry.before);
  const a = vals(entry.after);
  if (!b && !a) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="min-w-0">
      {entry.field && <div className="text-[10.5px] uppercase tracking-wide text-muted-foreground mb-0.5">{field(entry)}</div>}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        {b && <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground line-clamp-1 max-w-56">{b}</span>}
        {b && a && <ArrowRight className="size-3 text-muted-foreground shrink-0" />}
        {a && <span className="rounded bg-primary-soft px-1.5 py-0.5 text-primary font-medium line-clamp-1 max-w-56">{a}</span>}
      </div>
    </div>
  );
}
