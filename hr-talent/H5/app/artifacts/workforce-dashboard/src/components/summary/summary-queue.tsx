import { useMemo, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, FilePlus2, Inbox, Sparkles } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { EmptyState, GatedButton, Panel, StatusBadge } from "@/components/common/ui-bits";
import { SummaryPanel } from "./summary-panel";
import { months, sites } from "@/data/seed";
import type { Month, Scope, Summary, SummaryStatus } from "@/data/types";
import { useT } from "@/i18n/i18n";
import { tpl } from "@/i18n/translations";
import { fmtDateTime, fmtMonth, fmtNum, scopeLabel } from "@/lib/format";
import { can } from "@/lib/permissions";
import { ALL, siteCode } from "@/lib/workforce";
import { actions, getPerson, useAppState, useCurrentPerson } from "@/store/store";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const STATUSES: SummaryStatus[] = ["draft", "submitted", "approved", "rejected"];
type SortKey = "month" | "scope" | "author" | "lastEdited" | "status";

export function SummaryQueue() {
  const { t, lang } = useT();
  const { data } = useAppState();
  const person = useCurrentPerson();
  const { toast } = useToast();
  const search = useSearch();
  const [, nav] = useLocation();
  const openId = new URLSearchParams(search).get("summary");
  const open = openId ? data.summaries.find((s) => s.id === openId) : undefined;
  const [status, setStatus] = useState<"all" | SummaryStatus>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "lastEdited", dir: -1 });
  const [newOpen, setNewOpen] = useState(false);
  const [nMonth, setNMonth] = useState<Month>("2026-10");
  const [nScope, setNScope] = useState<Scope>(person.role === "field_ops_director" ? "Grenoble" : ALL);

  const openSummary = (id: string | null) => nav(id ? `/planner?summary=${id}` : "/planner");
  const val = (s: Summary, k: SortKey) => k === "month" ? s.month : k === "scope" ? scopeLabel(s.scope, t) : k === "author" ? getPerson(s.createdBy).name : k === "lastEdited" ? s.lastEditedAt : STATUSES.indexOf(s.status);
  const rows = useMemo(() => data.summaries.filter((s) => status === "all" || s.status === status)
    .sort((a, b) => { const x = val(a, sort.key), y = val(b, sort.key); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.summaries, status, sort, lang]);

  const anyCreate = can(person, "draft_summary");
  const scopeGate = can(person, "draft_summary", { scope: nScope });
  const create = () => {
    const id = `SUM-${nMonth}-${siteCode(nScope)}`;
    if (data.summaries.some((s) => s.id === id)) {
      toast({ title: t.queue.existsOpened, description: id });
      setNewOpen(false); openSummary(id); return;
    }
    const r = actions.createSummary(nMonth, nScope);
    if (r.ok && r.id) { toast({ title: t.toasts.created, description: r.id }); setNewOpen(false); openSummary(r.id); }
    else toast({ title: t.toasts.denied, description: r.reasonKey ? t.reasons[r.reasonKey] : undefined, variant: "destructive" });
  };

  const cols: { key: SortKey | null; label: string }[] = [
    { key: null, label: t.queue.id }, { key: "month", label: t.common.month }, { key: "scope", label: t.common.scope },
    { key: "author", label: t.common.author }, { key: "lastEdited", label: t.queue.lastEdited }, { key: null, label: t.queue.scenario }, { key: "status", label: t.common.status },
  ];

  return (
    <>
      <Panel className="mt-4" title={t.queue.title} subtitle={t.queue.subtitle} actions={
        <GatedButton gate={anyCreate} size="sm" onClick={() => setNewOpen(true)} data-testid="button-new-summary"><FilePlus2 />{t.queue.newSummary}</GatedButton>
      }>
        <div className="flex flex-wrap items-center gap-1 border-b px-4 py-2.5">
          {(["all", ...STATUSES] as const).map((st) => {
            const n = st === "all" ? data.summaries.length : data.summaries.filter((s) => s.status === st).length;
            return (
              <button key={st} onClick={() => setStatus(st)} data-testid={`filter-status-${st}`}
                className={cn("h-7 rounded-md px-2.5 text-[12px] font-medium transition-colors", status === st ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                {st === "all" ? t.common.all : t.status[st]} <span className="ml-0.5 opacity-70 tabular">{fmtNum(n, lang)}</span>
              </button>
            );
          })}
          <span className="ml-auto text-xs text-muted-foreground">{tpl(t.queue.count, { n: fmtNum(rows.length, lang) })}</span>
        </div>
        {rows.length === 0 ? (
          status === "all"
            ? <EmptyState icon={<Inbox className="size-5" />} title={t.queue.emptyAll} body={t.queue.emptyAllBody} />
            : <EmptyState icon={<Inbox className="size-5" />} title={tpl(t.queue.emptyFilter, { status: t.status[status].toLowerCase() })} body={t.queue.emptyFilterBody}
                action={<Button size="sm" variant="outline" onClick={() => setStatus("all")}>{t.common.clear}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[12.5px]">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  {cols.map((c, i) => (
                    <th key={i} className="px-3 py-2 font-medium first:pl-4">
                      {c.key ? (
                        <button className={cn("inline-flex items-center gap-1 hover:text-foreground", sort.key === c.key && "text-foreground")} data-testid={`sort-queue-${c.key}`}
                          onClick={() => setSort((s) => ({ key: c.key!, dir: s.key === c.key ? (s.dir === 1 ? -1 : 1) : 1 }))}>
                          {c.label}{sort.key === c.key ? (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />) : <ArrowUpDown className="size-3 opacity-40" />}
                        </button>
                      ) : c.label}
                    </th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((s, i) => {
                  const sc = s.scenarioId ? data.scenarios.find((x) => x.id === s.scenarioId) : null;
                  return (
                    <tr key={s.id} onClick={() => openSummary(s.id)} style={{ animationDelay: `${i * 25}ms` }} data-testid={`row-summary-${s.id}`}
                      className={cn("rise-in group cursor-pointer border-b border-border/60 last:border-0 hover:bg-primary-soft/60", openId === s.id && "bg-primary-soft")}>
                      <td className="py-2.5 pl-4 pr-3 font-mono text-[11px] text-muted-foreground">{s.id}{s.aiDrafted && <Sparkles className="ml-1 inline size-3 text-primary" />}</td>
                      <td className="px-3">{fmtMonth(s.month, t)}</td>
                      <td className="px-3 font-medium">{scopeLabel(s.scope, t)}</td>
                      <td className="px-3"><p>{getPerson(s.createdBy).name}</p><p className="text-[11px] text-muted-foreground">{t.roles[getPerson(s.createdBy).role]}</p></td>
                      <td className="px-3 tabular text-muted-foreground"><p>{fmtDateTime(s.lastEditedAt, t)}</p><p className="text-[11px]">{getPerson(s.lastEditedBy).name}</p></td>
                      <td className="max-w-[200px] px-3">{sc ? <span className="block truncate"><span className="mr-1 rounded-full border border-dashed border-primary/40 px-1.5 text-[10px] text-primary">{t.planner.forecastBadge}</span>{sc.name}</span> : <span className="text-muted-foreground">-</span>}</td>
                      <td className="px-3"><StatusBadge status={s.status} /></td>
                      <td className="pr-3"><ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Sheet open={!!open} onOpenChange={(o) => !o && openSummary(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-[640px]">
          {open && (
            <>
              <SheetHeader className="border-b bg-primary-soft/50 px-5 pb-4 pt-5 text-left">
                <SheetTitle className="text-xl" data-testid="text-summary-drawer-title">{tpl(t.queue.drawerTitle, { scope: scopeLabel(open.scope, t), month: fmtMonth(open.month, t, true) })}</SheetTitle>
                <SheetDescription>{t.summary.title}</SheetDescription>
              </SheetHeader>
              <div className="px-5 py-4"><SummaryPanel summaryId={open.id} /></div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t.queue.newTitle}</DialogTitle><DialogDescription>{t.queue.newBody}</DialogDescription></DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">{t.common.month}</Label>
              <Select value={nMonth} onValueChange={(v) => setNMonth(v as Month)}>
                <SelectTrigger data-testid="select-new-month"><SelectValue /></SelectTrigger>
                <SelectContent>{months.map((m) => <SelectItem key={m} value={m}>{fmtMonth(m, t, true)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">{t.common.scope}</Label>
              <Select value={nScope} onValueChange={(v) => setNScope(v as Scope)}>
                <SelectTrigger data-testid="select-new-scope"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>{t.common.allSites}</SelectItem>
                  {sites.map((s) => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {!scopeGate.allowed && scopeGate.reasonKey && <p className="text-xs text-destructive">{t.reasons[scopeGate.reasonKey]}</p>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewOpen(false)}>{t.common.cancel}</Button>
            <GatedButton gate={scopeGate} onClick={create} data-testid="button-confirm-new-summary">{t.queue.create}</GatedButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
