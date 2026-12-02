import type { ReactElement, ReactNode } from "react";
import { AlertTriangle, CheckCircle2, CircleDashed, Clock, ShieldAlert, Sparkles, XCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { can, denyReason, type Action } from "@/lib/permissions";
import { useT, type TKey } from "@/i18n/translations";
import { useCurrentPerson } from "@/store";
import type { CheckName, Progress, Proposal, Skill } from "@/data/seed";
import type { CheckResult, CheckStatus } from "@/lib/checks";
import { minutesToDeadline } from "@/lib/clock";

export function usePermission() {
  const me = useCurrentPerson();
  const t = useT();
  return {
    me,
    can: (a: Action) => can(me.role, a),
    reason: (a: Action) => {
      const r = denyReason(me.role, a);
      if (!r) return "";
      if (r.key === "perm.readOnly") return t("perm.readOnly");
      return t("perm.notAllowed", { action: t(`action.${a}` as TKey).toLowerCase() });
    },
  };
}

/** Wraps a (possibly disabled) control with a tooltip explaining why it is disabled. */
export function Gate({ blocked, reason, children, className }: { blocked: boolean; reason?: string; children: ReactElement; className?: string }) {
  if (!blocked || !reason) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn("inline-flex cursor-not-allowed", className)}>
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[260px] text-xs">{reason}</TooltipContent>
    </Tooltip>
  );
}

export function PageHeader({ title, subtitle, children, eyebrow }: { title: string; subtitle?: string; children?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
      <div className="min-w-0 rise">
        {eyebrow && <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-primary" data-testid="text-page-title">
          {title}
        </h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, hint }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; hint?: string }) {
  return (
    <section className={cn("rounded-lg border border-card-border bg-card shadow-[0_1px_0_hsl(var(--primary)/0.04)]", className)}>
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
          <div className="min-w-0">
            <h2 className="text-[13px] font-semibold text-primary">{title}</h2>
            {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("font-mono text-[12px] tracking-tight", className)}>{children}</span>;
}

const progressTone: Record<Progress, string> = {
  planned: "bg-secondary text-secondary-foreground border-border",
  ready: "bg-[hsl(var(--chart-4)/0.12)] text-[hsl(var(--chart-4))] border-[hsl(var(--chart-4)/0.3)]",
  in_progress: "bg-accent/25 text-accent-foreground border-accent/60",
  done: "bg-pass/10 text-pass border-pass/30",
};
export function ProgressPill({ value }: { value: Progress }) {
  const t = useT();
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium", progressTone[value])}>
      {value === "in_progress" && <span className="pulse-dot size-1.5 rounded-full bg-[hsl(var(--pending))]" />}
      {t(`progress.${value}` as TKey)}
    </span>
  );
}

export function ProposalStatusPill({ p }: { p: Proposal }) {
  const t = useT();
  const unresolved = p.status === "approved" && (p.applied?.unresolved.length ?? 0) > 0;
  const tone = unresolved
    ? "bg-fail/10 text-fail border-fail/40"
    : {
        draft: "bg-secondary text-secondary-foreground border-border border-dashed",
        submitted: "bg-accent/30 text-accent-foreground border-accent",
        approved: "bg-pass/10 text-pass border-pass/30",
        rejected: "bg-muted text-muted-foreground border-border line-through decoration-1",
      }[p.status];
  return (
    <span data-testid={`status-proposal-${p.id}`} className={cn("inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium", tone)}>
      {unresolved ? t("status.approvedUnresolved") : t(`status.${p.status}` as TKey)}
    </span>
  );
}

export function CheckIcon({ status, className }: { status: CheckStatus; className?: string }) {
  if (status === "pass") return <CheckCircle2 className={cn("size-4 text-pass", className)} />;
  if (status === "pending") return <Clock className={cn("size-4 text-pending", className)} />;
  return <XCircle className={cn("size-4 text-fail", className)} />;
}

export function CheckPill({ status }: { status: CheckStatus }) {
  const t = useT();
  const tone = { pass: "bg-pass/10 text-pass", fail: "bg-fail/10 text-fail", pending: "bg-pending/10 text-pending" }[status];
  return <span className={cn("inline-flex items-center rounded px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide", tone)}>{t(`checkStatus.${status}` as TKey)}</span>;
}

export function useExplain() {
  const t = useT();
  return (r: CheckResult) => t(`ck.${r.code}` as TKey, r.params);
}

export function ConflictBadge({ reason, className }: { reason: CheckName | null; className?: string }) {
  const t = useT();
  if (!reason) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded bg-fail px-1.5 py-0.5 text-[10px] font-semibold text-white", className)}>
      <AlertTriangle className="size-3" />
      {t(`reason.${reason}` as TKey)}
    </span>
  );
}

export function SkillLabel({ skill }: { skill: Skill | string }) {
  const t = useT();
  return <>{t(`skill.${skill}` as TKey)}</>;
}

export function AiTag() {
  const t = useT();
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-accent bg-accent/20 px-1.5 py-0.5 text-[10px] font-semibold text-accent-foreground">
      <Sparkles className="size-3" />
      {t("pe.aiTag")}
    </span>
  );
}

export function EmptyState({ title, body, icon, action }: { title: string; body?: string; icon?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center rise" data-testid="empty-state">
      <div className="relative mb-2 grid size-14 place-items-center rounded-full border border-dashed border-primary/25 bg-background">
        <div className="absolute inset-1.5 rounded-full border border-accent/50" />
        <div className="text-primary/70">{icon ?? <CircleDashed className="size-5" />}</div>
      </div>
      <div className="text-sm font-semibold text-primary">{title}</div>
      {body && <p className="max-w-sm text-[12.5px] text-muted-foreground">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function SodNotice({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-accent bg-accent/15 px-3 py-2 text-[12.5px] text-accent-foreground" data-testid="notice-sod">
      <ShieldAlert className="mt-0.5 size-4 shrink-0" />
      <span className="font-medium">{text}</span>
    </div>
  );
}

export function formatRemaining(mins: number, lang: "en" | "fr") {
  const h = Math.floor(Math.abs(mins) / 60);
  const m = Math.abs(mins) % 60;
  return lang === "fr" ? `${h} h ${String(m).padStart(2, "0")}` : `${h}h ${String(m).padStart(2, "0")}m`;
}

export function DeadlineCell({ deadline, lang, closed }: { deadline: string; lang: "en" | "fr"; closed?: boolean }) {
  const t = useT();
  const mins = minutesToDeadline(deadline);
  return (
    <div className="leading-tight">
      <Mono className="text-foreground">18:00</Mono>
      {!closed && (
        <div className={cn("text-[11px]", mins < 0 ? "text-fail" : mins < 120 ? "text-pending" : "text-muted-foreground")}>
          {mins < 0 ? t("common.passedDeadline") : t("common.left", { t: formatRemaining(mins, lang) })}
        </div>
      )}
    </div>
  );
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const i = name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2);
  return <span className={cn("grid size-7 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-accent", className)}>{i}</span>;
}
