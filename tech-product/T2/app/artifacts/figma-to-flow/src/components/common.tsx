import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Lock } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useI18n, type TKey } from "@/i18n";
import { useStore, personById } from "@/store/store";
import { denyReason, type Permission } from "@/lib/permissions";

export function useCan(perm: Permission): TKey | null {
  const pid = useStore((s) => s.prefs.personId);
  return denyReason(personById(pid).role, perm);
}

/** A button that stays visible but disabled with a translated reason when not allowed. */
export function GateButton({ perm, block, children, disabled, ...rest }: ButtonProps & { perm?: Permission; block?: TKey | null }) {
  const { t } = useI18n();
  const pid = useStore((s) => s.prefs.personId);
  const reason = block ?? (perm ? denyReason(personById(pid).role, perm) : null);
  if (!reason) return <Button disabled={disabled} {...rest}>{children}</Button>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex cursor-not-allowed" data-testid={`gate-${rest["data-testid" as keyof typeof rest] ?? "action"}`}>
          <Button disabled {...rest} className={cn(rest.className, "pointer-events-none")}>
            <Lock className="h-3.5 w-3.5 opacity-70" />
            {children}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-[260px] text-xs">{t(reason)}</TooltipContent>
    </Tooltip>
  );
}

/** Inline notice shown above a form the current role can view but not change. */
export function ReadOnlyNotice({ reason, className }: { reason: TKey | null; className?: string }) {
  const { t } = useI18n();
  if (!reason) return null;
  return (
    <div className={cn("flex items-start gap-2 rounded-md border border-border bg-muted/50 px-3 py-2 text-[12px] text-muted-foreground", className)} role="note" data-testid="text-readonly-notice">
      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t(reason)}
    </div>
  );
}

type Tone = "neutral" | "info" | "warn" | "danger" | "ok" | "accent" | "muted";
const toneCls: Record<Tone, string> = {
  neutral: "bg-primary/[0.07] text-primary ring-primary/15",
  info: "bg-sky-700/[0.08] text-sky-900 ring-sky-800/15",
  warn: "bg-accent/30 text-[hsl(32_70%_28%)] ring-accent/60",
  danger: "bg-destructive/[0.08] text-destructive ring-destructive/20",
  ok: "bg-emerald-700/[0.09] text-emerald-800 ring-emerald-800/20",
  accent: "bg-accent text-accent-foreground ring-accent",
  muted: "bg-muted text-muted-foreground ring-border",
};
const dotCls: Record<Tone, string> = {
  neutral: "bg-primary", info: "bg-sky-700", warn: "bg-[hsl(36_80%_45%)]", danger: "bg-destructive",
  ok: "bg-emerald-600", accent: "bg-accent-foreground", muted: "bg-muted-foreground/60",
};

export const TONES: Record<string, Tone> = {
  open: "danger", in_progress: "warn", resolved: "ok",
  low: "muted", medium: "info", high: "warn", critical: "danger",
  received: "neutral", scheduled: "info", on_the_way: "warn", on_site: "accent", completed: "ok", cancelled: "muted",
  pass: "ok", fail: "danger", not_checked: "muted",
  draft: "muted", submitted: "info", approved: "ok", rejected: "danger",
  success: "ok", partial: "warn", failed: "danger", not_run: "muted",
  invited: "muted", confirmed: "info", no_show: "danger",
  connected: "ok", syncing: "info", warning: "warn",
};

export function Badge2({ code, label, className, testId }: { code: string; label: string; className?: string; testId?: string }) {
  const tone = TONES[code] ?? "neutral";
  return (
    <span data-testid={testId} className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset", toneCls[tone], className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", dotCls[tone])} />
      {label}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: string; subtitle?: string; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 fade-up">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</div>}
        <h1 className="text-[22px] font-semibold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="mt-0.5 max-w-3xl text-[13px] text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, subtitle, actions, children, className, bodyClass }: { title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn("rounded-lg border border-card-border bg-card shadow-[0_1px_0_hsl(var(--border)),0_8px_24px_-18px_hsl(var(--primary)/0.35)] fade-up", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
          <div className="min-w-0">
            {title && <h2 className="text-[13px] font-semibold text-foreground">{title}</h2>}
            {subtitle && <p className="text-[12px] text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn("p-4", bodyClass)}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center fade-up" data-testid="empty-state">
      <div className="relative mb-3 grid h-12 w-12 place-items-center rounded-xl border border-dashed border-primary/30 bg-primary/[0.04] text-primary">
        {icon}
        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-card" />
      </div>
      <div className="text-sm font-semibold text-foreground">{title}</div>
      {body && <p className="mt-1 max-w-sm text-[12.5px] text-muted-foreground">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export type SortDir = "asc" | "desc";
export function useSort<T>(rows: T[], initial: string, getters: Record<string, (r: T) => string | number>, initialDir: SortDir = "asc") {
  const [key, setKey] = useState(initial);
  const [dir, setDir] = useState<SortDir>(initialDir);
  const sorted = useMemo(() => {
    const g = getters[key];
    if (!g) return rows;
    return [...rows].sort((a, b) => {
      const x = g(a), y = g(b);
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return dir === "asc" ? c : -c;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, key, dir]);
  const toggle = (k: string) => { if (k === key) setDir(dir === "asc" ? "desc" : "asc"); else { setKey(k); setDir("asc"); } };
  return { sorted, key, dir, toggle };
}

export function SortTh({ label, k, sort, className }: { label: string; k: string; sort: { key: string; dir: SortDir; toggle: (k: string) => void }; className?: string }) {
  const active = sort.key === k;
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th className={cn("h-8 px-3 text-left align-middle text-[11px] font-semibold uppercase tracking-wider text-muted-foreground", className)}>
      <button type="button" onClick={() => sort.toggle(k)} data-testid={`sort-${k}`} className={cn("group inline-flex items-center gap-1 transition-colors hover:text-foreground", active && "text-foreground")}>
        {label}
        <Icon className={cn("h-3 w-3 transition-opacity", active ? "opacity-100" : "opacity-30 group-hover:opacity-70")} />
      </button>
    </th>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cn("h-8 px-3 text-left align-middle text-[11px] font-semibold uppercase tracking-wider text-muted-foreground", className)}>{children}</th>;
}

export function Avatar2({ name, className }: { name: string | null; className?: string }) {
  const initials = name ? name.split(" ").map((p) => p[0]).slice(0, 2).join("") : "–";
  return (
    <span className={cn("inline-grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold", name ? "bg-primary text-primary-foreground" : "border border-dashed border-muted-foreground/40 text-muted-foreground", className)}>
      {initials}
    </span>
  );
}

export function Field({ label, children, error, hint }: { label: string; children: ReactNode; error?: string | null; hint?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-[11.5px] font-medium text-muted-foreground">{label}</span>
      {children}
      {error ? <span className="block text-[11.5px] font-medium text-destructive fade-up" role="alert">{error}</span> : hint ? <span className="block text-[11px] text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("font-mono text-[11.5px] tracking-tight", className)}>{children}</span>;
}

