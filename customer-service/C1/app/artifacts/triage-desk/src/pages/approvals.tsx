import { useMemo, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { ClipboardCheck, FileText, MousePointerClick } from "lucide-react";
import { ApprovalActions, ItemHistory, ReadyBanner } from "@/components/approval";
import { EmptyState, Initials, NativeSelect, PageHeader, Panel, ScopeLabel, StatusBadge, WaitCell } from "@/components/kit";
import { useI18n } from "@/i18n";
import { useStore, type ApprovalRef } from "@/lib/store";
import type { ApprovalItem, Ticket } from "@/data/seed";
import { cn } from "@/lib/utils";

interface Row { ref: ApprovalRef; audience: string; item: ApprovalItem; tickets: Ticket[]; title: string }

export default function Approvals() {
  const { t, fmtTime } = useI18n();
  const { state } = useStore();
  const search = useSearch();
  const [location, setLocation] = useLocation();
  const selected = new URLSearchParams(search).get("item");
  const [author, setAuthor] = useState("");
  const [status, setStatus] = useState("");

  const all = useMemo<Row[]>(() => [
    ...state.problems.map((p) => ({
      ref: { kind: "update" as const, id: p.id }, item: p.update, title: p.title,
      audience: t("ap.schools", { n: p.linkedTicketIds.length }), tickets: state.tickets.filter((x) => p.linkedTicketIds.includes(x.id)),
    })),
    ...state.tickets.map((x) => ({ ref: { kind: "reply" as const, id: x.id }, item: x.reply, title: x.subject, audience: x.customer, tickets: [x] })),
  ].filter((r) => r.item.text.trim() || r.item.status !== "draft")
    .sort((a, b) => Number(b.item.status === "submitted") - Number(a.item.status === "submitted") || a.item.due.localeCompare(b.item.due)), [state, t]);
  const authors = [...new Set(all.map((r) => r.item.createdBy).filter(Boolean))] as string[];
  const rows = all.filter((r) => (!author || r.item.createdBy === author) && (!status || r.item.status === status));
  const sel = all.find((r) => r.ref.id === selected);
  const pick = (id: string) => setLocation(`${location}?item=${id}`);

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader title={t("ap.title")} subtitle={t("ap.subtitle")} eyebrow={<ScopeLabel>{t("ap.scope", { n: all.length, p: state.problems.length })}</ScopeLabel>}
        actions={<>
          <NativeSelect data-testid="select-filter-author" value={author} onChange={(e) => setAuthor(e.target.value)} className="w-44">
            <option value="">{t("ap.allAuthors")}</option>{authors.map((a) => <option key={a} value={a}>{a}</option>)}
          </NativeSelect>
          <NativeSelect data-testid="select-filter-approval-status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
            <option value="">{t("ap.allStatuses")}</option>{(["draft", "submitted", "approved", "rejected"] as const).map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
          </NativeSelect>
        </>} />
      {all.length === 0 ? <Panel><EmptyState icon={ClipboardCheck} title={t("ap.emptyTitle")} body={t("ap.emptyBody")} /></Panel> : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Panel className="rise self-start overflow-hidden">
            {rows.length === 0 ? <EmptyState icon={ClipboardCheck} title={t("tk.emptyTitle")} /> : (
              <table className="w-full text-[13px]">
                <thead className="bg-muted/80 text-[11.5px] text-muted-foreground"><tr>{[t("ap.record"), t("ap.audience"), t("ap.author"), t("ap.due"), t("ap.status")].map((h) => <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.ref.id} data-testid={`row-approval-${r.ref.id}`} onClick={() => pick(r.ref.id)}
                      className={cn("cursor-pointer border-b border-border/70 transition-colors last:border-0 hover:bg-muted/50", selected === r.ref.id && "bg-[hsl(var(--brand-accent-soft))]/70")}>
                      <td className="relative px-3 py-2.5 font-mono text-[12px] font-semibold text-primary">
                        {selected === r.ref.id && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-accent" />}{r.ref.id}
                      </td>
                      <td className="max-w-[180px] truncate px-3 py-2.5">{r.audience}</td>
                      <td className="px-3 py-2.5 text-[12.5px]">{r.item.createdBy ?? "—"}</td>
                      <td className="px-3 py-2.5 tnum text-[12.5px]">{fmtTime(r.item.due)}</td>
                      <td className="px-3 py-2.5"><StatusBadge status={r.item.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
          <Panel className="rise lg:sticky lg:top-[72px] self-start" key={sel?.ref.id ?? "none"}>
            {!sel ? <EmptyState icon={MousePointerClick} title={t("ap.select")} /> : (
              <div className="space-y-4 p-5">
                <div>
                  <div className="flex items-center gap-2 text-[12px]"><span className="font-mono font-semibold text-primary">{sel.ref.id}</span><span className="text-muted-foreground">· {t(`rec.${sel.ref.kind}`)}</span><StatusBadge status={sel.item.status} className="ml-auto" /></div>
                  <h2 className="mt-1 text-[16px] font-semibold">{sel.title}</h2>
                  <div className="mt-1 flex items-center gap-2 text-[12px] text-muted-foreground"><Initials name={sel.item.createdBy ?? "?"} className="h-5 w-5 text-[9px]" />{sel.item.createdBy} · {t("ap.audience")}: {sel.audience} · {t("common.due")} {fmtTime(sel.item.due)}</div>
                </div>
                {sel.item.status === "approved" && <ReadyBanner />}
                {sel.item.status === "rejected" && sel.item.rejectionReason && (
                  <div className="rounded-lg border border-[hsl(4_50%_85%)] bg-[hsl(4_70%_97%)] p-3 text-[12.5px]"><b className="text-[hsl(4_60%_38%)]">{t("rp.rejectedBy", { person: sel.item.decidedBy ?? "" })}:</b> {sel.item.rejectionReason}</div>
                )}
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"><FileText className="h-3.5 w-3.5" />{t("ap.fullText")}</div>
                  <div data-testid="text-approval-body" className="max-h-[320px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-background p-4 text-[13px] leading-relaxed scroll-thin">{sel.item.text || "—"}</div>
                </div>
                <ApprovalActions refItem={sel.ref} />
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("ap.sourceTickets")} · {sel.tickets.length}</div>
                  <div className="max-h-56 overflow-y-auto rounded-lg border border-border scroll-thin">
                    {sel.tickets.map((x) => (
                      <button key={x.id} onClick={() => setLocation(`${location}?item=${sel.ref.id}&ticket=${x.id}`)} className="flex w-full items-center gap-3 border-b border-border/60 px-3 py-2 text-left text-[12.5px] last:border-0 hover:bg-muted/50">
                        <span className="font-mono text-[11.5px] text-primary">{x.id}</span><span className="flex-1 truncate">{x.customer} · {x.site}</span><WaitCell hours={x.waitingHours} />
                      </button>
                    ))}
                  </div>
                </div>
                <ItemHistory recordType={sel.ref.kind} id={sel.ref.id} />
              </div>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
