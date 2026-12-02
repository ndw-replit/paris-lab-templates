import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/derive";
import { useT } from "@/i18n";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-5 animate-rise">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground" data-testid="text-page-title">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, hint, actions, children, className, bodyClassName }: {
  title?: ReactNode; hint?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-xl border bg-card shadow-[0_1px_0_hsl(var(--border)),0_8px_24px_-16px_hsl(var(--primary)/0.18)]", className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-2.5 border-b border-border/70">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold tracking-tight">{title}</h2>}
            {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>
      )}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon, title, body, action, compact }: {
  icon: LucideIcon; title: string; body?: string; action?: ReactNode; compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center", compact ? "py-6" : "py-14")} data-testid="empty-state">
      <div className="relative mb-3">
        <div className="absolute inset-0 -m-2 rounded-full bg-accent/20 blur-md" />
        <div className="relative grid size-11 place-items-center rounded-full border border-dashed border-primary/30 bg-card text-primary">
          <Icon className="size-5" strokeWidth={1.6} />
        </div>
      </div>
      <p className="text-sm font-semibold">{title}</p>
      {body && <p className="text-xs text-muted-foreground mt-1 max-w-sm">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PersonAvatar({ name, size = "md", tone = "primary" }: { name: string; size?: "sm" | "md" | "lg"; tone?: "primary" | "accent" }) {
  const s = size === "sm" ? "size-6 text-[10px]" : size === "lg" ? "size-11 text-sm" : "size-8 text-[11px]";
  const c = tone === "accent" ? "bg-accent text-accent-foreground" : "bg-primary-soft text-primary border border-primary/15";
  return <span className={cn("inline-grid place-items-center rounded-full font-semibold shrink-0", s, c)}>{initials(name)}</span>;
}

export function SodNotice() {
  const { t } = useT();
  return (
    <div className="flex gap-2.5 rounded-lg border border-warning/30 bg-warning/8 px-3 py-2.5 text-xs text-foreground" data-testid="notice-sod">
      <ShieldAlert className="size-4 text-warning shrink-0 mt-px" />
      <span>{t("sod_notice")}</span>
    </div>
  );
}
