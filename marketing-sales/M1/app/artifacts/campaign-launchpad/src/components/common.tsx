import type { ReactElement, ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useI18n } from "@/i18n";
import type { PermResult } from "@/lib/permissions";
import type { IntegrationStatus, Intent, Outcome, PackStatus, Person } from "@/store/types";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

/** Wraps a (disabled) control so its tooltip explains why the current role can't act. */
export function Gate({ result, children, side = "top" }: { result: PermResult; children: ReactElement; side?: "top" | "bottom" | "left" | "right" }) {
  const { t } = useI18n();
  if (result.ok) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed" data-testid="gate-disabled">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent side={side} className="max-w-[260px] text-xs">
        {t(`deny.${result.reason ?? "notAllowed"}`)}
      </TooltipContent>
    </Tooltip>
  );
}

const pill = "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap";
const dot = "h-1.5 w-1.5 rounded-full";

export function PackStatusBadge({ status, testId }: { status: PackStatus; testId?: string }) {
  const { t } = useI18n();
  const style: Record<PackStatus, [string, string]> = {
    draft: ["border-border bg-muted text-muted-foreground", "bg-muted-foreground/60"],
    submitted: ["border-[hsl(var(--chart-3)/.35)] bg-[hsl(var(--chart-3)/.1)] text-[hsl(var(--chart-3))]", "bg-[hsl(var(--chart-3))]"],
    approved: ["border-[hsl(var(--chart-4)/.35)] bg-[hsl(var(--chart-4)/.1)] text-[hsl(var(--chart-4))]", "bg-[hsl(var(--chart-4))]"],
    rejected: ["border-destructive/30 bg-destructive/10 text-destructive", "bg-destructive"],
  };
  return (
    <span className={cn(pill, style[status][0])} data-testid={testId}>
      <span className={cn(dot, style[status][1])} />
      {t(`status.${status}`)}
    </span>
  );
}

export function OutcomeBadge({ outcome }: { outcome: Outcome }) {
  const { t } = useI18n();
  const style: Record<Outcome, string> = {
    not_contacted: "border-border bg-transparent text-muted-foreground",
    call_queued: "border-[hsl(var(--chart-3)/.35)] bg-[hsl(var(--chart-3)/.08)] text-[hsl(var(--chart-3))]",
    meeting_booked: "border-[hsl(var(--chart-4)/.35)] bg-[hsl(var(--chart-4)/.1)] text-[hsl(var(--chart-4))]",
    not_qualified: "border-destructive/25 bg-destructive/5 text-destructive/90",
  };
  return <span className={cn(pill, style[outcome])}>{t(`outcome.${outcome}`)}</span>;
}

export function IntentTag({ intent }: { intent: Intent }) {
  const { t } = useI18n();
  const strength: Record<Intent, number> = { requested_call: 4, visited_pricing: 3, webinar: 2, downloaded_audit_guide: 1 };
  return (
    <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
      <span className="flex gap-[2px]">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={cn("h-2.5 w-[3px] rounded-sm", i <= strength[intent] ? "bg-primary" : "bg-border")} />
        ))}
      </span>
      {t(`intent.${intent}`)}
    </span>
  );
}

export function IntegrationStatusBadge({ status }: { status: IntegrationStatus }) {
  const { t } = useI18n();
  const style: Record<IntegrationStatus, [string, string]> = {
    connected: ["border-[hsl(var(--chart-4)/.35)] bg-[hsl(var(--chart-4)/.1)] text-[hsl(var(--chart-4))]", "bg-[hsl(var(--chart-4))]"],
    syncing: ["border-[hsl(var(--chart-3)/.35)] bg-[hsl(var(--chart-3)/.1)] text-[hsl(var(--chart-3))]", "bg-[hsl(var(--chart-3))] animate-pulse"],
    warning: ["border-[hsl(var(--chart-2)/.5)] bg-accent/25 text-[hsl(35_70%_30%)]", "bg-[hsl(var(--chart-2))]"],
  };
  return (
    <span className={cn(pill, style[status][0])}>
      <span className={cn(dot, style[status][1])} />
      {t(`intStatus.${status}`)}
    </span>
  );
}

export function Avatar({ person, size = "sm", className }: { person?: Person | null; size?: "xs" | "sm" | "md"; className?: string }) {
  const s = size === "xs" ? "h-5 w-5 text-[9px]" : size === "sm" ? "h-6 w-6 text-[10px]" : "h-8 w-8 text-xs";
  if (!person) return <span className={cn("inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-input", s, className)} />;
  const tone: Record<string, string> = {
    ines: "bg-primary text-primary-foreground",
    camille: "bg-accent text-accent-foreground",
    julien: "bg-[hsl(var(--chart-4))] text-primary-foreground",
    paul: "bg-[hsl(var(--chart-5))] text-primary-foreground",
  };
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold", s, tone[person.id], className)}>
      {person.firstName[0]}
      {person.lastName[0]}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, body, action, testId }: { icon: LucideIcon; title: string; body?: string; action?: ReactNode; testId?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center rise" data-testid={testId ?? "empty-state"}>
      <div className="relative mb-4">
        <div className="grid-faint absolute -inset-6 rounded-full opacity-70 [mask-image:radial-gradient(circle,black,transparent_70%)]" />
        <div className="relative flex h-11 w-11 items-center justify-center rounded-lg border bg-card shadow-sm">
          <Icon className="h-5 w-5 text-primary" strokeWidth={1.6} />
        </div>
      </div>
      <p className="text-sm font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 rise">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</p>}
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, actions, children, className, bodyClassName }: { title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string }) {
  return (
    <section className={cn("rounded-lg border bg-card shadow-[0_1px_0_hsl(var(--border)),0_1px_3px_hsl(var(--primary)/.04)]", className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold tracking-tight">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function LeadId({ id }: { id: string }) {
  return <span className="whitespace-nowrap font-mono text-[11px] font-medium text-muted-foreground">{id}</span>;
}
