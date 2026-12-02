import { useState } from "react";
import { Link } from "wouter";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, EmptyState, Gate, IntentTag, LeadId, OutcomeBadge, PackStatusBadge } from "@/components/common";
import { CallDateInput, OutcomeSelect, OwnerSelect, useScoreReason } from "@/components/lead-controls";
import { useI18n } from "@/i18n";
import { can } from "@/lib/permissions";
import { rankLeads } from "@/lib/scoring";
import { CURRENT_WEEK } from "@/lib/clock";
import { useStore } from "@/store";
import { useToast } from "@/hooks/use-toast";
import type { ActivityKind } from "@/store/types";
import { Activity as ActivityIcon, ArrowUpRight, CalendarCheck, Mail, MessageSquareQuote, Phone, Plus } from "lucide-react";

const LOGGABLE: ActivityKind[] = ["call_attempt", "call_connected", "email_opened", "note"];

export function LeadDrawer({ leadId, onClose }: { leadId: string | null; onClose: () => void }) {
  const { state, person, personById, logActivity, recordMeeting } = useStore();
  const { t, num, dateTime } = useI18n();
  const { toast } = useToast();
  const reason = useScoreReason();
  const [kind, setKind] = useState<ActivityKind>("call_attempt");
  const [note, setNote] = useState("");
  const lead = state.leads.find((l) => l.id === leadId) ?? null;
  const ranked = lead ? rankLeads(state.leads.filter((l) => l.campaignId === lead.campaignId)).find((r) => r.lead.id === lead.id) : null;
  const pack = state.packs.find((p) => p.week === CURRENT_WEEK);
  const opener = lead && pack?.openers.find((o) => o.leadId === lead.id);
  const logPerm = can(person, "log_activity");
  const meetPerm = can(person, "update_outcome");

  return (
    <Sheet open={!!lead} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-[560px]" data-testid="drawer-lead">
        {lead && ranked && (
          <>
            <SheetHeader className="border-b bg-secondary/40 px-6 pb-4 pt-6 text-left">
              <div className="flex items-center gap-2">
                <LeadId id={lead.id} />
                <span className="text-muted-foreground/40">/</span>
                <span className="text-xs text-muted-foreground">{lead.region}</span>
              </div>
              <SheetTitle className="text-lg tracking-tight" data-testid="text-lead-organisation">{lead.organisation}</SheetTitle>
              <SheetDescription className="sr-only">{lead.organisation}</SheetDescription>
              <div className="mt-2 grid grid-cols-3 gap-px overflow-hidden rounded-md border bg-border text-center">
                <div className="bg-card px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t("leads.col.score")}</p>
                  <p className="tnum text-base font-semibold" data-testid="text-lead-score">{num(ranked.total)}</p>
                </div>
                <div className="bg-card px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t("common.rank")}</p>
                  <p className="tnum text-base font-semibold">#{ranked.rank}</p>
                </div>
                <div className="bg-card px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{t("leads.col.pupils")}</p>
                  <p className="tnum text-base font-semibold">{num(lead.pupils, 0)}</p>
                </div>
              </div>
              <p className="pt-1 text-xs text-muted-foreground">{reason(lead)}</p>
            </SheetHeader>
            <Tabs defaultValue="profile" className="px-6 py-4">
              <TabsList className="mb-4 grid w-full grid-cols-3">
                <TabsTrigger value="profile" data-testid="tab-profile">{t("lead.tab.profile")}</TabsTrigger>
                <TabsTrigger value="activity" data-testid="tab-activity">{t("lead.tab.activity")} ({lead.activities.length})</TabsTrigger>
                <TabsTrigger value="opener" data-testid="tab-opener">{t("lead.tab.opener")}</TabsTrigger>
              </TabsList>

              <TabsContent value="profile" className="space-y-5">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div><dt className="text-xs text-muted-foreground">{t("leads.col.lastAction")}</dt><dd className="mt-0.5"><IntentTag intent={lead.intent} /></dd></div>
                  <div><dt className="text-xs text-muted-foreground">{t("leads.col.outcome")}</dt><dd className="mt-0.5"><OutcomeBadge outcome={lead.outcome} /></dd></div>
                  <div><dt className="text-xs text-muted-foreground">{t("lead.source")}</dt><dd className="mt-0.5">{lead.importedFrom ?? t("lead.sourceManual")}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">{t("lead.created")}</dt><dd className="mt-0.5 tnum">{dateTime(lead.createdAt)}</dd></div>
                </dl>
                <div className="rounded-md border bg-secondary/30 p-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t("lead.contact")}</p>
                  <p className="text-sm font-medium" data-testid="text-contact-name">{lead.contactName}</p>
                  {lead.contactTitle && <p className="text-xs text-muted-foreground">{lead.contactTitle}</p>}
                  <a href={`mailto:${lead.contactEmail}`} className="mt-1 inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
                    <Mail className="h-3 w-3" /> {lead.contactEmail}
                  </a>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5"><Label className="text-xs">{t("leads.col.owner")}</Label><OwnerSelect lead={lead} /></div>
                  <div className="space-y-1.5"><Label className="text-xs">{t("leads.col.nextCall")}</Label><CallDateInput lead={lead} /></div>
                  <div className="space-y-1.5 sm:col-span-2"><Label className="text-xs">{t("leads.col.outcome")}</Label><OutcomeSelect lead={lead} /></div>
                </div>
                <Gate result={meetPerm}>
                  <Button
                    variant="outline"
                    className="w-full"
                    disabled={!meetPerm.ok || lead.outcome === "meeting_booked"}
                    onClick={() => {
                      recordMeeting(lead.id);
                      toast({ title: t("toast.meetingRecorded"), description: `${lead.id} · ${lead.organisation}` });
                    }}
                    data-testid={`button-record-meeting-${lead.id}`}
                  >
                    <CalendarCheck /> {lead.outcome === "meeting_booked" ? t("outcome.meeting_booked") : t("action.recordMeeting")}
                  </Button>
                </Gate>
              </TabsContent>

              <TabsContent value="activity" className="space-y-5">
                <div className="rounded-md border p-3">
                  <p className="mb-2 text-xs font-semibold">{t("lead.logActivity")}</p>
                  <div className="flex gap-2">
                    <Select value={kind} onValueChange={(v) => setKind(v as ActivityKind)} disabled={!logPerm.ok}>
                      <SelectTrigger className="h-9 w-[170px]" data-testid="select-activity-kind"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {LOGGABLE.map((k) => <SelectItem key={k} value={k}>{t(`activity.${k}`)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Gate result={logPerm}>
                      <Button
                        disabled={!logPerm.ok}
                        onClick={() => {
                          logActivity(lead.id, kind, note.trim());
                          setNote("");
                          toast({ title: t("toast.activityLogged"), description: `${lead.id} · ${t(`activity.${kind}`)}` });
                        }}
                        data-testid="button-log-activity"
                      >
                        <Plus /> {t("lead.logActivity")}
                      </Button>
                    </Gate>
                  </div>
                  <Textarea className="mt-2 min-h-[64px] text-sm" value={note} onChange={(e) => setNote(e.target.value)} disabled={!logPerm.ok} placeholder={t("lead.notePrompt")} data-testid="input-activity-note" />
                </div>
                <ol className="relative space-y-4 border-l pl-5">
                  {[...lead.activities].sort((a, b) => b.at.localeCompare(a.at)).map((a, i) => {
                    const by = personById(a.source);
                    const Icon = a.kind.startsWith("call") ? Phone : a.kind === "email_opened" ? Mail : ActivityIcon;
                    return (
                      <li key={a.id} className="rise relative" style={{ animationDelay: `${i * 40}ms` }}>
                        <span className="absolute -left-[29px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border bg-card"><Icon className="h-2.5 w-2.5 text-primary" /></span>
                        <p className="text-sm font-medium">{t(`activity.${a.kind}`)}</p>
                        {a.note && <p className="text-xs text-foreground/80">{a.note}</p>}
                        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground tnum">
                          {dateTime(a.at)} · {by ? <><Avatar person={by} size="xs" /> {by.firstName} {by.lastName}</> : a.source === "Landing page" ? t("lead.sourceLanding") : a.source}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </TabsContent>

              <TabsContent value="opener">
                {opener && pack ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">{t("lead.openerIn", { week: pack.week })}</p>
                      <PackStatusBadge status={pack.status} />
                    </div>
                    <blockquote className="rounded-md border-l-2 border-accent bg-secondary/40 p-4 text-sm leading-relaxed" data-testid="text-lead-opener">
                      {opener.text || <span className="text-muted-foreground">{t("pack.openerEmpty")}</span>}
                    </blockquote>
                    <p className="text-[11px] text-muted-foreground">{opener.source === "ai" ? t("pack.aiDraft") : t("pack.manual")}</p>
                    <Link href={`/call-queue?week=${pack.week}`} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline" data-testid="link-open-call-queue">
                      {t("lead.openCallQueue")} <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                ) : (
                  <EmptyState icon={MessageSquareQuote} title={t("lead.noOpenerTitle")} body={t("lead.noOpenerBody", { rank: ranked.rank })} />
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
