import { Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { SAFETY_SESSIONS, STAFF_POOL } from "@/data/seed";
import { useT } from "@/i18n";
import { useWorkspace } from "@/state/store";
import { progressOf } from "@/lib/derive";
import type { HireRecord, Plan, TaskStatus } from "@/state/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Guarded } from "@/components/common/guarded";
import { MissingBadge, ProgressMini, TaskStatusBadge } from "@/components/common/badges";
import { Panel } from "@/components/common/layout-bits";

const STATUSES: TaskStatus[] = ["notStarted", "scheduled", "done"];

export function ChecklistTab({ hire, plan }: { hire: HireRecord; plan: Plan }) {
  const { t, fmt, tv } = useT();
  const ws = useWorkspace();
  const ctx = { hireId: hire.id, status: plan.status };
  const staff = STAFF_POOL.filter((s) => s.site === hire.site);
  const sessions = SAFETY_SESSIONS.filter((s) => s.site === hire.site);
  const rows: [string, React.ReactNode][] = [
    [t("hr_role"), tv(hire.role)], [t("hr_site"), hire.site], [t("hr_start"), fmt(hire.startDate, "short")],
    [t("hr_manager"), hire.manager], [t("hr_buddy"), hire.buddy || <MissingBadge />],
    [t("hr_safety"), hire.safety === "done" ? t("safety_done") : <span className="text-warning font-medium">{t("safety_notStarted")}</span>],
  ];

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <Panel title={<span className="flex items-center gap-1.5"><Lock className="size-3.5 text-muted-foreground" />{t("hr_title")}</span>} hint={t("hr_hint")} className="bg-muted/40">
          <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-[13px]" data-testid="card-hr-record">
            {rows.map(([k, v]) => (<div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>))}
          </dl>
        </Panel>
        <Panel title={<span className="flex items-center gap-1.5"><Sparkles className="size-3.5 text-accent-strong" />{t("pc_title")}</span>} hint={t("pc_hint")} className="border-accent/50 border-dashed">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-muted-foreground">{t("pc_buddy")}</div>
              {hire.buddy && !plan.proposedBuddy ? <p className="text-xs text-muted-foreground italic">{t("pc_noneNeeded")}</p> : null}
              <Guarded denial={ws.can("assignBuddy", ctx)}>
                <Select value={plan.proposedBuddy ?? undefined} onValueChange={(v) => { if (ws.assignBuddy(hire.id, v)) toast.success(t("pc_buddySaved", { name: v, id: hire.id })); }}>
                  <SelectTrigger className="h-9 w-full" data-testid="select-proposed-buddy"><SelectValue placeholder={t("pc_buddyPick")} /></SelectTrigger>
                  <SelectContent>
                    {staff.map((s) => (<SelectItem key={s.name} value={s.name}>{s.name} <span className="text-muted-foreground">· {tv(s.title)}</span></SelectItem>))}
                  </SelectContent>
                </Select>
              </Guarded>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-muted-foreground">{t("pc_safety")}</div>
              {hire.safety === "done" && !plan.proposedSafetyDate ? <p className="text-xs text-muted-foreground italic">{t("pc_noneNeeded")}</p> : null}
              <Guarded denial={ws.can("recordSafety", ctx)}>
                <Select value={plan.proposedSafetyDate ?? undefined} onValueChange={(v) => { if (ws.recordSafetyDate(hire.id, v)) toast.success(t("pc_safetySaved", { date: fmt(v, "short"), id: hire.id })); }}>
                  <SelectTrigger className="h-9 w-full" data-testid="select-proposed-safety"><SelectValue placeholder={t("pc_safetyPick")} /></SelectTrigger>
                  <SelectContent>
                    {sessions.map((s) => (<SelectItem key={s.date} value={s.date}>{fmt(s.date, "day")} · {s.time} <span className="text-muted-foreground">· {s.venue}</span></SelectItem>))}
                  </SelectContent>
                </Select>
              </Guarded>
            </div>
          </div>
        </Panel>
      </div>

      <Panel title={t("tasks_title")} actions={<ProgressMini value={progressOf(plan)} />} bodyClassName="p-0">
        <ul className="divide-y">
          {plan.tasks.map((task) => (
            <li key={task.key} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/40 transition-colors" data-testid={`row-task-${task.key}`}>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium">{t(`task_${task.key}`)}</div>
                <div className="text-xs text-muted-foreground">{[task.owner, task.due ? fmt(task.due, "day") : null].filter(Boolean).join(" · ") || t("notSet")}</div>
              </div>
              <TaskStatusBadge status={task.status} />
              <Guarded denial={ws.can("tickTasks", ctx)}>
                <Select value={task.status} onValueChange={(v) => { if (ws.setTaskStatus(hire.id, task.key, v as TaskStatus)) toast.success(t("task_saved", { task: t(`task_${task.key}`), status: t(`taskStatus_${v as TaskStatus}`) })); }}>
                  <SelectTrigger className="h-8 w-[136px] text-xs" data-testid={`select-task-${task.key}`}><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{t(`taskStatus_${s}`)}</SelectItem>)}</SelectContent>
                </Select>
              </Guarded>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
