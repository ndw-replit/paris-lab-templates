import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { Layers, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, GatedButton, PageHeader, Panel, ScopeLabel, StageBadge, StatusBadge } from "@/components/kit";
import { useI18n } from "@/i18n";
import { useStore } from "@/lib/store";

export default function Problems() {
  const { t } = useI18n();
  const store = useStore();
  const [, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [fault, setFault] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const linkedTo = useMemo(() => {
    const m = new Map<string, string>();
    store.state.problems.forEach((p) => p.linkedTicketIds.forEach((id) => m.set(id, p.id)));
    return m;
  }, [store.state.problems]);
  const create = () => {
    const id = store.createProblem({ title: title.trim(), fault: fault.trim(), ticketIds: picked });
    if (id) { setOpen(false); setLocation(`/problems/${id}`); }
  };

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader title={t("pr.title")} subtitle={t("pr.subtitle")} eyebrow={<ScopeLabel>{t("pr.scope", { n: store.state.problems.length })}</ScopeLabel>}
        actions={<GatedButton perm="problem.create" data-testid="button-new-problem" onClick={() => { setTitle(""); setFault(""); setPicked([]); setOpen(true); }}><Plus className="h-4 w-4" />{t("pr.new")}</GatedButton>} />
      <Panel className="rise overflow-hidden">
        {store.state.problems.length === 0 ? <EmptyState icon={Layers} title={t("pr.emptyTitle")} body={t("pr.emptyBody")} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[13px]">
              <thead className="bg-muted/80 text-[11.5px] text-muted-foreground">
                <tr>{[t("pr.problem"), t("pr.fault"), t("pr.linked"), t("pr.owner"), t("pr.stage"), t("pr.update")].map((h) => <th key={h} className="px-4 py-2 text-left font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {store.state.problems.map((p) => (
                  <tr key={p.id} data-testid={`row-problem-${p.id}`} onClick={() => setLocation(`/problems/${p.id}`)} className="cursor-pointer border-b border-border/70 transition-colors last:border-0 hover:bg-[hsl(var(--brand-accent-soft))]/40">
                    <td className="px-4 py-3"><Link href={`/problems/${p.id}`} className="font-mono text-[12px] font-semibold text-primary">{p.id}</Link><div className="font-medium">{p.title}</div></td>
                    <td className="px-4 py-3 text-muted-foreground">{p.fault}</td>
                    <td className="px-4 py-3"><span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-primary/10 px-2 text-[12px] font-semibold text-primary tnum">{p.linkedTicketIds.length}</span></td>
                    <td className="px-4 py-3">{p.owner ?? <span className="text-muted-foreground">{t("common.unassigned")}</span>}</td>
                    <td className="px-4 py-3"><StageBadge stage={p.stage} /></td>
                    <td className="px-4 py-3"><StatusBadge status={p.update.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{t("pr.newTitle")}</DialogTitle><DialogDescription>{t("pr.emptyBody")}</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div><label className="mb-1 block text-[12px] font-medium">{t("pr.titleField")} *</label><Input data-testid="input-problem-title" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div><label className="mb-1 block text-[12px] font-medium">{t("pr.faultField")} *</label><Input data-testid="input-problem-fault" value={fault} onChange={(e) => setFault(e.target.value)} /></div>
            <div>
              <label className="mb-1 block text-[12px] font-medium">{t("pr.chooseTickets")}</label>
              <div className="max-h-56 overflow-y-auto rounded-md border border-border scroll-thin">
                {store.state.tickets.map((x) => {
                  const other = linkedTo.get(x.id);
                  return (
                    <label key={x.id} className={`flex items-center gap-2.5 border-b border-border/60 px-3 py-1.5 text-[12.5px] last:border-0 ${other ? "opacity-50" : "cursor-pointer hover:bg-muted/60"}`}>
                      <Checkbox data-testid={`check-link-${x.id}`} disabled={!!other} checked={picked.includes(x.id)} onCheckedChange={(c) => setPicked((s) => (c ? [...s, x.id] : s.filter((y) => y !== x.id)))} />
                      <span className="w-16 font-mono text-[11px] text-primary">{x.id}</span><span className="flex-1 truncate">{x.subject}</span>
                      {other && <span className="text-[11px] text-muted-foreground">{t("pr.linkedElsewhere", { id: other })}</span>}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button data-testid="button-create-problem" disabled={!title.trim() || !fault.trim()} onClick={create}>{t("pr.create")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
