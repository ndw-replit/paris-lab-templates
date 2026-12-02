import { useEffect, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { AlertTriangle, ArrowUpRight, Building2, Clock, Info, Layers, MapPin, User } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ChannelTag, GatedButton, OwnerSelect, PriorityTag, StageBadge, StatusBadge, EmptyState } from "@/components/kit";
import { ApprovalActions, ItemEditor, ItemHistory } from "@/components/approval";
import { useI18n } from "@/i18n";
import { useStore } from "@/lib/store";
import { isRisk } from "@/data/seed";

export function useTicketParam() {
  const search = useSearch();
  const [location, setLocation] = useLocation();
  const id = new URLSearchParams(search).get("ticket");
  return {
    id,
    open: (tid: string) => {
      const p = new URLSearchParams(search); p.set("ticket", tid);
      setLocation(`${location}?${p.toString()}`);
    },
    close: () => {
      const p = new URLSearchParams(search); p.delete("ticket");
      const q = p.toString();
      setLocation(q ? `${location}?${q}` : location);
    },
  };
}

export function TicketDrawer() {
  const { id, close } = useTicketParam();
  const { t, fmtTime, fmtHours } = useI18n();
  const store = useStore();
  const ticket = store.state.tickets.find((x) => x.id === id);
  const problem = ticket ? store.state.problems.find((p) => p.linkedTicketIds.includes(ticket.id)) : undefined;
  const [note, setNote] = useState("");
  const [tab, setTab] = useState("ticket");
  useEffect(() => { setNote(ticket?.triageNote ?? ""); }, [ticket?.id, ticket?.triageNote]);
  useEffect(() => { setTab("ticket"); }, [id]);

  return (
    <Sheet open={!!ticket} onOpenChange={(o) => !o && close()}>
      <SheetContent side="right" className="w-full overflow-y-auto border-l border-border bg-background p-0 sm:max-w-[620px] scroll-thin">
        {ticket && (
          <>
            <SheetHeader className="space-y-2 border-b border-border bg-card px-6 pb-4 pt-6 text-left">
              <div className="flex items-center gap-2 text-[12px]">
                <span className="font-mono font-semibold text-primary">{ticket.id}</span>
                <span className="text-muted-foreground">·</span>
                <span className="text-muted-foreground">{ticket.category}</span>
                {isRisk(ticket) && <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(12_70%_95%)] px-2 py-0.5 text-[11px] font-medium text-[hsl(12_60%_40%)]"><AlertTriangle className="h-3 w-3" />{t("dr.riskFlag")}</span>}
              </div>
              <SheetTitle className="text-lg leading-snug">{ticket.subject}</SheetTitle>
              <SheetDescription className="flex flex-wrap items-center gap-3 text-[12px]">
                <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{ticket.customer}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{ticket.site}</span>
                <span className="inline-flex items-center gap-1 tnum"><Clock className="h-3.5 w-3.5" />{fmtHours(ticket.waitingHours)}</span>
                <StatusBadge status={ticket.reply.status} />
              </SheetDescription>
            </SheetHeader>
            <Tabs value={tab} onValueChange={setTab} className="px-6 py-4">
              <TabsList className="mb-4 bg-muted">
                <TabsTrigger value="ticket" data-testid="tab-ticket">{t("dr.tabTicket")}</TabsTrigger>
                <TabsTrigger value="reply" data-testid="tab-reply">{t("dr.tabReply")}</TabsTrigger>
                <TabsTrigger value="problem" data-testid="tab-problem">{t("dr.tabProblem")}</TabsTrigger>
              </TabsList>

              <TabsContent value="ticket" className="space-y-5">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border border-border bg-card p-4 text-[13px]">
                  {[
                    [t("dr.customer"), ticket.customer], [t("dr.site"), ticket.site],
                    [t("dr.contact"), ticket.contact], [t("tk.category"), ticket.category],
                    [t("dr.created"), `${fmtTime(ticket.createdAt)} · 27/11/2026`], [t("tk.channel"), <ChannelTag key="c" channel={ticket.channel} />],
                    [t("dr.waiting"), <span key="w" className="tnum font-semibold">{fmtHours(ticket.waitingHours)} <span className="font-normal text-muted-foreground">· {t("dr.waitingNote")}</span></span>],
                    [t("dr.sourcePriority"), <PriorityTag key="p" priority={ticket.priority} />],
                  ].map(([k, v], i) => (
                    <div key={i} className="min-w-0"><dt className="text-[11px] uppercase tracking-wider text-muted-foreground">{k}</dt><dd className="mt-0.5 truncate">{v}</dd></div>
                  ))}
                </dl>
                <div className="flex items-start gap-2 rounded-lg bg-secondary px-3 py-2 text-[12px] text-secondary-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t("dr.priorityNote")}</div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium"><User className="h-3.5 w-3.5" />{t("dr.changeOwner")}</label>
                  <OwnerSelect testId="select-ticket-owner" kind="ticket" value={ticket.owner} onChange={(v) => store.setTicketOwner(ticket.id, v)} className="w-64" />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium">{t("dr.triageNote")}</label>
                  <Textarea data-testid="input-triage-note" value={note} onChange={(e) => setNote(e.target.value)} disabled={!store.can("ticket.editTriage")}
                    placeholder={t("dr.triagePh")} className="min-h-[96px] bg-card text-[13px]" />
                  <div className="mt-2 flex justify-end">
                    <GatedButton perm="ticket.editTriage" size="sm" variant="outline" disabled={note === ticket.triageNote} data-testid="button-save-note"
                      onClick={() => store.saveTriageNote(ticket.id, note)}>{t("dr.saveNote")}</GatedButton>
                  </div>
                </div>
                <ItemHistory recordType="ticket" id={ticket.id} />
              </TabsContent>

              <TabsContent value="reply" className="space-y-5">
                <ItemEditor refItem={{ kind: "reply", id: ticket.id }} buildInput={() => ({
                  id: ticket.id, channel: ticket.channel, category: ticket.category, subject: ticket.subject, waitingHours: ticket.waitingHours,
                  priority: ticket.priority, customerName: `${ticket.contact} (contact), ${ticket.customer}`, site: ticket.site, triageNote: ticket.triageNote || undefined,
                })} />
                {(store.role === "lead" || ticket.reply.status === "submitted") && (
                  <div className="rounded-lg border border-border bg-card p-3"><ApprovalActions refItem={{ kind: "reply", id: ticket.id }} /></div>
                )}
                <ItemHistory recordType="reply" id={ticket.id} />
              </TabsContent>

              <TabsContent value="problem">
                {problem ? (
                  <div className="rounded-lg border border-border bg-card p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12px] font-semibold text-primary">{problem.id}</span>
                      <StageBadge stage={problem.stage} />
                    </div>
                    <div className="mt-1.5 text-[15px] font-semibold">{problem.title}</div>
                    <div className="mt-0.5 text-[12px] text-muted-foreground">{problem.fault}</div>
                    <div className="mt-3 grid grid-cols-3 gap-3 text-[12px]">
                      <div><div className="text-muted-foreground">{t("pr.linked")}</div><div className="tnum font-semibold">{problem.linkedTicketIds.length}</div></div>
                      <div><div className="text-muted-foreground">{t("pr.owner")}</div><div className="font-medium">{problem.owner ?? t("common.unassigned")}</div></div>
                      <div><div className="text-muted-foreground">{t("pr.causeStatus")}</div><div className="font-medium">{t("cause.unconfirmed")}</div></div>
                    </div>
                    <p className="mt-3 rounded bg-muted p-2.5 text-[12px] leading-relaxed">{problem.investigationNotes}</p>
                    <Link href={`/problems/${problem.id}`} data-testid="link-open-problem" className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                      {t("dr.openProblem")}<ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : <EmptyState icon={Layers} title={t("dr.noProblem")} body={t("dr.noProblemBody")} />}
              </TabsContent>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
