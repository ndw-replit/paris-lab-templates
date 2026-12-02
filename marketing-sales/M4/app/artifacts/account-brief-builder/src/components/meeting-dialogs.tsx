import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, CalendarClock } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/i18n/i18n";
import { useWorkspace } from "@/store/workspace";
import { APP_USER_IDS, TODAY } from "@/data/seed";
import { addDays, briefDueFor } from "@/lib/dates";
import { personName } from "@/lib/domain";
import type { Meeting, PrepTask } from "@/data/types";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[12px] font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function usePreparers() {
  const { ws } = useWorkspace();
  return ws.people.filter((p) => APP_USER_IDS.includes(p.id) && p.roleId !== "internal_audit" && p.roleId !== "cfo");
}

export function CreateMeetingDialog({ open, onOpenChange, accountId }: { open: boolean; onOpenChange: (o: boolean) => void; accountId?: string }) {
  const { ws, actions } = useWorkspace();
  const { t, fmtDate } = useI18n();
  const { toast } = useToast();
  const preparers = usePreparers();
  const [acc, setAcc] = useState(accountId ?? ws.accounts[0].id);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(addDays(TODAY, 7));
  const [time, setTime] = useState("10:00");
  const [dur, setDur] = useState("60");
  const [loc, setLoc] = useState("");
  const [prep, setPrep] = useState<string>("none");
  const [err, setErr] = useState(false);
  useEffect(() => {
    if (open) {
      setAcc(accountId ?? ws.accounts[0].id);
      setTitle("");
      setDate(addDays(TODAY, 7));
      setTime("10:00");
      setDur("60");
      setLoc("");
      setPrep("none");
      setErr(false);
    }
  }, [open, accountId, ws.accounts]);
  const submit = () => {
    if (!title.trim()) return setErr(true);
    actions.createMeeting({ accountId: acc, title: title.trim(), date, time, durationMin: Number(dur) || 60, location: loc.trim(), preparerId: prep === "none" ? null : prep });
    toast({ title: t("meetings.created"), description: t("meetings.createdBody", { date: fmtDate(briefDueFor(date)) }) });
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{t("meetings.create")}</DialogTitle>
          <DialogDescription>{t("meetings.briefDueCalc")}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Field label={t("common.account")}>
              <Select value={acc} onValueChange={setAcc} disabled={!!accountId}>
                <SelectTrigger data-testid="select-meeting-account">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ws.accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="col-span-2">
            <Field label={t("common.title")}>
              <Input value={title} onChange={(e) => { setTitle(e.target.value); setErr(false); }} data-testid="input-meeting-title" />
              {err && <p className="text-[11.5px] text-destructive">{t("meetings.titleRequired")}</p>}
            </Field>
          </div>
          <Field label={t("common.date")}>
            <Input type="date" value={date} min={TODAY} onChange={(e) => e.target.value && setDate(e.target.value)} data-testid="input-meeting-date" />
          </Field>
          <Field label={t("common.time")}>
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} data-testid="input-meeting-time" />
          </Field>
          <Field label={t("meetings.duration")}>
            <Input type="number" min={15} step={15} value={dur} onChange={(e) => setDur(e.target.value)} data-testid="input-meeting-duration" />
          </Field>
          <Field label={t("common.preparer")}>
            <Select value={prep} onValueChange={setPrep}>
              <SelectTrigger data-testid="select-meeting-preparer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{t("common.unassigned")}</SelectItem>
                {preparers.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.firstName} {p.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="col-span-2">
            <Field label={t("common.location")}>
              <Input value={loc} onChange={(e) => setLoc(e.target.value)} data-testid="input-meeting-location" />
            </Field>
          </div>
          <div className="col-span-2 flex items-center justify-between rounded-md border border-accent/50 bg-accent/10 px-3 py-2 text-[12.5px]">
            <span className="text-muted-foreground">{t("common.briefDue")}</span>
            <span className="font-semibold tnum">{fmtDate(briefDueFor(date), "weekday")}</span>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit} data-testid="button-confirm-create-meeting">
            {t("meetings.create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RescheduleDialog({ meeting, onOpenChange }: { meeting: Meeting | null; onOpenChange: (o: boolean) => void }) {
  const { ws, actions } = useWorkspace();
  const { t, fmtDate } = useI18n();
  const { toast } = useToast();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  useEffect(() => {
    if (meeting) {
      setDate(meeting.date);
      setTime(meeting.time);
    }
  }, [meeting]);
  if (!meeting) return null;
  const acc = ws.accounts.find((a) => a.id === meeting.accountId);
  const newDue = date ? briefDueFor(date) : meeting.briefDueDate;
  return (
    <Dialog open={!!meeting} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{t("meetings.rescheduleTitle")}</DialogTitle>
          <DialogDescription>
            {acc?.name} · {meeting.title}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("meetings.newDate")}>
            <Input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} data-testid="input-reschedule-date" />
          </Field>
          <Field label={t("common.time")}>
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} data-testid="input-reschedule-time" />
          </Field>
        </div>
        <div className="rounded-md border border-border bg-background p-3 text-[12.5px]">
          <div className="label-caps mb-2">{t("meetings.briefDueCalc")}</div>
          <div className="flex items-center gap-3 tnum">
            <span className="text-muted-foreground line-through decoration-muted-foreground/40">{fmtDate(meeting.briefDueDate, "weekday")}</span>
            <ArrowRight className="h-3.5 w-3.5 text-accent" />
            <span className="font-semibold text-foreground">{fmtDate(newDue, "weekday")}</span>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            data-testid="button-confirm-reschedule"
            disabled={!date || (date === meeting.date && time === meeting.time)}
            onClick={() => {
              const r = actions.rescheduleMeeting(meeting.id, date, time);
              toast({ title: t("meetings.rescheduled"), description: t("meetings.rescheduledBody", { before: fmtDate(r.before), after: fmtDate(r.after) }) });
              onOpenChange(false);
            }}
          >
            <CalendarClock /> {t("meetings.reschedule")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AssignPreparerDialog({ meeting, onOpenChange }: { meeting: Meeting | null; onOpenChange: (o: boolean) => void }) {
  const { ws, actions } = useWorkspace();
  const { t } = useI18n();
  const { toast } = useToast();
  const preparers = usePreparers();
  const [pid, setPid] = useState("");
  useEffect(() => {
    if (meeting) setPid(meeting.preparerId ?? "");
  }, [meeting]);
  if (!meeting) return null;
  const acc = ws.accounts.find((a) => a.id === meeting.accountId);
  return (
    <Dialog open={!!meeting} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{t("overview.assign.title")}</DialogTitle>
          <DialogDescription>{t("overview.assign.body", { meeting: `${acc?.name} · ${meeting.title}` })}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          {preparers.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPid(p.id)}
              data-testid={`option-preparer-${p.id}`}
              className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-[13px] transition-colors ${pid === p.id ? "border-primary bg-primary/[0.05]" : "border-border hover:bg-muted/50"}`}
            >
              <span>
                <span className="font-medium">
                  {p.firstName} {p.lastName}
                </span>
                <span className="ml-2 text-muted-foreground">{t(`role.${p.roleId}` as "role.cfo")}</span>
              </span>
              <span className={`h-3.5 w-3.5 rounded-full border-2 ${pid === p.id ? "border-primary bg-primary shadow-[inset_0_0_0_2px_hsl(var(--card))]" : "border-input"}`} />
            </button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={!pid || pid === meeting.preparerId}
            data-testid="button-confirm-preparer"
            onClick={() => {
              actions.assignPreparer(meeting.id, pid);
              toast({ title: t("meetings.preparerSet"), description: `${personName(ws, pid)} · ${acc?.name}` });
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

export function TaskDialog({
  open,
  onOpenChange,
  task,
  meetingId,
  canSetOwner,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  task?: PrepTask | null;
  meetingId?: string;
  canSetOwner: boolean;
}) {
  const { ws, actions, me } = useWorkspace();
  const { t } = useI18n();
  const { toast } = useToast();
  const preparers = usePreparers();
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState(me.id);
  const [due, setDue] = useState(TODAY);
  const [mid, setMid] = useState(meetingId ?? "");
  useEffect(() => {
    if (open) {
      setTitle(task?.title ?? "");
      setOwner(task?.ownerId ?? "p-claire");
      setDue(task?.dueDate ?? addDays(TODAY, 1));
      setMid(task?.meetingId ?? meetingId ?? ws.meetings.find((m) => m.date >= TODAY)?.id ?? "");
    }
  }, [open, task, meetingId, ws.meetings]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{task ? t("meetings.editTask") : t("meetings.addTask")}</DialogTitle>
          <DialogDescription>{t("meetings.prepTasks")}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Field label={t("common.meeting")}>
              <Select value={mid} onValueChange={setMid} disabled={!!task}>
                <SelectTrigger data-testid="select-task-meeting">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ws.meetings.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {ws.accounts.find((a) => a.id === m.accountId)?.name} · {m.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <div className="col-span-2">
            <Field label={t("meetings.taskTitle")}>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} data-testid="input-task-title" />
            </Field>
          </div>
          <Field label={t("meetings.taskOwner")}>
            <Select value={owner} onValueChange={setOwner} disabled={!canSetOwner}>
              <SelectTrigger data-testid="select-task-owner">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {preparers.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.firstName} {p.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("common.dueDate")}>
            <Input type="date" value={due} onChange={(e) => e.target.value && setDue(e.target.value)} data-testid="input-task-due" />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={!title.trim() || !mid}
            data-testid="button-confirm-task"
            onClick={() => {
              if (task) {
                actions.updateTask(task.id, { title: title.trim(), ownerId: owner, dueDate: due });
                toast({ title: t("meetings.taskUpdated") });
              } else {
                actions.createTask({ meetingId: mid, title: title.trim(), ownerId: owner, dueDate: due });
                toast({ title: t("meetings.taskCreated") });
              }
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
