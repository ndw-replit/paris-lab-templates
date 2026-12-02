import { useState } from "react";
import { useLocation, useSearch } from "wouter";
import { ChevronLeft, ChevronRight, CalendarPlus, ListPlus, CalendarClock, UserPlus, FileSignature, CheckCircle2, Circle, Pencil, CalendarX2, ClipboardList, MapPin, AlarmClock } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { TODAY } from "@/data/seed";
import { addDays, weekStart } from "@/lib/dates";
import { isOverdueTask, meetingBriefStatus, personName, readiness, type ReadinessLevel } from "@/lib/domain";
import { BriefStatusBadge, EmptyState, GuardedButton, PageHeader, Panel, Pill, ReadinessBadge, usePerm } from "@/components/shared";
import { AssignPreparerDialog, CreateMeetingDialog, RescheduleDialog, TaskDialog } from "@/components/meeting-dialogs";
import type { Meeting, PrepTask } from "@/data/types";
import { cn } from "@/lib/utils";

export default function Meetings() {
  const { ws } = useWorkspace();
  const { t, tx, fmtDate } = useI18n();
  const perm = usePerm();
  const search = useSearch();
  const [, navigate] = useLocation();
  const selectedId = new URLSearchParams(search).get("meeting");
  const selected = ws.meetings.find((m) => m.id === selectedId) ?? null;
  const [week, setWeek] = useState(() => weekStart(selected?.date ?? TODAY));
  const [owner, setOwner] = useState("all");
  const [ready, setReady] = useState<"all" | ReadinessLevel>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [rescheduleFor, setRescheduleFor] = useState<Meeting | null>(null);

  const accName = (id: string) => ws.accounts.find((a) => a.id === id)?.name ?? "";
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const meetings = ws.meetings
    .filter((m) => owner === "all" || m.ownerId === owner)
    .filter((m) => ready === "all" || readiness(ws, m).level === ready)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const meetingIds = new Set(meetings.map((m) => m.id));
  const tasks = ws.prepTasks.filter((tk) => meetingIds.has(tk.meetingId));
  const owners = [...new Set(ws.meetings.map((m) => m.ownerId))];
  const openMeeting = (id: string) => navigate(`/meetings?meeting=${id}`);
  const weekHasItems = days.some((d) => meetings.some((m) => m.date === d) || tasks.some((tk) => tk.dueDate === d));

  return (
    <div>
      <PageHeader
        title={t("meetings.title")}
        subtitle={t("meetings.subtitle", { date: fmtDate(week, "long") })}
        actions={
          <>
            <GuardedButton perm={perm("prep.create")} variant="outline" size="sm" onClick={() => setTaskOpen(true)} data-testid="button-add-task">
              <ListPlus /> {t("meetings.addTask")}
            </GuardedButton>
            <GuardedButton perm={perm("meeting.create")} size="sm" onClick={() => setCreateOpen(true)} data-testid="button-create-meeting">
              <CalendarPlus /> {t("meetings.create")}
            </GuardedButton>
          </>
        }
      />

      <div className="rise mb-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-md border border-border bg-card">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setWeek((w) => addDays(w, -7))} data-testid="button-prev-week" aria-label={t("meetings.prevWeek")}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" className="h-8 border-x border-border px-3 text-[12px]" onClick={() => setWeek(weekStart(TODAY))} data-testid="button-this-week">
            {t("meetings.thisWeek")}
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setWeek((w) => addDays(w, 7))} data-testid="button-next-week" aria-label={t("meetings.nextWeek")}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <span className="text-[12.5px] font-medium tnum">
          {fmtDate(days[0], "dayMonth")} – {fmtDate(days[6], "short")}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className="h-8 w-[180px] bg-card text-[12.5px]" data-testid="filter-meeting-owner">
              <span className="mr-1 text-muted-foreground">{t("meetings.filter.owner")}:</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all")}</SelectItem>
              {owners.map((o) => (
                <SelectItem key={o} value={o}>
                  {personName(ws, o)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={ready} onValueChange={(v) => setReady(v as "all" | ReadinessLevel)}>
            <SelectTrigger className="h-8 w-[180px] bg-card text-[12.5px]" data-testid="filter-meeting-readiness">
              <span className="mr-1 text-muted-foreground">{t("meetings.filter.readiness")}:</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all")}</SelectItem>
              {(["not_started", "in_progress", "at_risk", "ready"] as const).map((r) => (
                <SelectItem key={r} value={r}>
                  {tx(`readiness.${r}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Week grid */}
      <div className="rise overflow-x-auto rounded-lg border border-card-border bg-card">
        <div className="grid min-w-[900px] grid-cols-7 divide-x divide-border/70" key={week}>
          {days.map((d, i) => {
            const isToday = d === TODAY;
            const dm = meetings.filter((m) => m.date === d);
            const dt = tasks.filter((tk) => tk.dueDate === d);
            const due = meetings.filter((m) => m.briefDueDate === d);
            return (
              <div key={d} className={cn("flex min-h-[210px] flex-col", i >= 5 && "bg-muted/25", isToday && "bg-accent/[0.08]")}>
                <div className={cn("flex items-baseline justify-between border-b border-border/70 px-2.5 py-2", isToday && "border-b-accent")}>
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{fmtDate(d, "weekday").split(" ")[0].replace(/[.,]/g, "")}</span>
                  <span className={cn("flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[13px] font-semibold tnum", isToday && "bg-primary text-primary-foreground")}>{Number(d.slice(8))}</span>
                </div>
                <div className="stagger flex-1 space-y-1.5 p-1.5">
                  {dm.map((m) => {
                    const st = meetingBriefStatus(ws, m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => openMeeting(m.id)}
                        className={cn(
                          "block w-full rounded-md border-l-[3px] bg-primary px-2 py-1.5 text-left text-primary-foreground shadow-sm transition-transform hover:-translate-y-px",
                          st === "approved" ? "border-l-[hsl(152_45%_55%)]" : st === "not_started" ? "border-l-destructive" : "border-l-accent",
                          m.date < TODAY && "opacity-60",
                        )}
                        data-testid={`block-meeting-${m.id}`}
                      >
                        <div className="text-[10px] font-medium text-accent tnum">
                          {m.time} · {t("meetings.meetingBlock")}
                        </div>
                        <div className="truncate text-[11.5px] font-semibold leading-tight">{accName(m.accountId)}</div>
                        <div className="truncate text-[10.5px] text-primary-foreground/70">{m.title}</div>
                      </button>
                    );
                  })}
                  {due.map((m) => (
                    <button key={`due-${m.id}`} type="button" onClick={() => navigate(`/briefs?meeting=${m.id}`)} className="flex w-full items-center gap-1 rounded border border-dashed border-primary/30 px-1.5 py-1 text-left text-[10.5px] text-primary hover:bg-primary/5" data-testid={`block-due-${m.id}`}>
                      <FileSignature className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {t("common.briefDue")} · {accName(m.accountId)}
                      </span>
                    </button>
                  ))}
                  {dt.map((tk) => {
                    const od = isOverdueTask(tk);
                    return (
                      <button
                        key={tk.id}
                        type="button"
                        onClick={() => openMeeting(tk.meetingId)}
                        className={cn(
                          "flex w-full items-start gap-1 rounded border px-1.5 py-1 text-left text-[10.5px] leading-tight",
                          tk.done ? "border-border bg-muted/50 text-muted-foreground line-through" : od ? "border-destructive/40 bg-[hsl(4_70%_96%)] text-destructive" : "border-accent/60 bg-accent/15 text-foreground",
                        )}
                        data-testid={`block-task-${tk.id}`}
                      >
                        {tk.done ? <CheckCircle2 className="mt-px h-3 w-3 shrink-0" /> : od ? <AlarmClock className="mt-px h-3 w-3 shrink-0" /> : <Circle className="mt-px h-3 w-3 shrink-0" />}
                        <span className="line-clamp-2">
                          {t("meetings.prepBlock")}: {tk.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        {!weekHasItems && <div className="border-t border-border/70 px-4 py-2.5 text-center text-[12px] text-muted-foreground">{t("meetings.weekEmpty")}</div>}
      </div>

      {/* Agenda */}
      <Panel className="rise mt-4" title={t("meetings.agenda")} subtitle={t("common.results", { count: meetings.length })}>
        {meetings.length === 0 ? (
          <EmptyState icon={CalendarX2} title={t("meetings.empty")} hint={t("meetings.emptyHint")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-[12.5px]">
              <thead className="border-b border-border bg-muted/40 text-left text-[11px] uppercase tracking-[0.05em] text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">{t("common.date")}</th>
                  <th className="px-3 py-2 font-medium">{t("common.account")}</th>
                  <th className="px-3 py-2 font-medium">{t("common.owner")}</th>
                  <th className="px-3 py-2 font-medium">{t("common.preparer")}</th>
                  <th className="px-3 py-2 font-medium">{t("common.briefDue")}</th>
                  <th className="px-3 py-2 font-medium">{t("common.status")}</th>
                  <th className="px-3 py-2 font-medium">{t("meetings.filter.readiness")}</th>
                </tr>
              </thead>
              <tbody className="stagger">
                {meetings.map((m) => {
                  const st = meetingBriefStatus(ws, m.id);
                  const r = readiness(ws, m);
                  const lateBrief = m.briefDueDate < TODAY && st !== "approved" && m.date >= TODAY;
                  return (
                    <tr key={m.id} onClick={() => openMeeting(m.id)} className={cn("cursor-pointer border-b border-border/60 last:border-0 hover:bg-accent/[0.08]", m.date < TODAY && "text-muted-foreground")} data-testid={`row-meeting-${m.id}`}>
                      <td className="px-3 py-2.5 tnum">
                        <div className="font-medium text-foreground">{fmtDate(m.date, "weekday")}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {m.time}
                          {m.date < TODAY && ` · ${t("meetings.past")}`}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-foreground">{accName(m.accountId)}</div>
                        <div className="text-[11px] text-muted-foreground">{m.title}</div>
                      </td>
                      <td className="px-3 py-2.5">{personName(ws, m.ownerId)}</td>
                      <td className="px-3 py-2.5">{m.preparerId ? personName(ws, m.preparerId) : <Pill t="red">{t("common.unassigned")}</Pill>}</td>
                      <td className={cn("px-3 py-2.5 tnum", lateBrief && "font-semibold text-destructive")}>
                        {fmtDate(m.briefDueDate, "weekday")}
                        {lateBrief && <span className="ml-1.5 text-[10.5px]">{t("common.overdue")}</span>}
                      </td>
                      <td className="px-3 py-2.5">
                        <BriefStatusBadge status={st} />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <ReadinessBadge level={r.level} />
                          <div className="h-1 w-14 overflow-hidden rounded-full bg-muted">
                            <div className="h-full bg-primary" style={{ width: `${r.pct}%` }} />
                          </div>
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

      <MeetingSheet meeting={selected} onClose={() => navigate("/meetings", { replace: true })} onReschedule={setRescheduleFor} />
      <CreateMeetingDialog open={createOpen} onOpenChange={setCreateOpen} />
      <TaskDialog open={taskOpen} onOpenChange={setTaskOpen} canSetOwner={perm("prep.setOwner").allowed} />
      <RescheduleDialog meeting={rescheduleFor} onOpenChange={(o) => !o && setRescheduleFor(null)} />
    </div>
  );
}

function MeetingSheet({ meeting, onClose, onReschedule }: { meeting: Meeting | null; onClose: () => void; onReschedule: (m: Meeting) => void }) {
  const { ws, actions } = useWorkspace();
  const { t, tx, fmtDate, fmtDateTime } = useI18n();
  const perm = usePerm();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [assign, setAssign] = useState<Meeting | null>(null);
  const [taskEdit, setTaskEdit] = useState<PrepTask | null>(null);
  const [taskNew, setTaskNew] = useState(false);
  const m = meeting;
  const tasks = m ? ws.prepTasks.filter((tk) => tk.meetingId === m.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate)) : [];
  const r = m ? readiness(ws, m) : null;
  const acc = m ? ws.accounts.find((a) => a.id === m.accountId) : undefined;
  const past = !!m && m.date < TODAY;

  return (
    <>
      <Sheet open={!!m} onOpenChange={(o) => !o && onClose()}>
        <SheetContent className="w-full overflow-y-auto bg-card sm:max-w-[520px]" data-testid="drawer-meeting">
          {m && r && (
            <>
              <SheetHeader className="text-left">
                <div className="label-caps">{t("common.meeting")}</div>
                <SheetTitle className="text-[18px]">{acc?.name}</SheetTitle>
                <SheetDescription>{m.title}</SheetDescription>
              </SheetHeader>
              <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border text-[12.5px]">
                {[
                  [t("common.date"), `${fmtDate(m.date, "full")} · ${m.time}`],
                  [t("common.briefDue"), fmtDate(m.briefDueDate, "weekday")],
                  [t("common.owner"), personName(ws, m.ownerId)],
                  [t("common.preparer"), m.preparerId ? personName(ws, m.preparerId) : t("common.unassigned")],
                ].map(([l, v]) => (
                  <div key={l} className="bg-card px-3 py-2">
                    <dt className="label-caps">{l}</dt>
                    <dd className="mt-0.5 font-medium tnum">{v}</dd>
                  </div>
                ))}
              </dl>
              {m.location && (
                <div className="mt-2 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" /> {m.location}
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <GuardedButton perm={perm("meeting.reschedule")} extraDisabledReason={past ? t("reason.pastMeeting") : undefined} size="sm" variant="outline" onClick={() => onReschedule(m)} data-testid="button-reschedule-meeting">
                  <CalendarClock /> {t("meetings.reschedule")}
                </GuardedButton>
                <GuardedButton perm={perm("meeting.assignPreparer")} extraDisabledReason={past ? t("reason.pastMeeting") : undefined} size="sm" variant="outline" onClick={() => setAssign(m)} data-testid="button-assign-preparer">
                  <UserPlus /> {t("meetings.assignPreparer")}
                </GuardedButton>
                <Button size="sm" onClick={() => navigate(`/briefs?meeting=${m.id}`)} data-testid="button-open-brief-from-meeting">
                  <FileSignature /> {t("meetings.openBrief")}
                </Button>
              </div>

              <div className="mt-5 rounded-md border border-border p-3">
                <div className="flex items-center justify-between">
                  <span className="label-caps">{t("readiness.title")}</span>
                  <ReadinessBadge level={r.level} />
                </div>
                <div className="mt-2 flex gap-1">
                  {r.checks.map((c) => (
                    <div key={c.key} className={cn("h-1.5 flex-1 rounded-sm", c.ok ? "bg-primary" : "bg-muted")} title={tx(`readiness.check.${c.key}`)} />
                  ))}
                </div>
                <ul className="mt-2.5 grid grid-cols-2 gap-1 text-[11.5px]">
                  {r.checks.map((c) => (
                    <li key={c.key} className={cn("flex items-center gap-1.5", !c.ok && "text-muted-foreground")}>
                      {c.ok ? <CheckCircle2 className="h-3 w-3 text-[hsl(152_45%_32%)]" /> : <Circle className="h-3 w-3" />}
                      {tx(`readiness.check.${c.key}`)}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[13px] font-semibold">{t("meetings.prepTasks")}</span>
                  <GuardedButton perm={perm("prep.create")} size="sm" variant="ghost" className="h-7 text-[12px]" onClick={() => setTaskNew(true)} data-testid="button-add-task-meeting">
                    <ListPlus /> {t("common.add")}
                  </GuardedButton>
                </div>
                {tasks.length === 0 ? (
                  <EmptyState icon={ClipboardList} title={t("meetings.tasksEmpty")} compact />
                ) : (
                  <ul className="stagger space-y-1.5">
                    {tasks.map((tk) => {
                      const od = isOverdueTask(tk);
                      const cp = perm("prep.complete", { taskOwnerId: tk.ownerId });
                      return (
                        <li key={tk.id} className={cn("rounded-md border px-3 py-2", od ? "border-destructive/35 bg-[hsl(4_70%_97%)]" : "border-border")} data-testid={`row-task-${tk.id}`}>
                          <div className="flex items-start gap-2">
                            {tk.done ? <CheckCircle2 className="pop mt-0.5 h-4 w-4 shrink-0 text-[hsl(152_45%_32%)]" /> : <Circle className={cn("mt-0.5 h-4 w-4 shrink-0", od ? "text-destructive" : "text-muted-foreground")} />}
                            <div className="min-w-0 flex-1">
                              <div className={cn("text-[12.5px] font-medium", tk.done && "text-muted-foreground line-through")}>{tk.title}</div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground tnum">
                                <span>{personName(ws, tk.ownerId)}</span>
                                <span className={cn(od && "font-semibold text-destructive")}>
                                  {t("common.dueDate")}: {fmtDate(tk.dueDate, "weekday")}
                                </span>
                                {od && <Pill t="red">{t("common.overdue")}</Pill>}
                                {tk.done && tk.completedAt && <span>{fmtDateTime(tk.completedAt)}</span>}
                              </div>
                            </div>
                          </div>
                          {!tk.done && (
                            <div className="mt-2 flex gap-1.5 pl-6">
                              <GuardedButton
                                perm={cp}
                                size="sm"
                                variant="outline"
                                className="h-7 text-[11.5px]"
                                onClick={() => {
                                  actions.completeTask(tk.id);
                                  toast({ title: t("meetings.taskDone"), description: tk.title });
                                }}
                                data-testid={`button-complete-task-${tk.id}`}
                              >
                                <CheckCircle2 /> {t("meetings.markComplete")}
                              </GuardedButton>
                              <GuardedButton perm={perm("prep.reschedule")} size="sm" variant="ghost" className="h-7 text-[11.5px]" onClick={() => setTaskEdit(tk)} data-testid={`button-edit-task-${tk.id}`}>
                                <Pencil /> {t("meetings.editTask")}
                              </GuardedButton>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      <AssignPreparerDialog meeting={assign} onOpenChange={(o) => !o && setAssign(null)} />
      <TaskDialog open={!!taskEdit || taskNew} onOpenChange={(o) => { if (!o) { setTaskEdit(null); setTaskNew(false); } }} task={taskEdit} meetingId={m?.id} canSetOwner={perm("prep.setOwner").allowed} />
    </>
  );
}
