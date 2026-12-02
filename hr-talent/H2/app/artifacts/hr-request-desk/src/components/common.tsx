import { type ReactElement, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/context";
import { outcomeKey } from "@/lib/routing";
import type { PacketStatus, RouteId, TypedValue, AuditEntry } from "@/lib/types";
import { personName } from "@/lib/store";

/** Wraps a disabled control with a tooltip explaining why. */
export function Gated({ reason, children, side }: { reason?: string | null; children: ReactElement; side?: "top" | "bottom" | "left" | "right" }) {
  if (!reason) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent side={side} className="max-w-xs text-xs leading-snug">{reason}</TooltipContent>
    </Tooltip>
  );
}

const STATUS_STYLE: Record<PacketStatus, string> = {
  draft: "bg-secondary text-secondary-foreground border-border",
  submitted: "bg-accent/30 text-accent-foreground border-accent",
  approved: "bg-success/10 text-success border-success/30",
  rejected: "bg-destructive/10 text-destructive border-destructive/30",
};
const DOT: Record<PacketStatus, string> = {
  draft: "bg-muted-foreground",
  submitted: "bg-warning",
  approved: "bg-success",
  rejected: "bg-destructive",
};

export function StatusBadge({ status, className }: { status: PacketStatus; className?: string }) {
  const { t } = useT();
  const key = status;
  return (
    <motion.span
      key={key}
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 26 }}
      data-testid={`status-${key}`}
      className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium", STATUS_STYLE[key], className)}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", DOT[key])} />
      {t(`status.${key}`)}
    </motion.span>
  );
}

export function OutcomeBadge({ route }: { route: RouteId }) {
  const { t } = useT();
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full border border-primary/20 bg-primary/5 px-2 py-0.5 text-[11px] font-medium text-primary">
      {t(outcomeKey(route))}
    </span>
  );
}

export const ROUTE_TONE: Record<RouteId, { bar: string; chip: string }> = {
  handbook: { bar: "bg-[hsl(var(--chart-3))]", chip: "border-[hsl(var(--chart-3))]/40 text-primary bg-[hsl(var(--chart-3))]/10" },
  manager: { bar: "bg-primary", chip: "border-primary/30 text-primary bg-primary/[0.07]" },
  director: { bar: "bg-accent", chip: "border-accent text-accent-foreground bg-accent/25" },
  budget: { bar: "bg-[hsl(var(--chart-4))]", chip: "border-[hsl(var(--chart-4))]/40 text-[hsl(var(--chart-4))] bg-[hsl(var(--chart-4))]/10" },
};

export function RouteBadge({ route, className }: { route: RouteId; className?: string }) {
  const { t } = useT();
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-medium", ROUTE_TONE[route].chip, className)}>
      <span className={cn("h-2 w-0.5 rounded-full", ROUTE_TONE[route].bar)} />
      {t(`route.${route}`)}
    </span>
  );
}

export function NotProvided() {
  const { t } = useT();
  return <span className="text-muted-foreground italic">{t("common.notProvided")}</span>;
}

export function Dash() {
  return <span className="text-muted-foreground">—</span>;
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground" data-testid="text-page-title">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, body, action, className }: { icon: ReactNode; title: string; body?: string; action?: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}
      data-testid="empty-state"
    >
      <div className="relative mb-4">
        <div className="absolute inset-0 -m-3 rounded-full bg-accent/20" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-accent/60 bg-card text-primary">{icon}</div>
      </div>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {body && <p className="mt-1 max-w-md text-[13px] leading-relaxed text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const ini = name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span className={cn("inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary", className)}>
      {ini}
    </span>
  );
}

/** Renders typed audit values in the current language. */
export function useTypedFormat() {
  const { t, fmtEur, fmtNumber } = useT();
  const value = (v?: TypedValue): string => {
    if (!v) return "";
    switch (v.kind) {
      case "status": return t(`status.${v.value}`);
      case "route": return t(`route.${v.value}`);
      case "destination": return t(`dest.${v.value}`);
      case "role": return t(`role.${v.value}`);
      case "person": return personName(v.value) ?? t("common.unassigned");
      case "integrationStatus": return t(`intStatus.${v.value}`);
      case "text": return v.value;
      case "amount": return fmtEur(v.value);
      case "missing": return t(`missing.${v.value}`);
      case "count": return fmtNumber(v.value);
    }
  };
  const record = (e: AuditEntry) =>
    e.record === "@workspace" ? t("record.workspace") : e.record === "@audit" ? t("record.audit") : e.record;
  return { value, record };
}
