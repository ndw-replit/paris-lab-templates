import { useState } from "react";
import { Link, useParams, useSearch, useLocation } from "wouter";
import { ArrowLeft, ExternalLink, FileX2, StickyNote, CalendarPlus, NotebookPen, Activity as ActivityIcon, CalendarX2, Landmark, Users } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { meetingBriefStatus, personName } from "@/lib/domain";
import { BriefStatusBadge, EmptyState, GuardedButton, LockedMark, Panel, PersonAvatar, Pill, StageBadge, usePerm } from "@/components/shared";
import { KIND_ICON, useEvidence } from "@/components/evidence";
import { CreateMeetingDialog } from "@/components/meeting-dialogs";
import NotFound from "./not-found";

export default function AccountDetail() {
  const { id } = useParams<{ id: string }>();
  const search = useSearch();
  const [, navigate] = useLocation();
  const tab = new URLSearchParams(search).get("tab") ?? "stakeholders";
  const { ws, me } = useWorkspace();
  const { t, tx, fmtMoney, fmtDate, fmtDateTime } = useI18n();
  const perm = usePerm();
  const { open } = useEvidence();
  const [noteOpen, setNoteOpen] = useState(false);
  const [mtgOpen, setMtgOpen] = useState(false);

  const acc = ws.accounts.find((a) => a.id === id);
  if (!acc) return <NotFound />;
  const deal = ws.deals.find((d) => d.accountId === acc.id);
  const sh = ws.stakeholders.filter((s) => s.accountId === acc.id);
  const ev = ws.evidence.filter((e) => e.accountId === acc.id);
  const clauses = ev.filter((e) => e.kind === "clause");
  const activities = ev.filter((e) => e.kind === "activity").sort((a, b) => b.date.localeCompare(a.date));
  const finance = ev.filter((e) => e.kind === "finance");
  const notes = ev.filter((e) => e.kind === "internal_note" || e.kind === "meeting_note").sort((a, b) => b.date.localeCompare(a.date));
  const emails = ev.filter((e) => e.kind === "email");
  const meetings = ws.meetings.filter((m) => m.accountId === acc.id).sort((a, b) => b.date.localeCompare(a.date));
  const importedTip = t("reason.imported");

  const EvBtn = ({ eid }: { eid: string }) => (
    <button type="button" onClick={() => open(eid)} className="inline-flex items-center gap-1 whitespace-nowrap text-[11.5px] font-medium text-primary hover:underline" data-testid={`button-open-evidence-${eid}`}>
      <ExternalLink className="h-3 w-3" /> {t("accounts.openEvidence")}
    </button>
  );

  return (
    <div>
      <Link href="/accounts" className="rise mb-3 inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground" data-testid="link-back-accounts">
        <ArrowLeft className="h-3.5 w-3.5" /> {t("common.backTo", { page: t("nav.accounts") })}
      </Link>
      <div className="rise mb-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-[14px] font-semibold text-primary-foreground">
            {acc.name
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")}
          </div>
          <div>
            <h1 className="text-[22px] font-semibold tracking-[-0.015em]" data-testid="text-account-name">
              {acc.name}
            </h1>
            <div className="text-[12.5px] text-muted-foreground">
              {acc.city} · {acc.sector} · {t("common.owner")}: {personName(ws, acc.ownerId)}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <GuardedButton perm={perm("note.add")} variant="outline" size="sm" onClick={() => setNoteOpen(true)} data-testid="button-add-note">
            <NotebookPen /> {t("accounts.addNote")}
          </GuardedButton>
          <GuardedButton perm={perm("meeting.create")} size="sm" onClick={() => setMtgOpen(true)} data-testid="button-create-meeting-account">
            <CalendarPlus /> {t("accounts.createMeeting")}
          </GuardedButton>
        </div>
      </div>

      {deal && (
        <div className="rise mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-card-border bg-border md:grid-cols-5">
          {[
            [t("accounts.col.deal"), deal.name],
            [t("accounts.col.amount"), fmtMoney(deal.amountEur)],
            [t("accounts.col.stage"), <StageBadge key="s" stage={deal.stage} />],
            [t("accounts.col.close"), fmtDate(deal.closeDate, "long")],
            [t("accounts.col.lastActivity"), fmtDate(deal.lastActivity, "long")],
          ].map(([l, v], i) => (
            <div key={i} className="bg-card px-3.5 py-2.5">
              <div className="label-caps flex items-center gap-1">
                {l} {i === 0 && <LockedMark label={t("accounts.importedFrom", { system: "HubSpot" })} />}
              </div>
              <div className="mt-0.5 truncate text-[13px] font-semibold tnum">{v}</div>
            </div>
          ))}
        </div>
      )}

      <Tabs value={tab} onValueChange={(v) => navigate(`/accounts/${acc.id}?tab=${v}`, { replace: true })}>
        <TabsList className="mb-3 h-9 bg-muted/70">
          {(["stakeholders", "contract", "activity", "finance", "notes", "meetings"] as const).map((k) => (
            <TabsTrigger key={k} value={k} className="text-[12.5px]" data-testid={`tab-${k}`}>
              {tx(`accounts.tab.${k}`)}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="stakeholders">
          <Panel>
            {sh.length === 0 ? (
              <EmptyState icon={Users} title={t("common.unavailable")} />
            ) : (
              <table className="w-full text-[12.5px]">
                <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-[0.05em] text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 font-medium">{t("accounts.sh.name")}</th>
                    <th className="px-4 py-2 font-medium">{t("accounts.sh.role")}</th>
                    <th className="px-4 py-2 font-medium">{t("accounts.sh.priority")}</th>
                    <th className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody className="stagger">
                  {sh.map((s) => (
                    <tr key={s.id} className="border-b border-border/60 last:border-0" data-testid={`row-stakeholder-${s.id}`}>
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-2 font-medium">
                          <PersonAvatar name={s.name} size={22} tone="gold" />
                          {s.name}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">{s.role}</td>
                      <td className="px-4 py-2.5">{s.priority === "Unavailable" ? <Pill>{t("common.unavailable")}</Pill> : <Pill t="navy">{s.priority}</Pill>}</td>
                      <td className="px-4 py-2.5 text-right">{s.evidenceIds[0] ? <EvBtn eid={s.evidenceIds[0]} /> : <span className="text-[11.5px] text-muted-foreground">{t("common.unavailable")}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="contract">
          <Panel title={clauses[0]?.sourceDoc} subtitle={clauses.length ? t("accounts.importedFrom", { system: "Microsoft 365" }) : undefined}>
            {clauses.length === 0 ? (
              <EmptyState icon={FileX2} title={t("common.unavailable")} hint={t("accounts.contract.unavailable")} />
            ) : (
              <table className="w-full text-[12.5px]">
                <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-[0.05em] text-muted-foreground">
                  <tr>
                    <th className="w-[180px] px-4 py-2 font-medium">{t("accounts.contract.clause")}</th>
                    <th className="px-4 py-2 font-medium">{t("accounts.contract.obligation")}</th>
                    <th className="w-[200px] px-4 py-2" />
                  </tr>
                </thead>
                <tbody className="stagger">
                  {clauses.map((c) => (
                    <tr key={c.id} className="border-b border-border/60 last:border-0" data-testid={`row-clause-${c.id}`}>
                      <td className="px-4 py-2.5 font-medium">
                        <span className="mr-2 font-mono text-[11.5px] text-muted-foreground">{c.clauseRef}</span>
                        {c.title.replace(/^[\d.]+\s/, "")}
                      </td>
                      <td className="px-4 py-2.5">{c.obligation}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-2">
                          <LockedMark label={importedTip} />
                          <EvBtn eid={c.id} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="activity">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Panel title={t("accounts.tab.activity")} subtitle={t("accounts.importedFrom", { system: "HubSpot" })}>
              {activities.length === 0 ? (
                <EmptyState icon={ActivityIcon} title={t("accounts.activityEmpty")} compact />
              ) : (
                <ol className="stagger relative px-4 py-3">
                  {activities.map((a) => (
                    <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0" data-testid={`row-activity-${a.id}`}>
                      <span className="absolute left-[5px] top-4 bottom-0 w-px bg-border" />
                      <span className="relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-primary bg-card" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground tnum">
                          {fmtDate(a.date, "long")} <Pill t="navy">{tx(`activity.${a.activityType}`)}</Pill>
                        </div>
                        <div className="mt-0.5 text-[13px] font-medium">{a.title}</div>
                      </div>
                      <EvBtn eid={a.id} />
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
            <Panel title={tx("kind.email")} subtitle={t("accounts.importedFrom", { system: "Gmail" })}>
              {emails.length === 0 ? (
                <EmptyState icon={ActivityIcon} title={t("common.unavailable")} compact />
              ) : (
                <ul className="divide-y divide-border/70">
                  {emails.map((e) => (
                    <li key={e.id} className="px-4 py-3">
                      <div className="text-[11px] text-muted-foreground tnum">{fmtDateTime(e.date)}</div>
                      <div className="text-[13px] font-medium">{e.title}</div>
                      <div className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{e.from}</div>
                      <div className="mt-1.5">
                        <EvBtn eid={e.id} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </TabsContent>

        <TabsContent value="finance">
          {finance.length === 0 ? (
            <Panel>
              <EmptyState icon={Landmark} title={t("common.unavailable")} hint={t("accounts.finance.unavailable")} />
            </Panel>
          ) : (
            <div className="stagger grid gap-3 md:grid-cols-2">
              {finance.map((f) => (
                <div key={f.id} className="rounded-lg border border-card-border bg-card p-4" data-testid={`card-finance-${f.id}`}>
                  <div className="flex items-center justify-between">
                    <span className="label-caps">{f.financeLabel === "renewal" ? t("accounts.finance.renewal") : t("accounts.finance.payment")}</span>
                    <LockedMark label={importedTip} />
                  </div>
                  <div className="mt-1.5 text-[24px] font-semibold tracking-tight tnum">{fmtMoney(Number(f.financeValue))}</div>
                  <div className="mt-1 text-[12.5px] text-muted-foreground">{f.financeLabel === "renewal" ? t("accounts.finance.renewalNote") : t("accounts.finance.paymentNote")}</div>
                  {f.financeLabel === "payment" && (
                    <div className="mt-3 flex items-center gap-2 text-[12px]">
                      <span className="rounded border border-border px-2 py-0.5 text-muted-foreground line-through">W7</span>
                      <span className="h-px w-6 bg-accent" />
                      <span className="rounded border border-accent bg-accent/20 px-2 py-0.5 font-semibold">W9</span>
                    </div>
                  )}
                  <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5">
                    <span className="text-[11px] text-muted-foreground">Xero · {fmtDate(f.date)}</span>
                    <EvBtn eid={f.financeLabel === "payment" ? "email-rma-payment" : f.id} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="notes">
          <Panel
            title={t("accounts.tab.notes")}
            actions={
              <GuardedButton perm={perm("note.add")} size="sm" variant="outline" className="h-7" onClick={() => setNoteOpen(true)} data-testid="button-add-note-tab">
                <NotebookPen /> {t("accounts.addNote")}
              </GuardedButton>
            }
          >
            {notes.length === 0 ? (
              <EmptyState icon={StickyNote} title={t("accounts.notesEmpty")} hint={t("accounts.notesEmptyHint")} />
            ) : (
              <ul className="stagger divide-y divide-border/70">
                {notes.map((n) => {
                  const Icon = KIND_ICON[n.kind];
                  return (
                    <li key={n.id} className="flex gap-3 px-4 py-3" data-testid={`row-note-${n.id}`}>
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-medium">{n.title}</span>
                          <Pill t={n.kind === "internal_note" ? "gold" : "navy"}>{tx(`kind.${n.kind}`)}</Pill>
                          {n.area && <Pill>{tx(`accounts.area.${n.area}`)}</Pill>}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[12.5px] text-muted-foreground">{n.text}</p>
                        <div className="mt-1 text-[11px] text-muted-foreground tnum">
                          {n.authorId ? `${personName(ws, n.authorId)} · ` : `${n.system} · `}
                          {n.date.includes("T") ? fmtDateTime(n.date) : fmtDate(n.date)}
                        </div>
                      </div>
                      <EvBtn eid={n.id} />
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="meetings">
          <Panel>
            {meetings.length === 0 ? (
              <EmptyState icon={CalendarX2} title={t("accounts.meetingsEmpty")} />
            ) : (
              <ul className="stagger divide-y divide-border/70">
                {meetings.map((m) => (
                  <li key={m.id}>
                    <Link href={`/briefs?meeting=${m.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40" data-testid={`row-account-meeting-${m.id}`}>
                      <div className="w-[120px] text-[12px] tnum text-muted-foreground">{fmtDate(m.date, "weekday")}</div>
                      <div className="min-w-0 flex-1 text-[13px] font-medium">{m.title}</div>
                      <div className="text-[11.5px] text-muted-foreground">
                        {t("common.preparer")}: {m.preparerId ? personName(ws, m.preparerId) : t("common.unassigned")}
                      </div>
                      <BriefStatusBadge status={meetingBriefStatus(ws, m.id)} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </TabsContent>
      </Tabs>

      <AddNoteDialog open={noteOpen} onOpenChange={setNoteOpen} accountId={acc.id} defaultArea={me.roleId === "ops_director" ? "operational" : "commercial"} />
      <CreateMeetingDialog open={mtgOpen} onOpenChange={setMtgOpen} accountId={acc.id} />
    </div>
  );
}

function AddNoteDialog({ open, onOpenChange, accountId, defaultArea }: { open: boolean; onOpenChange: (o: boolean) => void; accountId: string; defaultArea: "commercial" | "operational" }) {
  const { actions } = useWorkspace();
  const { t } = useI18n();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [area, setArea] = useState<"commercial" | "operational">(defaultArea);
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (o) {
          setTitle("");
          setText("");
          setArea(defaultArea);
        }
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t("accounts.addNote")}</DialogTitle>
          <DialogDescription>{t("accounts.notesEmptyHint")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-[12px] text-muted-foreground">{t("accounts.noteTitle")}</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} data-testid="input-note-title" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px] text-muted-foreground">{t("accounts.noteArea")}</Label>
            <Select value={area} onValueChange={(v) => setArea(v as "commercial" | "operational")}>
              <SelectTrigger data-testid="select-note-area">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="commercial">{t("accounts.area.commercial")}</SelectItem>
                <SelectItem value="operational">{t("accounts.area.operational")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px] text-muted-foreground">{t("accounts.noteText")}</Label>
            <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} data-testid="input-note-text" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={!title.trim() || !text.trim()}
            data-testid="button-save-note"
            onClick={() => {
              actions.addNote(accountId, title.trim(), text.trim(), area);
              toast({ title: t("accounts.noteAdded"), description: title.trim() });
              onOpenChange(false);
            }}
          >
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
