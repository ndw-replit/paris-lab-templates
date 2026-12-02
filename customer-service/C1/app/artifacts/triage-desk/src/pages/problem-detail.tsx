import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Link2, Link2Off, SearchX, School } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { EmptyState, GatedButton, NativeSelect, OwnerSelect, PageHeader, Panel, ScopeLabel, StageBadge, StatusBadge, WaitCell, WithReason } from "@/components/kit";
import { ApprovalActions, ItemEditor, ItemHistory } from "@/components/approval";
import { useTicketParam } from "@/components/ticket-drawer";
import { useI18n } from "@/i18n";
import { useStore } from "@/lib/store";
import type { Stage } from "@/data/seed";

export default function ProblemDetail() {
  const params = useParams<{ id: string }>();
  const { t, fmtTime } = useI18n();
  const store = useStore();
  const { open } = useTicketParam();
  const p = store.state.problems.find((x) => x.id === params.id);
  const [stage, setStage] = useState<Stage>("new");
  const [hyp, setHyp] = useState("");
  const [notes, setNotes] = useState("");
  useEffect(() => { if (p) { setStage(p.stage); setHyp(p.causeHypothesis); setNotes(p.investigationNotes); } }, [p?.id, p?.stage, p?.causeHypothesis, p?.investigationNotes]);

  if (!p) return <Panel><EmptyState icon={SearchX} title={t("pr.notFound")} action={<Link href="/problems" className="text-[13px] font-medium text-primary hover:underline">{t("pr.back")}</Link>} /></Panel>;

  const linked = store.state.tickets.filter((x) => p.linkedTicketIds.includes(x.id));
  const taken = new Set(store.state.problems.flatMap((x) => x.linkedTicketIds));
  const available = store.state.tickets.filter((x) => !taken.has(x.id));
  const dirty = stage !== p.stage || hyp !== p.causeHypothesis || notes !== p.investigationNotes;
  const editDeny = store.denyText("problem.edit");

  return (
    <div className="mx-auto max-w-[1300px]">
      <Link href="/problems" data-testid="link-back-problems" className="mb-3 inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />{t("pr.back")}</Link>
      <PageHeader eyebrow={<div className="flex items-center gap-2"><span className="font-mono text-[12px] font-semibold text-primary">{p.id}</span><StageBadge stage={p.stage} /><ScopeLabel>{t("pr.updateAudience", { n: linked.length })}</ScopeLabel></div>}
        title={p.title} subtitle={`${p.fault} · ${t("pr.createdBy", { person: p.createdBy, time: fmtTime(p.createdAt) })}`}
        actions={<div className="flex items-center gap-2 text-[12px] text-muted-foreground">{t("pr.owner")}<OwnerSelect testId="select-problem-owner" kind="problem" value={p.owner} onChange={(v) => store.setProblemOwner(p.id, v)} /></div>} />

      <Tabs defaultValue="schools">
        <TabsList className="mb-4 bg-muted">
          <TabsTrigger value="schools" data-testid="tab-schools">{t("pr.tabSchools")} <span className="ml-1.5 tnum text-muted-foreground">{linked.length}</span></TabsTrigger>
          <TabsTrigger value="investigation" data-testid="tab-investigation">{t("pr.tabInvestigation")}</TabsTrigger>
          <TabsTrigger value="update" data-testid="tab-update">{t("pr.tabUpdate")} <StatusBadge status={p.update.status} className="ml-2" /></TabsTrigger>
        </TabsList>

        <TabsContent value="schools" className="space-y-4">
          <Panel className="overflow-hidden">
            {linked.length === 0 ? <EmptyState icon={School} title={t("pr.noLinked")} body={t("pr.noLinkedBody")} /> : (
              <table className="w-full text-[13px]">
                <thead className="bg-muted/80 text-[11.5px] text-muted-foreground"><tr>{[t("tk.id"), t("pr.school"), t("pr.site"), t("tk.waiting"), t("tk.reply"), ""].map((h, i) => <th key={i} className="px-4 py-2 text-left font-medium">{h}</th>)}</tr></thead>
                <tbody>
                  {linked.sort((a, b) => b.waitingHours - a.waitingHours).map((x) => (
                    <tr key={x.id} className="border-b border-border/70 last:border-0 hover:bg-muted/40">
                      <td className="px-4 py-2"><button onClick={() => open(x.id)} className="font-mono text-[12px] font-semibold text-primary hover:underline">{x.id}</button></td>
                      <td className="px-4 py-2 font-medium">{x.customer}<div className="text-[11.5px] font-normal text-muted-foreground">{x.contact}</div></td>
                      <td className="px-4 py-2">{x.site}</td>
                      <td className="px-4 py-2"><WaitCell hours={x.waitingHours} /></td>
                      <td className="px-4 py-2"><StatusBadge status={x.reply.status} /></td>
                      <td className="px-4 py-2 text-right"><GatedButton perm="problem.link" size="sm" variant="ghost" data-testid={`button-unlink-${x.id}`} onClick={() => store.linkTicket(p.id, x.id, false)}><Link2Off className="h-3.5 w-3.5" />{t("pr.unlink")}</GatedButton></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
          <Panel className="p-4">
            <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">{t("pr.available")}</div>
            {available.length === 0 ? <p className="text-[12.5px] text-muted-foreground">{t("pr.noneAvailable")}</p> : (
              <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                {available.map((x) => (
                  <div key={x.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2 text-[12.5px]">
                    <span className="font-mono text-[11.5px] text-primary">{x.id}</span><span className="flex-1 truncate">{x.subject}</span>
                    <GatedButton perm="problem.link" size="sm" variant="outline" className="h-7" data-testid={`button-link-${x.id}`} onClick={() => store.linkTicket(p.id, x.id, true)}><Link2 className="h-3.5 w-3.5" />{t("pr.link")}</GatedButton>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="investigation">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
            <Panel className="space-y-4 p-5">
              <div className="flex flex-wrap gap-6">
                <div><label className="mb-1 block text-[12px] font-medium">{t("pr.stage")}</label>
                  <WithReason reason={editDeny}><NativeSelect data-testid="select-stage" disabled={!!editDeny} value={stage} onChange={(e) => setStage(e.target.value as Stage)} className="w-48">
                    {(["new", "investigating", "update_ready"] as Stage[]).map((s) => <option key={s} value={s}>{t(`stage.${s}`)}</option>)}
                  </NativeSelect></WithReason></div>
                <div><label className="mb-1 block text-[12px] font-medium">{t("pr.causeStatus")}</label>
                  <span className="inline-flex h-8 items-center rounded-md border border-dashed border-accent bg-[hsl(var(--brand-accent-soft))] px-3 text-[12.5px] font-medium text-[hsl(38_60%_28%)]">{t("cause.unconfirmed")}</span></div>
              </div>
              <div><label className="mb-1 block text-[12px] font-medium">{t("pr.hypothesis")}</label>
                <Textarea data-testid="input-hypothesis" disabled={!!editDeny} value={hyp} onChange={(e) => setHyp(e.target.value)} placeholder={t("pr.hypothesisPh")} className="min-h-[80px] bg-card text-[13px]" /></div>
              <div><label className="mb-1 block text-[12px] font-medium">{t("pr.notes")}</label>
                <Textarea data-testid="input-notes" disabled={!!editDeny} value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[140px] bg-card text-[13px] leading-relaxed" /></div>
              <div className="flex justify-end gap-2">
                {dirty && <Button variant="ghost" size="sm" onClick={() => { setStage(p.stage); setHyp(p.causeHypothesis); setNotes(p.investigationNotes); }}>{t("common.cancel")}</Button>}
                <GatedButton perm="problem.edit" size="sm" disabled={!dirty} data-testid="button-save-investigation" onClick={() => store.updateProblem(p.id, { stage, causeHypothesis: hyp, investigationNotes: notes })}>{t("pr.saveInvestigation")}</GatedButton>
              </div>
            </Panel>
            <Panel className="p-4"><ItemHistory recordType="problem" id={p.id} /></Panel>
          </div>
        </TabsContent>

        <TabsContent value="update">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
            <Panel className="space-y-4 p-5">
              <div className="text-[12.5px] text-muted-foreground">{t("pr.updateAudience", { n: linked.length })}: {linked.map((x) => x.customer).join(", ")}</div>
              <ItemEditor refItem={{ kind: "update", id: p.id }} warning={t("rp.noConfirmed")} buildInput={() => ({
                id: p.id, title: p.title, fault: p.fault, stage: p.stage, causeHypothesis: p.causeHypothesis || undefined,
                investigationNotes: p.investigationNotes || undefined, schools: linked.map((x) => x.customer), linkedTicketIds: linked.map((x) => x.id),
              })} />
              {(store.role === "lead" || p.update.status === "submitted") && <div className="rounded-lg border border-border p-3"><ApprovalActions refItem={{ kind: "update", id: p.id }} /></div>}
            </Panel>
            <Panel className="p-4"><ItemHistory recordType="update" id={p.id} /></Panel>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
