import { forwardRef, type HTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";
import { useStore } from "@/lib/store";
import type { Permission } from "@/lib/permissions";
import type { AuditEntry, Channel, IntegrationStatus, ItemStatus, Priority, Stage } from "@/data/seed";
import { SUPPORT_AGENTS, PROBLEM_COORDINATORS } from "@/data/seed";
import { ChevronDown, Globe, Mail, Phone, type LucideIcon } from "lucide-react";

/** Button that checks a permission (and optional extra block) and keeps a tooltip when disabled. */
export const GatedButton = forwardRef<HTMLButtonElement, ButtonProps & { perm?: Permission; blocked?: string | null }>(
  ({ perm, blocked, disabled, children, ...props }, ref) => {
    const { denyText } = useStore();
    const reason = (perm ? denyText(perm) : null) ?? blocked ?? null;
    const btn = <Button ref={ref} disabled={disabled || !!reason} {...props}>{children}</Button>;
    if (!reason) return btn;
    return (
      <Tooltip>
        <TooltipTrigger asChild><span tabIndex={0} className="inline-flex cursor-not-allowed">{btn}</span></TooltipTrigger>
        <TooltipContent className="max-w-xs text-xs">{reason}</TooltipContent>
      </Tooltip>
    );
  },
);
GatedButton.displayName = "GatedButton";

export function WithReason({ reason, children }: { reason: string | null; children: ReactNode }) {
  if (!reason) return <>{children}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild><span tabIndex={0} className="inline-flex cursor-not-allowed">{children}</span></TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs">{reason}</TooltipContent>
    </Tooltip>
  );
}

export const NativeSelect = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, ...p }, ref) => (
  <div className={cn("relative inline-flex", className)}>
    <select ref={ref} {...p}
      className="h-8 w-full appearance-none rounded-md border border-input bg-card pl-2.5 pr-7 text-[13px] text-foreground shadow-[0_1px_0_hsl(var(--primary)/0.04)] transition-colors hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-55">
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
  </div>
));
NativeSelect.displayName = "NativeSelect";

export function OwnerSelect({ value, onChange, kind, testId, className }: {
  value: string | null; onChange: (v: string | null) => void; kind: "ticket" | "problem"; testId?: string; className?: string;
}) {
  const { t } = useI18n();
  const { denyText } = useStore();
  const reason = denyText(kind === "ticket" ? "ticket.assignOwner" : "problem.assignOwner");
  const list = kind === "ticket" ? SUPPORT_AGENTS : PROBLEM_COORDINATORS;
  return (
    <WithReason reason={reason}>
      <NativeSelect data-testid={testId} className={cn("w-44", className)} disabled={!!reason} value={value ?? ""}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onChange(e.target.value || null)}>
        <option value="">{t("common.unassigned")}</option>
        {list.map((p) => <option key={p.name} value={p.name}>{p.name} · {p.site}</option>)}
      </NativeSelect>
    </WithReason>
  );
}

const statusTone: Record<ItemStatus, string> = {
  draft: "bg-muted text-muted-foreground ring-border",
  submitted: "bg-[hsl(var(--brand-accent-soft))] text-[hsl(38_60%_28%)] ring-accent/60",
  approved: "bg-[hsl(152_35%_92%)] text-[hsl(152_45%_24%)] ring-[hsl(152_30%_78%)]",
  rejected: "bg-[hsl(4_70%_95%)] text-[hsl(4_60%_38%)] ring-[hsl(4_50%_85%)]",
};
export function StatusBadge({ status, className }: { status: ItemStatus; className?: string }) {
  const { t } = useI18n();
  return (
    <span data-testid={`status-${status}`} className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap", statusTone[status], className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", status === "draft" ? "bg-muted-foreground/50" : status === "submitted" ? "bg-[hsl(38_80%_45%)]" : status === "approved" ? "bg-[hsl(152_45%_35%)]" : "bg-destructive")} />
      {t(`status.${status}`)}
    </span>
  );
}
const stageTone: Record<Stage, string> = {
  new: "bg-secondary text-secondary-foreground ring-border",
  investigating: "bg-[hsl(var(--brand-accent-soft))] text-[hsl(38_60%_28%)] ring-accent/60",
  update_ready: "bg-primary text-primary-foreground ring-primary",
};
export function StageBadge({ stage }: { stage: Stage }) {
  const { t } = useI18n();
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap", stageTone[stage])}>{t(`stage.${stage}`)}</span>;
}
export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useI18n();
  const tone = status === "connected" ? statusTone.approved : status === "syncing" ? "bg-secondary text-primary ring-border" : statusTone.submitted;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset", tone)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", status === "connected" ? "bg-[hsl(152_45%_35%)]" : status === "syncing" ? "bg-primary animate-pulse" : "bg-[hsl(38_80%_45%)]")} />
      {t(`integ.${status}`)}
    </span>
  );
}
export function PriorityTag({ priority }: { priority: Priority }) {
  const { t } = useI18n();
  return (
    <span className={cn("inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium", priority === "high" ? "bg-primary/10 text-primary" : "text-muted-foreground")}>
      {t(`priority.${priority}`)}
    </span>
  );
}
const channelIcon: Record<Channel, LucideIcon> = { portal: Globe, email: Mail, phone: Phone };
export function ChannelTag({ channel }: { channel: Channel }) {
  const { t } = useI18n();
  const Icon = channelIcon[channel];
  return <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground"><Icon className="h-3.5 w-3.5" />{t(`channel.${channel}`)}</span>;
}
export function WaitCell({ hours }: { hours: number }) {
  const { fmtHours } = useI18n();
  const risk = hours > 4;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", risk ? "bg-[hsl(var(--chart-4))]" : "bg-primary/40")} style={{ width: `${(hours / 8) * 100}%` }} />
      </div>
      <span className={cn("tnum text-[13px]", risk ? "font-semibold text-foreground" : "text-muted-foreground")}>{fmtHours(hours)}</span>
    </div>
  );
}

export function ScopeLabel({ children }: { children: ReactNode }) {
  return <span data-testid="text-scope" className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-primary/25 px-2 py-0.5 text-[11px] font-medium text-primary/80 tnum">{children}</span>;
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="rise mb-5 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-3xl">
        {eyebrow && <div className="mb-1.5">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ className, children, ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-xl border border-card-border bg-card shadow-[0_1px_2px_hsl(var(--primary)/0.04),0_8px_24px_-16px_hsl(var(--primary)/0.18)]", className)} {...p}>{children}</div>;
}

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div data-testid="empty-state" className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full border border-dashed border-primary/20" />
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[hsl(var(--brand-accent-soft))] text-primary"><Icon className="h-5 w-5" /></div>
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {body && <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const ini = name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  return <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary", className)}>{ini}</span>;
}

export function useAuditValue() {
  const { t } = useI18n();
  return (e: Pick<AuditEntry, "field">, v: string | null | undefined) => {
    if (v === null || v === undefined || v === "") return e.field === "owner" ? t("common.unassigned") : "—";
    if (e.field === "status") return t(`status.${v}`) !== `status.${v}` ? t(`status.${v}`) : t(`integ.${v}`);
    if (e.field === "stage") return t(`stage.${v}`);
    if (e.field === "role") return t(`role.${v}`);
    return v;
  };
}

export function SortHead({ label, active, dir, onClick, className }: { label: string; active: boolean; dir: "asc" | "desc"; onClick: () => void; className?: string }) {
  return (
    <th className={cn("px-3 py-2 text-left font-medium", className)}>
      <button data-testid={`sort-${label}`} onClick={onClick} className={cn("inline-flex items-center gap-1 rounded px-1 -mx-1 transition-colors hover:text-foreground", active && "text-foreground")}>
        {label}
        <span className={cn("text-[9px] transition-transform", active ? "opacity-100" : "opacity-30", active && dir === "asc" && "rotate-180")}>▼</span>
      </button>
    </th>
  );
}
