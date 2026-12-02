import { motion } from "framer-motion";
import { Inbox, Stamp } from "lucide-react";
import { EmptyState, Initials, OutcomeBadge, PageHeader, ROUTE_TONE, StatusBadge } from "@/components/common";
import { DecisionButtons, SodLine, SodNotice } from "@/components/actions/decision";
import { AllowanceButton, ConfirmDirectorButton, EditRoutingButton } from "@/components/actions/route-actions";
import { useDrawer } from "@/components/drawer-context";
import { useT } from "@/i18n/context";
import { personName, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/lib/types";

export default function RoutingBoard() {
  const { t, fmtEur, fmtDateTime } = useT();
  const { state } = useStore();
  const { open } = useDrawer();
  const submitted = state.requests.filter((r) => state.packets[r.id].status === "submitted");

  return (
    <div>
      <PageHeader title={t("routing.title")} subtitle={t("routing.subtitle")} />

      <section className="mb-5 overflow-hidden rounded-lg border border-accent/70 bg-card">
        <div className="flex items-center justify-between border-b border-border bg-accent/15 px-5 py-3">
          <div className="flex items-center gap-2">
            <Stamp className="h-4 w-4 text-accent-foreground" />
            <h2 className="text-[14px] font-semibold">{t("routing.review")}</h2>
            <span className="rounded-full bg-primary px-2 text-[11px] font-semibold tabular-nums text-primary-foreground" data-testid="text-review-count">{submitted.length}</span>
          </div>
          <p className="text-[12px] text-muted-foreground">{t("routing.reviewSub")}</p>
        </div>
        {submitted.length === 0 ? (
          <EmptyState icon={<Inbox className="h-5 w-5" />} title={t("routing.reviewEmptyTitle")} body={t("routing.reviewEmptyBody")} className="py-8" />
        ) : (
          <ul>
            {submitted.map((r, i) => {
              const p = state.packets[r.id];
              return (
                <motion.li key={r.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                  className="grid grid-cols-[1fr_auto] gap-4 border-b border-border/60 px-5 py-3.5 last:border-0" data-testid={`review-${r.id}`}>
                  <div className="min-w-0 space-y-1">
                    <button type="button" onClick={() => open(r.id, "packet")} className="flex items-center gap-2 text-left hover:underline">
                      <span className="id-mono text-primary">{r.id}</span>
                      <span className="text-[13px] font-medium">{r.employee}</span>
                      <span className="text-[12px] text-muted-foreground">· {t(`route.${r.route}`)} · {t(`dest.${p.destination}`)}</span>
                    </button>
                    <p className="line-clamp-2 text-[12.5px] text-foreground/80">{p.text}</p>
                    <p className="text-[11.5px] text-muted-foreground">{t("packet.submittedBy", { name: personName(p.submittedBy) ?? "", time: p.submittedAt ? fmtDateTime(p.submittedAt) : "" })}</p>
                    <SodLine packet={p} />
                    <SodNotice packet={p} />
                  </div>
                  <div className="flex items-start"><DecisionButtons req={r} packet={p} /></div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {ROUTES.map((route) => {
          const items = state.requests.filter((r) => r.route === route);
          return (
            <section key={route} className="flex min-h-[200px] flex-col rounded-lg border border-border bg-muted/40" data-testid={`lane-${route}`}>
              <header className="flex items-center justify-between px-3.5 pb-2 pt-3">
                <div className="flex items-center gap-2">
                  <span className={cn("h-3.5 w-1 rounded-full", ROUTE_TONE[route].bar)} />
                  <h3 className="text-[13px] font-semibold">{t(`route.${route}`)}</h3>
                </div>
                <span className="rounded-md bg-card px-1.5 text-[12px] font-semibold tabular-nums text-primary" data-testid={`text-lane-count-${route}`}>{items.length}</span>
              </header>
              <div className="flex-1 space-y-2 px-2.5 pb-3">
                {items.length === 0 && <p className="px-1 py-6 text-center text-[12px] italic text-muted-foreground">{t("routing.laneEmpty")}</p>}
                {items.map((r, i) => {
                  const p = state.packets[r.id];
                  return (
                    <motion.div key={r.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3) }}
                      role="button" tabIndex={0} onClick={() => open(r.id)} onKeyDown={(e) => { if (e.key === "Enter") open(r.id); }}
                      className="cursor-pointer rounded-md border border-border bg-card p-3 shadow-[0_1px_0_hsl(var(--border))] transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_8px_20px_-14px_hsl(var(--primary)/0.5)]"
                      data-testid={`card-${r.id}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="id-mono text-primary">{r.id}</span>
                        {r.amountEur !== null && <span className="text-[12px] font-semibold tabular-nums">{fmtEur(r.amountEur)}</span>}
                      </div>
                      <p className="mt-1 text-[13px] font-medium">{r.employee}</p>
                      <p className="text-[11.5px] text-muted-foreground">{t(`type.${r.type}`)}</p>
                      <div className="mt-2 flex items-center gap-1.5 text-[11.5px]">
                        {r.handler ? <Initials name={personName(r.handler)!} className="h-5 w-5 text-[9px]" /> : <span className="h-5 w-5 rounded-full border border-dashed border-muted-foreground/40" />}
                        <span className={r.handler ? "" : "text-muted-foreground"}>{personName(r.handler) ?? t("common.unassigned")}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1">
                        <StatusBadge status={p.status} />
                        {p.status === "approved" && <OutcomeBadge route={r.route} />}
                      </div>
                      {r.route === "budget" && (
                        <p className="mt-2 text-[11.5px]">
                          <span className="text-muted-foreground">{t("missing.remainingAllowance")}: </span>
                          {r.allowance ? <span className="font-medium">{fmtEur(r.allowance.remaining)}</span> : <span className="font-medium text-warning">{t("common.notConfirmed")}</span>}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border/60 pt-2.5" onClick={(e) => e.stopPropagation()}>
                        <EditRoutingButton req={r} variant="ghost" />
                        {r.type === "training" && r.route === "budget" && <AllowanceButton req={r} variant="ghost" />}
                        <ConfirmDirectorButton req={r} />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
