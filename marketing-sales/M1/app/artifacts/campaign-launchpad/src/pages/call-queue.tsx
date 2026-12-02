import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, EmptyState, Gate, LeadId, OutcomeBadge, PackStatusBadge, PageHeader, Panel } from "@/components/common";
import { CallDateInput, OwnerSelect } from "@/components/lead-controls";
import { PackEditor, PackReview } from "@/components/pack-drawers";
import { useI18n } from "@/i18n";
import { useStore } from "@/store";
import { can, type PermResult } from "@/lib/permissions";
import { scoreLead, topFive } from "@/lib/scoring";
import { CURRENT_WEEK, WEEKS, type WeekCode } from "@/lib/clock";
import { useToast } from "@/hooks/use-toast";
import type { PackStatus } from "@/store/types";
import { CalendarCheck, FilePlus2, FileSearch, FolderOpen, Inbox, PencilLine, Scale } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUSES: PackStatus[] = ["draft", "submitted", "approved", "rejected"];

export default function CallQueue() {
  const { state, person, personById, recordMeeting, createPack } = useStore();
  const { t, num, date, dateTime } = useI18n();
  const { toast } = useToast();
  const search = useSearch();
  const [, navigate] = useLocation();
  const [week, setWeek] = useState<WeekCode>(CURRENT_WEEK);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editId, setEditId] = useState<string | null>(null);
  const [reviewId, setReviewId] = useState<string | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(search);
    const w = p.get("week");
    if (w === "W47" || w === "W48" || w === "W49") setWeek(w);
    const packId = p.get("pack");
    const pack = state.packs.find((x) => x.id === packId);
    if (pack) {
      if (pack.status === "submitted" || pack.status === "approved") setReviewId(pack.id);
      else setEditId(pack.id);
    }
    // only react to URL changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const leadsById = useMemo(() => new Map(state.leads.map((l) => [l.id, l])), [state.leads]);
  const pack = state.packs.find((p) => p.week === week);
  const wk = WEEKS.find((w) => w.code === week)!;
  const statusMatches = statusFilter === "all" || pack?.status === statusFilter;
  const rows = pack
    ? pack.openers.map((o) => ({ lead: leadsById.get(o.leadId)!, opener: o })).filter((r) => r.lead)
    : topFive(state.leads.filter((l) => l.campaignId === "cmp-schools")).map((r) => ({ lead: r.lead, opener: null }));
  const packs = state.packs.filter((p) => statusFilter === "all" || p.status === statusFilter).sort((a, b) => b.week.localeCompare(a.week));
  const createPerm: PermResult = person.role === "campaign_manager" ? { ok: true } : { ok: false, reason: person.role === "audit" ? "readOnly" : "onlyCampaignManager" };
  const meetPerm = can(person, "update_outcome");

  const closeDrawers = () => { setEditId(null); setReviewId(null); if (search.includes("pack=")) navigate(`/call-queue?week=${week}`, { replace: true }); };

  return (
    <div>
      <PageHeader
        eyebrow={t("queue.eyebrow")}
        title={t("nav.callQueue")}
        description={t("queue.description")}
        actions={
          <>
            <Select value={week} onValueChange={(v) => setWeek(v as WeekCode)}>
              <SelectTrigger className="h-9 w-[270px] bg-card" data-testid="filter-week"><SelectValue /></SelectTrigger>
              <SelectContent>
                {WEEKS.map((w) => <SelectItem key={w.code} value={w.code}>{w.code} · {date(w.start)} - {date(w.end)}{w.code === CURRENT_WEEK ? ` · ${t("queue.current")}` : ""}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-[170px] bg-card" data-testid="filter-status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("filter.allStatuses")}</SelectItem>
                {STATUSES.map((s) => <SelectItem key={s} value={s}>{t(`status.${s}`)}</SelectItem>)}
              </SelectContent>
            </Select>
          </>
        }
      />

      {pack && statusMatches ? (
        <div className="rise mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border bg-card px-4 py-3" data-testid="pack-summary">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 flex-col items-center justify-center rounded-md bg-primary text-primary-foreground"><span className="text-[9px] uppercase opacity-70">{t("queue.week")}</span><span className="-mt-0.5 text-sm font-semibold tnum">{week.slice(1)}</span></span>
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold">{t("search.packLabel", { week })} <PackStatusBadge status={pack.status} testId="status-current-pack" /></p>
              <p className="text-xs text-muted-foreground tnum">{t("queue.packMeta", { name: `${personById(pack.lastEditedBy)?.firstName} ${personById(pack.lastEditedBy)?.lastName}`, at: dateTime(pack.lastEditedAt) })}</p>
            </div>
          </div>
          {pack.status === "rejected" && pack.rejectReason && <p className="min-w-[240px] flex-1 rounded-md border-l-2 border-destructive bg-destructive/5 px-3 py-1.5 text-xs"><span className="font-semibold text-destructive">{t("pack.rejectReason")}:</span> {pack.rejectReason}</p>}
          <div className="ml-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditId(pack.id)} data-testid="button-open-pack"><PencilLine /> {t("queue.openPack")}</Button>
            <Button size="sm" onClick={() => setReviewId(pack.id)} data-testid="button-review-pack"><Scale /> {t("queue.review")}</Button>
          </div>
        </div>
      ) : null}

      <Panel
        className="rise"
        title={t("queue.rankingTitle", { week })}
        subtitle={pack ? t("queue.rankingSubPack") : t("queue.rankingSubLive")}
      >
        {!pack ? (
          <EmptyState
            icon={FilePlus2}
            title={t("queue.noPackTitle", { week })}
            body={t("queue.noPackBody", { start: date(wk.start), end: date(wk.end) })}
            testId="empty-no-pack"
            action={
              <Gate result={createPerm}>
                <Button disabled={!createPerm.ok} onClick={() => { createPack(week, "cmp-schools"); toast({ title: t("toast.packCreated"), description: week }); }} data-testid="button-create-pack"><FilePlus2 /> {t("queue.createPack")}</Button>
              </Gate>
            }
          />
        ) : !statusMatches ? (
          <EmptyState icon={FileSearch} title={t("queue.statusMismatchTitle")} body={t("queue.statusMismatchBody", { week, status: t(`status.${pack.status}`) })} action={<Button size="sm" variant="outline" onClick={() => setStatusFilter("all")}>{t("filter.clear")}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-sm" data-testid="table-ranking">
              <thead className="bg-secondary/40">
                <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="w-12 px-4 py-2.5 font-medium">#</th>
                  <th className="px-2 py-2.5 font-medium">{t("leads.col.organisation")}</th>
                  <th className="px-2 py-2.5 font-medium">{t("queue.breakdown")}</th>
                  <th className="px-2 py-2.5 font-medium">{t("queue.opener")}</th>
                  <th className="px-2 py-2.5 font-medium">{t("leads.col.owner")} · {t("queue.due")}</th>
                  <th className="px-4 py-2.5 font-medium">{t("leads.col.outcome")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ lead, opener }, i) => {
                  const s = scoreLead(lead);
                  return (
                    <tr key={lead.id} className="rise border-b align-top last:border-0 hover:bg-secondary/30" style={{ animationDelay: `${i * 50}ms` }} data-testid={`rank-${i + 1}`}>
                      <td className="px-4 py-3"><span className={cn("flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold tnum", i === 0 ? "bg-accent text-accent-foreground" : "bg-primary/10 text-primary")}>{i + 1}</span></td>
                      <td className="min-w-[190px] px-2 py-3">
                        <p className="font-medium">{lead.organisation}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground"><LeadId id={lead.id} /> <span className="whitespace-nowrap">{lead.region}</span></p>
                        <p className="text-xs text-muted-foreground">{lead.contactName}</p>
                      </td>
                      <td className="px-2 py-3 whitespace-nowrap">
                        <p className="text-base font-semibold tnum" data-testid={`text-score-${lead.id}`}>{num(s.total)}</p>
                        <p className="text-[11px] text-muted-foreground tnum">{t("queue.pointsLine", { ip: num(s.intent), intent: t(`intent.${lead.intent}`), sp: num(s.size) })}</p>
                      </td>
                      <td className="min-w-[240px] max-w-[360px] px-2 py-3">
                        {opener ? (
                          <button onClick={() => setEditId(pack.id)} className="group text-left" data-testid={`button-edit-opener-${lead.id}`}>
                            <p className={cn("line-clamp-3 text-xs leading-relaxed group-hover:text-primary", !opener.text && "italic text-muted-foreground")}>{opener.text || t("pack.openerEmpty")}</p>
                            {opener.source === "ai" && <span className="mt-1 inline-block rounded border border-accent bg-accent/25 px-1 text-[10px] font-semibold uppercase">{t("pack.aiDraft")}</span>}
                          </button>
                        ) : <span className="text-xs text-muted-foreground">-</span>}
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex flex-col gap-1.5">
                          <OwnerSelect lead={lead} compact />
                          <CallDateInput lead={lead} compact />
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-col items-start gap-1.5">
                          <OutcomeBadge outcome={lead.outcome} />
                          <Gate result={meetPerm}>
                            <Button size="sm" variant="outline" className="h-7 text-xs" disabled={!meetPerm.ok || lead.outcome === "meeting_booked"} onClick={() => { recordMeeting(lead.id); toast({ title: t("toast.meetingRecorded"), description: `${lead.id} · ${lead.organisation}` }); }} data-testid={`button-record-meeting-${lead.id}`}>
                              <CalendarCheck /> {t("action.recordMeeting")}
                            </Button>
                          </Gate>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel className="rise mt-4" title={t("queue.packsTitle")} subtitle={t("queue.packsSub")}>
        {packs.length ? (
          <table className="w-full text-sm" data-testid="table-packs">
            <thead>
              <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2 font-medium">{t("queue.week")}</th>
                <th className="px-2 py-2 font-medium">{t("common.status")}</th>
                <th className="px-2 py-2 font-medium">{t("pack.createdBy")}</th>
                <th className="px-2 py-2 font-medium">{t("pack.lastEditedBy")}</th>
                <th className="px-2 py-2 font-medium">{t("pack.decidedBy")}</th>
                <th className="px-4 py-2 text-right font-medium" />
              </tr>
            </thead>
            <tbody>
              {packs.map((p) => {
                const c = personById(p.createdBy), e = personById(p.lastEditedBy), d = personById(p.decidedBy);
                return (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-secondary/30" data-testid={`row-pack-${p.week}`}>
                    <td className="px-4 py-2.5"><button className="font-mono text-xs font-semibold hover:text-primary" onClick={() => setWeek(p.week)}>{p.week}</button></td>
                    <td className="px-2 py-2.5"><PackStatusBadge status={p.status} /></td>
                    <td className="px-2 py-2.5 text-xs"><span className="flex items-center gap-1.5"><Avatar person={c} size="xs" />{c?.firstName} {c?.lastName} · <span className="text-muted-foreground tnum">{date(p.createdAt)}</span></span></td>
                    <td className="px-2 py-2.5 text-xs"><span className="flex items-center gap-1.5"><Avatar person={e} size="xs" />{e?.firstName} {e?.lastName}</span></td>
                    <td className="px-2 py-2.5 text-xs">{d && p.decidedAt ? <span className="flex items-center gap-1.5"><Avatar person={d} size="xs" />{d.firstName} {d.lastName} · <span className="text-muted-foreground tnum">{date(p.decidedAt)}</span></span> : <span className="text-muted-foreground">-</span>}</td>
                    <td className="px-4 py-2 text-right">
                      <div className="inline-flex gap-1">
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setEditId(p.id)} data-testid={`button-open-pack-${p.week}`}><FolderOpen /> {t("queue.open")}</Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setReviewId(p.id)} data-testid={`button-review-pack-${p.week}`}><Scale /> {t("queue.review")}</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <EmptyState icon={Inbox} title={t("queue.noPacksFilter")} action={<Button size="sm" variant="outline" onClick={() => setStatusFilter("all")}>{t("filter.clear")}</Button>} />
        )}
      </Panel>

      <PackEditor packId={editId} onClose={closeDrawers} />
      <PackReview packId={reviewId} onClose={closeDrawers} />
    </div>
  );
}
