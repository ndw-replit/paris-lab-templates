import { useState } from "react";
import { addDays, format, parseISO, startOfWeek } from "date-fns";
import { CheckCircle2, GripVertical, Save, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { emailFor } from "@/config/brand";
import { HIRES, PEOPLE, STAFF_POOL } from "@/data/seed";
import { useT } from "@/i18n";
import { useWorkspace, type PlannerChange } from "@/state/store";
import { cn } from "@/lib/utils";
import { useStarterDrawer } from "@/lib/nav";
import type { HireRecord, PlanTask, TaskKey } from "@/state/types";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Guarded } from "@/components/common/guarded";
import { PersonAvatar } from "@/components/common/layout-bits";

export type Staged = Record<string, PlannerChange>;
const NONE = "__none";
const TONE: Record<TaskKey, string> = {
  buddy: "border-l-primary", safety: "border-l-accent", handbook: "border-l-chart-3", welcome: "border-l-chart-4",
  equipment: "border-l-chart-5", serviceDesk: "border-l-chart-5",
};

function TaskChip({ hire, task, staged, canMove, onChange, days }: {
  hire: HireRecord; task: PlanTask; staged: boolean; canMove: boolean; days: string[];
  onChange: (due: string | null, owner: string | null) => void;
}) {
  const { t, fmt } = useT();
  const owners = Array.from(new Set([hire.manager, ...STAFF_POOL.filter((s) => s.site === hire.site).map((s) => s.name), PEOPLE[1].name]));
  const chip = (
    <button draggable={canMove} data-testid={`chip-${hire.id}-${task.key}`}
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", `${hire.id}|${task.key}`); e.dataTransfer.effectAllowed = "move"; }}
      className={cn("w-full text-left rounded-md border border-l-[3px] bg-card px-2 py-1.5 text-[11.5px] leading-tight transition-all hover:shadow-sm hover:-translate-y-px",
        TONE[task.key], staged && "ring-1 ring-accent ring-offset-1 ring-offset-background bg-accent-soft/60", task.status === "done" && "opacity-70", canMove && "cursor-grab active:cursor-grabbing")}>
      <span className="flex items-center gap-1">
        {canMove && <GripVertical className="size-3 text-muted-foreground shrink-0" />}
        <span className="font-medium truncate flex-1">{t(`task_${task.key}`)}</span>
        {task.status === "done" && <CheckCircle2 className="size-3 text-success shrink-0" />}
      </span>
      <span className="block text-[10.5px] text-muted-foreground truncate mt-0.5">{task.owner ?? t("notSet")}{task.due && !days.includes(task.due) ? ` · ${fmt(task.due, "day")}` : ""}</span>
    </button>
  );
  return (
    <Popover>
      <PopoverTrigger asChild>{chip}</PopoverTrigger>
      <PopoverContent className="w-64 space-y-3" align="start">
        <div className="text-[13px] font-semibold">{t(`task_${task.key}`)} <span className="text-muted-foreground font-normal">· {hire.id}</span></div>
        <div className="space-y-1">
          <div className="text-[11px] text-muted-foreground">{t("pn_moveTo")}</div>
          <Select disabled={!canMove} value={task.due ?? NONE} onValueChange={(v) => onChange(v === NONE ? null : v, task.owner)}>
            <SelectTrigger className="h-8 text-xs" data-testid={`select-move-${hire.id}-${task.key}`}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>{t("pn_noDate")}</SelectItem>
              {days.map((d) => <SelectItem key={d} value={d}>{fmt(d, "day")}</SelectItem>)}
              {task.due && !days.includes(task.due) && <SelectItem value={task.due}>{fmt(task.due, "day")}</SelectItem>}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <div className="text-[11px] text-muted-foreground">{t("pn_owner")}</div>
          <Select disabled={!canMove} value={task.owner ?? NONE} onValueChange={(v) => onChange(task.due, v === NONE ? null : v)}>
            <SelectTrigger className="h-8 text-xs" data-testid={`select-owner-${hire.id}-${task.key}`}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>{t("notSet")}</SelectItem>
              {owners.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
          {task.owner && <div className="text-[10.5px] text-muted-foreground font-mono truncate">{emailFor(task.owner)}</div>}
        </div>
        {!canMove && <p className="text-[11px] text-muted-foreground">{t("pn_readOnlyHint")}</p>}
      </PopoverContent>
    </Popover>
  );
}

export function WeekGrid({ startDate, staged, setStaged }: { startDate: string; staged: Staged; setStaged: (fn: (s: Staged) => Staged) => void }) {
  const { t, fmt } = useT();
  const ws = useWorkspace();
  const drawer = useStarterDrawer();
  const [over, setOver] = useState<string | null>(null);
  const monday = startOfWeek(parseISO(startDate), { weekStartsOn: 1 });
  const days = Array.from({ length: 5 }, (_, i) => format(addDays(monday, i), "yyyy-MM-dd"));
  const hires = HIRES.filter((h) => h.startDate === startDate);

  const effective = (hireId: string): PlanTask[] => ws.data.plans[hireId].tasks.map((x) => {
    const c = staged[hireId]?.[x.key];
    return c ? { ...x, due: c.due, owner: c.owner } : x;
  });
  const stage = (hireId: string, key: TaskKey, due: string | null, owner: string | null) => {
    const orig = ws.data.plans[hireId].tasks.find((x) => x.key === key)!;
    setStaged((s) => {
      const cur = { ...(s[hireId] ?? {}) };
      if (orig.due === due && orig.owner === owner) delete cur[key]; else cur[key] = { due, owner };
      const next = { ...s, [hireId]: cur };
      if (Object.keys(cur).length === 0) delete next[hireId];
      return next;
    });
  };
  const drop = (hireId: string, day: string | null, e: React.DragEvent) => {
    e.preventDefault(); setOver(null);
    const [hid, key] = e.dataTransfer.getData("text/plain").split("|");
    if (hid !== hireId) return;
    const task = effective(hireId).find((x) => x.key === key);
    if (task) stage(hireId, key as TaskKey, day, task.owner);
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b bg-gradient-to-r from-primary-soft to-transparent">
        <div className="flex items-baseline gap-3">
          <h3 className="text-[14px] font-semibold">{fmt(startDate, "day")}</h3>
          <span className="text-xs text-muted-foreground">{t("pn_week", { date: fmt(days[0], "day") })} · {t("pn_starters", { n: hires.length })}</span>
        </div>
      </div>
      <div className="overflow-x-auto scrollbar-thin">
        <div className="grid min-w-[1060px]" style={{ gridTemplateColumns: "200px repeat(5, minmax(120px, 1fr)) 160px" }}>
          <div className="px-3 py-2 text-[11px] text-muted-foreground border-b" />
          {days.map((d) => (
            <div key={d} className={cn("px-2 py-2 text-[11px] font-medium border-b border-l text-muted-foreground", d === startDate && "text-primary bg-primary-soft/50")}>{fmt(d, "day")}</div>
          ))}
          <div className="px-2 py-2 text-[11px] font-medium border-b border-l text-muted-foreground bg-muted/40">{t("pn_unscheduled")}</div>
          {hires.map((h) => {
            const tasks = effective(h.id);
            const plan = ws.data.plans[h.id];
            const denial = ws.can("movePlanner", { hireId: h.id, status: plan.status });
            const n = Object.keys(staged[h.id] ?? {}).length;
            const cell = (day: string | null) => {
              const id = `${h.id}-${day ?? "tray"}`;
              const items = tasks.filter((x) => (day ? x.due === day : !x.due || !days.includes(x.due)));
              return (
                <div key={id} onDragOver={(e) => { if (!denial) { e.preventDefault(); setOver(id); } }} onDragLeave={() => setOver(null)} onDrop={(e) => !denial && drop(h.id, day, e)}
                  className={cn("border-l border-b p-1.5 space-y-1 min-h-[76px] transition-colors", !day && "bg-muted/30", day === h.startDate && "bg-primary-soft/30", over === id && "bg-accent-soft")}>
                  {items.map((x) => <TaskChip key={x.key} hire={h} task={x} days={days} canMove={!denial} staged={!!staged[h.id]?.[x.key]} onChange={(due, owner) => stage(h.id, x.key, due, owner)} />)}
                </div>
              );
            };
            return (
              <div key={h.id} className="contents">
                <div className="border-b px-3 py-2.5 flex flex-col gap-1.5">
                  <button onClick={() => drawer.open(h.id, "plan")} className="flex items-center gap-2 text-left group" data-testid={`link-planner-${h.id}`}>
                    <PersonAvatar name={h.name} size="sm" />
                    <span className="min-w-0"><span className="block text-[12.5px] font-medium truncate group-hover:text-primary">{h.name}</span><span className="block text-[10.5px] text-muted-foreground">{h.id} · {h.site}</span></span>
                  </button>
                  {n > 0 && (
                    <div className="flex items-center gap-1 animate-rise">
                      <Guarded denial={denial}>
                        <Button size="sm" className="h-7 px-2 text-[11px]" data-testid={`button-save-planner-${h.id}`}
                          onClick={() => {
                            const c = ws.savePlannerChanges(h.id, staged[h.id]);
                            if (c > 0) { toast.success(t("pl_tasksSaved", { n: c, id: h.id })); setStaged((s) => { const x = { ...s }; delete x[h.id]; return x; }); }
                          }}><Save className="size-3" />{t("pn_saveToPlan")}</Button>
                      </Guarded>
                      <Button size="sm" variant="ghost" className="h-7 px-1.5" onClick={() => { setStaged((s) => { const x = { ...s }; delete x[h.id]; return x; }); toast(t("pn_discarded")); }} data-testid={`button-discard-planner-${h.id}`}><Undo2 className="size-3" /></Button>
                      <span className="text-[10px] text-accent-strong font-medium">{t("pn_staged", { n })}</span>
                    </div>
                  )}
                </div>
                {days.map((d) => cell(d))}
                {cell(null)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
