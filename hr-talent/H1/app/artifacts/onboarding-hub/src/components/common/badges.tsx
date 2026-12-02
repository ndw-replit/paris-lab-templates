import { cn } from "@/lib/utils";
import { useT } from "@/i18n";
import type { ApprovalStatus, IntegrationStatus, TaskStatus } from "@/state/types";

const base = "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap";
const dot = "size-1.5 rounded-full";

const APPROVAL: Record<ApprovalStatus, [string, string]> = {
  draft: ["bg-muted text-muted-foreground border-border", "bg-muted-foreground/60"],
  submitted: ["bg-info/10 text-info border-info/25", "bg-info"],
  approved: ["bg-success/10 text-success border-success/25", "bg-success"],
  rejected: ["bg-destructive/10 text-destructive border-destructive/25", "bg-destructive"],
};
export function StatusBadge({ status, className }: { status: ApprovalStatus; className?: string }) {
  const { t } = useT();
  const [c, d] = APPROVAL[status];
  return <span data-testid={`status-${status}`} className={cn(base, c, className)}><span className={cn(dot, d)} />{t(`status_${status}`)}</span>;
}

const TASK: Record<TaskStatus, [string, string]> = {
  notStarted: ["bg-transparent text-muted-foreground border-dashed border-input", "bg-input"],
  scheduled: ["bg-accent-soft text-accent-strong border-accent/50", "bg-accent"],
  done: ["bg-success/10 text-success border-success/25", "bg-success"],
};
export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const { t } = useT();
  const [c, d] = TASK[status];
  return <span className={cn(base, c)}><span className={cn(dot, d)} />{t(`taskStatus_${status}`)}</span>;
}

const INT: Record<IntegrationStatus, [string, string]> = {
  connected: ["bg-success/10 text-success border-success/25", "bg-success"],
  syncing: ["bg-info/10 text-info border-info/25", "bg-info animate-pulse"],
  warning: ["bg-warning/10 text-warning border-warning/30", "bg-warning"],
};
export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useT();
  const [c, d] = INT[status];
  return <span className={cn(base, c)}><span className={cn(dot, d)} />{t(`intStatus_${status}`)}</span>;
}

export function GapChip({ kind }: { kind: "buddy" | "safety" | "none" }) {
  const { t } = useT();
  if (kind === "none") return <span className={cn(base, "bg-success/10 text-success border-success/25")}>{t("badge_ready")}</span>;
  return <span className={cn(base, "bg-warning/10 text-warning border-warning/30")}>{t(kind === "buddy" ? "gap_buddy" : "gap_safety")}</span>;
}

export function MissingBadge() {
  const { t } = useT();
  return <span className={cn(base, "bg-destructive/8 text-destructive border-destructive/25")}>{t("missing")}</span>;
}

export function ProgressMini({ value, total = 5 }: { value: number; total?: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="tabular text-xs font-medium w-7">{value}/{total}</span>
      <div className="h-1.5 w-12 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full bg-primary transition-transform duration-500 origin-left" style={{ transform: `scaleX(${value / total})` }} />
      </div>
    </div>
  );
}
