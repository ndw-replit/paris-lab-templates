import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useT } from "@/i18n/translations";
import type { PermissionCheck } from "@/lib/permissions";
import type { ReviewStatus, RuleOutcome } from "@/lib/types";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: ReviewStatus; className?: string }) {
  const t = useT();
  return <span data-testid={`status-${status}`} className={cn("st", `st-${status}`, className)}>{t(`status.${status}`)}</span>;
}

export function OutcomeBadge({ outcome }: { outcome: RuleOutcome }) {
  const t = useT();
  return <span className={cn("st", `st-${outcome}`)}>{t(`outcome.${outcome}`)}</span>;
}

export function RuleChip({ id, className }: { id: string; className?: string }) {
  return <span className={cn("inline-flex h-5 items-center rounded bg-primary px-1.5 font-mono text-[10.5px] font-semibold text-primary-foreground", className)}>{id}</span>;
}

/** Permission-aware button: stays visible when blocked, disabled, with the translated reason as a tooltip. */
export function ActionButton({ check, children, disabled, ...props }: ButtonProps & { check: PermissionCheck }) {
  const t = useT();
  const btn = <Button {...props} disabled={disabled || !check.allowed}>{children}</Button>;
  if (check.allowed) return btn;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed">{btn}</span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[260px] text-xs leading-snug">{t(`perm.${check.reasonKey}`, check.reasonParams)}</TooltipContent>
    </Tooltip>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="rise mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-primary" data-testid="text-page-title">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, body, children }: { icon: LucideIcon; title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="rise flex flex-col items-center justify-center px-6 py-14 text-center" data-testid="empty-state">
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full bg-accent/25" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-accent/60 bg-card text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="text-[15px] font-semibold text-primary">{title}</p>
      {body && <p className="mt-1 max-w-md text-[13px] leading-relaxed text-muted-foreground">{body}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function Panel({ title, sub, right, children, className, style }: { title?: ReactNode; sub?: string; right?: ReactNode; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <section style={style} className={cn("rise rounded-lg border border-card-border bg-card shadow-[0_1px_0_hsl(var(--primary)/0.04),0_8px_24px_-18px_hsl(var(--primary)/0.35)]", className)}>
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
          <div>
            <h2 className="text-[13px] font-semibold text-primary">{title}</h2>
            {sub && <p className="text-[11.5px] text-muted-foreground">{sub}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function Avatar({ initials, className }: { initials: string; className?: string }) {
  return <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary", className)}>{initials}</span>;
}
