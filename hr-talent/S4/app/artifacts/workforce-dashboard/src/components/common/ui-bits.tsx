import type { ReactNode } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/i18n";
import type { Gate } from "@/lib/permissions";
import type { IntegrationStatus, SummaryStatus } from "@/data/types";
export function GatedButton({ gate, children, ...props }: ButtonProps & { gate: Gate }) {
  const { t } = useT();
  if (gate.allowed) return <Button {...props}>{children}</Button>;
  return <Tooltip><TooltipTrigger asChild><span tabIndex={0} className="inline-flex cursor-not-allowed"><Button {...props} disabled className={cn(props.className, "pointer-events-none")}>{children}</Button></span></TooltipTrigger><TooltipContent className="max-w-72 text-xs">{gate.reasonKey ? t.reasons[gate.reasonKey] : t.reasons.role}</TooltipContent></Tooltip>;
}
export function StatusBadge({ status }: { status: SummaryStatus }) {
  const { t } = useT();
  return <span data-testid={`status-${status}`} className={cn("inline-flex items-center gap-1.5 border px-2 py-1 text-[11px] font-medium", status === "approved" ? "border-success/30 bg-success/10 text-success" : status === "rejected" ? "border-destructive/30 bg-destructive/10 text-destructive" : status === "submitted" ? "border-accent/30 bg-accent-soft text-accent" : "border-border bg-muted text-muted-foreground")}><span className="size-1.5 bg-current" />{t.status[status]}</span>;
}
export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useT();
  return <span className={cn("border px-2 py-0.5 text-[11px]", status === "connected" ? "border-success/30 bg-success/10 text-success" : "border-primary/20 bg-primary-soft text-primary")}>{t.integrationStatus[status]}</span>;
}
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-[25px] font-semibold tracking-tight">{title}</h1>{subtitle && <p className="mt-1 max-w-[760px] text-[13px] text-muted-foreground">{subtitle}</p>}</div>{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}</div>;
}
export function Panel({ title, subtitle, actions, children, className }: { title?: string; subtitle?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={cn("border border-card-border bg-card shadow-[0_1px_2px_hsl(var(--primary)/0.04)]", className)}>{(title || actions) && <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 px-4 py-3"><div>{title && <h2 className="text-[13px] font-semibold">{title}</h2>}{subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}</div>{actions}</header>}{children}</section>;
}
export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center p-10 text-center"><div className="mb-3 text-primary">{icon}</div><p className="text-sm font-medium">{title}</p>{body && <p className="mt-1 text-xs text-muted-foreground">{body}</p>}{action && <div className="mt-4">{action}</div>}</div>;
}
