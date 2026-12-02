import { forwardRef, type ReactNode } from "react";
import { Lock, type LucideIcon } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { can, type PermAction, type PermContext, type PermResult } from "@/lib/permissions";
import type { BriefStatusOrNone, ReadinessLevel } from "@/lib/domain";
import type { IntegrationStatus, StageCode } from "@/data/types";
import type { TKey } from "@/i18n/translations";

/** Permission check bound to the current person, with a translated reason. */
export function usePerm() {
  const { me, role } = useWorkspace();
  const { t, tx } = useI18n();
  return (action: PermAction, ctx: PermContext = {}): PermResult & { reason?: string } => {
    const r = can(role, action, { personId: me.id, ...ctx });
    if (r.allowed) return r;
    const params: Record<string, string> = {};
    Object.entries(r.reasonParams ?? {}).forEach(([k, v]) => (params[k] = v.startsWith("role.") ? tx(v) : v));
    return { ...r, reason: r.reasonKey ? t(r.reasonKey, params) : undefined };
  };
}

type GuardedProps = ButtonProps & { perm: PermResult & { reason?: string }; extraDisabledReason?: string; tooltip?: string };

/** A button that stays visible when not allowed, disabled with an explanatory tooltip. */
export const GuardedButton = forwardRef<HTMLButtonElement, GuardedProps>(({ perm, extraDisabledReason, tooltip, disabled, className, ...rest }, ref) => {
  const reason = !perm.allowed ? perm.reason : extraDisabledReason;
  const isDisabled = !perm.allowed || !!extraDisabledReason || disabled;
  if (reason) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0} className={cn("inline-flex cursor-not-allowed", className?.includes("w-full") && "w-full")}>
            <Button ref={ref} disabled className={cn("pointer-events-none", className)} {...rest} />
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-[260px] text-xs">{reason}</TooltipContent>
      </Tooltip>
    );
  }
  const btn = <Button ref={ref} disabled={isDisabled} className={className} {...rest} />;
  if (tooltip)
    return (
      <Tooltip>
        <TooltipTrigger asChild>{btn}</TooltipTrigger>
        <TooltipContent className="text-xs">{tooltip}</TooltipContent>
      </Tooltip>
    );
  return btn;
});
GuardedButton.displayName = "GuardedButton";

const tone = {
  navy: "bg-primary/[0.07] text-primary border-primary/15",
  gold: "bg-accent/25 text-[hsl(38_60%_28%)] border-accent/60",
  green: "bg-[hsl(152_35%_92%)] text-[hsl(152_45%_26%)] border-[hsl(152_30%_80%)]",
  red: "bg-[hsl(4_70%_95%)] text-[hsl(4_60%_40%)] border-[hsl(4_60%_85%)]",
  grey: "bg-muted text-muted-foreground border-border",
  blue: "bg-[hsl(205_50%_94%)] text-[hsl(205_55%_30%)] border-[hsl(205_40%_82%)]",
} as const;
export type Tone = keyof typeof tone;

export function Pill({ children, t = "grey", dot, className, testId }: { children: ReactNode; t?: Tone; dot?: boolean; className?: string; testId?: string }) {
  return (
    <span data-testid={testId} className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-[1px] text-[11px] font-medium leading-[18px]", tone[t], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  );
}

const statusTone: Record<BriefStatusOrNone, Tone> = { draft: "blue", submitted: "gold", approved: "green", rejected: "red", not_started: "grey" };
export function BriefStatusBadge({ status, testId }: { status: BriefStatusOrNone; testId?: string }) {
  const { tx } = useI18n();
  return (
    <Pill t={statusTone[status]} dot testId={testId}>
      {tx(`status.${status}`)}
    </Pill>
  );
}

const readyTone: Record<ReadinessLevel, Tone> = { not_started: "grey", in_progress: "blue", at_risk: "red", ready: "green" };
export function ReadinessBadge({ level }: { level: ReadinessLevel }) {
  const { tx } = useI18n();
  return <Pill t={readyTone[level]}>{tx(`readiness.${level}`)}</Pill>;
}

const intTone: Record<IntegrationStatus, Tone> = { connected: "green", syncing: "blue", warning: "gold" };
export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const { tx } = useI18n();
  return (
    <Pill t={intTone[status]} dot>
      {tx(`integration.status.${status}`)}
    </Pill>
  );
}

export function StageBadge({ stage }: { stage: StageCode }) {
  const { tx } = useI18n();
  const map: Record<StageCode, Tone> = { negotiation: "gold", proposal_sent: "navy", qualified: "blue", discovery: "grey" };
  return <Pill t={map[stage]}>{tx(`stage.${stage}`)}</Pill>;
}

export function LockedMark({ label }: { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground/80 hover:text-primary" data-testid="icon-locked">
          <Lock className="h-3 w-3" />
        </span>
      </TooltipTrigger>
      <TooltipContent className="text-xs">{label}</TooltipContent>
    </Tooltip>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: string }) {
  return (
    <div className="rise mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <div className="label-caps mb-1">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-[-0.015em] text-foreground">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, hint, action, compact }: { icon: LucideIcon; title: string; hint?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cn("rise flex flex-col items-center justify-center text-center", compact ? "py-8" : "py-14")}>
      <div className="relative mb-3">
        <div className="absolute inset-0 -m-2 rounded-full border border-dashed border-accent/70" />
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/[0.06] text-primary">
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
        </div>
      </div>
      <div className="mt-1 text-[13.5px] font-medium text-foreground">{title}</div>
      {hint && <div className="mt-1 max-w-sm text-[12.5px] text-muted-foreground">{hint}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, actions, children, className, bodyClass }: { title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn("rounded-lg border border-card-border bg-card shadow-[0_1px_0_hsl(var(--primary)/0.03),0_8px_24px_-18px_hsl(var(--primary)/0.25)]", className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>}
            {subtitle && <p className="text-[11.5px] text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-1.5">{actions}</div>}
        </header>
      )}
      <div className={cn(bodyClass)}>{children}</div>
    </section>
  );
}

export function FilterLabel({ k }: { k: TKey }) {
  const { t } = useI18n();
  return <span className="label-caps">{t(k)}</span>;
}

export function PersonAvatar({ name, size = 24, tone: tn = "navy" }: { name: string; size?: number; tone?: "navy" | "gold" }) {
  const ini = name
    .split(" ")
    .filter(Boolean)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        tn === "navy" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground",
      )}
    >
      {ini || "–"}
    </span>
  );
}
