import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { TrendingUp, Minus, Clock3 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/i18n";
import type { Gate } from "@/lib/permissions";
import type { IntegrationStatus, SummaryStatus } from "@/data/types";
import type { Trend } from "@/lib/workforce";

export function GatedButton({ gate, children, ...props }: ButtonProps & { gate: Gate }) {
  const { t } = useT();
  if (gate.allowed) return <Button {...props}>{children}</Button>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed">
          <Button {...props} disabled className={cn(props.className, "pointer-events-none")}>{children}</Button>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-64 text-xs">{gate.reasonKey ? t.reasons[gate.reasonKey] : ""}</TooltipContent>
    </Tooltip>
  );
}

const statusStyle: Record<SummaryStatus, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  submitted: "bg-accent-soft text-foreground border-accent/60",
  approved: "bg-[hsl(var(--success)/0.1)] text-success border-[hsl(var(--success)/0.3)]",
  rejected: "bg-destructive/10 text-destructive border-destructive/30",
};
export function StatusBadge({ status }: { status: SummaryStatus }) {
  const { t } = useT();
  return (
    <span data-testid={`status-${status}`} className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium", statusStyle[status])}>
      <span className={cn("size-1.5 rounded-full", status === "draft" ? "bg-muted-foreground" : status === "submitted" ? "bg-accent" : status === "approved" ? "bg-[hsl(var(--success))]" : "bg-destructive")} />
      {t.status[status]}
    </span>
  );
}

export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useT();
  const cls = status === "connected" ? "bg-[hsl(var(--success)/0.1)] text-success border-[hsl(var(--success)/0.3)]"
    : status === "warning" ? "bg-accent-soft text-warning border-accent/60" : "bg-primary-soft text-primary border-primary/20";
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium", cls)}>{t.integrationStatus[status]}</span>;
}

export function TrendBadge({ trend, month }: { trend: Trend; month: string }) {
  const { t } = useT();
  const body = trend === "rising" ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive"><TrendingUp className="size-3" />{t.flags.rising}</span>
  ) : trend === "insufficient" ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"><Clock3 className="size-3" />{t.flags.insufficient}</span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] text-muted-foreground"><Minus className="size-3" />{t.flags.notRising}</span>
  );
  if (trend === "not_rising") return body;
  return (
    <Tooltip>
      <TooltipTrigger asChild><span>{body}</span></TooltipTrigger>
      <TooltipContent className="max-w-60 text-xs">{trend === "rising" ? t.flags.risingTip.replace("{month}", month) : t.flags.insufficientTip}</TooltipContent>
    </Tooltip>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground" data-testid="text-page-title">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, actions, children, className, delay = 0 }: { title?: string; subtitle?: string; actions?: ReactNode; children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay, ease: [0.2, 0.7, 0.2, 1] }}
      className={cn("rounded-lg border border-card-border bg-card shadow-[0_1px_2px_hsl(var(--primary)/0.04)]", className)}
    >
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b border-border/70 px-4 py-3">
          <div>
            {title && <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>}
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </motion.section>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center" data-testid="empty-state">
      <div className="mb-3 grid size-11 place-items-center rounded-full border border-dashed border-primary/30 bg-primary-soft text-primary">{icon}</div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {body && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
