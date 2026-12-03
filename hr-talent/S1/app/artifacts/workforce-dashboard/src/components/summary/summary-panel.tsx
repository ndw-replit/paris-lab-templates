import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Lock, Save, Send, ShieldAlert, Sparkles, XCircle } from "lucide-react";
import { useDraftLeadershipSummary } from "@workspace/api-client-react";
import { crewRoles, inputs, locations } from "@/data/seed";
import { useT } from "@/i18n/i18n";
import { tpl } from "@/i18n/translations";
import { actions, getPerson, useAppState, useCurrentPerson, type Result } from "@/store/store";
import { canSummary, isSodBlocked } from "@/lib/permissions";
import { fmtDateTime, fmtSigned, scopeLabel } from "@/lib/format";
import { activityFactor, selectCells, totals } from "@/lib/workforce";
import { GatedButton, Panel, StatusBadge } from "@/components/common/ui-bits";
import { Kpis } from "@/components/common/forecast-views";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
export function SummaryPanel({ summaryId }: { summaryId: string }) {
  const { t, lang } = useT(), { data } = useAppState(), person = useCurrentPerson(), { toast } = useToast();
  const s = data.summaries.find(x => x.id === summaryId);
  const initial = s ? lang === "fr" && s.textFr ? s.textFr : s.text : "";
  const [text, setText] = useState(initial), [aiApplied, setAiApplied] = useState(false), [rejectOpen, setRejectOpen] = useState(false), [reason, setReason] = useState("");
  const draft = useDraftLeadershipSummary();
  useEffect(() => { setText(initial); setAiApplied(false); draft.reset(); }, [summaryId, lang]);
  if (!s) return null;
  const dirty = text !== initial, editGate = canSummary(person, "edit", s), aiGate = canSummary(person, "ai_draft", s), sub = canSummary(person, "submit", s), ap = canSummary(person, "approve", s);
  const subGate = dirty && sub.allowed ? { allowed: false, reasonKey: "unsaved" as const } : sub;
  const rows = selectCells(s.cells, s.quarter, s.scope), senior = totals(rows, "senior"), scopedLocations = locations.filter(l => s.scope === "all" || l.id === s.scope);
  const feedback = (r: Result, title: string) => toast({ title: r.ok ? title : t.toasts.denied, description: r.reasonKey ? t.reasons[r.reasonKey] : s.id, variant: r.ok ? "default" : "destructive" });
  const runAi = () => {
    // Reconstruct rig inputs from the frozen cells, never the live forecast.
    const frozenInputs = {
      locations: inputs.locations.map(l => ({ ...l, rotationFactor: s.cells.find(c => c.location === l.id)!.rotation, rigs: Object.fromEntries(["Q1", "Q2", "Q3", "Q4"].map(q => [q, s.cells.find(c => c.location === l.id && c.quarter === q)!.rigs])) as typeof l.rigs })),
      roles: inputs.roles.map(r => ({ ...r, seniorShare: s.cells.find(c => c.role === r.id)!.seniorShare, landSeats: s.cells.find(c => c.location === "saudi" && c.role === r.id)!.seats, offshoreSeats: s.cells.find(c => c.location === "brazil" && c.role === r.id)!.seats })),
      headcounts: inputs.headcounts.map(h => { const c = s.cells.find(c => c.location === h.location && c.role === h.role)!; return { ...h, headcount: c.current, senior: c.seniorCurrent }; }),
    };
    draft.mutate({ data: { language: lang, scope: s.scope, quarter: s.quarter, scenarioName: s.scenarioKey ? t.scenarios[s.scenarioKey] : s.scenarioName, sliders: s.sliders, inputs: frozenInputs } }, { onSuccess: res => { setText(res.text); setAiApplied(true); toast({ title: t.toasts.aiReady, description: tpl(t.summary.model, { model: res.model }) }); } });
  };
  const err = draft.error as { data?: { error?: string }; message?: string } | null;
  return <div className="space-y-4" data-testid={`summary-panel-${s.id}`}>
    <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs text-muted-foreground">{s.id}</span><StatusBadge status={s.status} />{s.aiDrafted && <span className="bg-primary-soft px-2 py-1 text-[10px] text-primary">{t.summary.aiTag}</span>}<span className="ml-auto text-xs">{t.quarters[s.quarter]} · {scopeLabel(s.scope, t)}</span></div>
    <p className="border-l-2 border-primary bg-primary-soft p-3 text-xs text-primary">{t.planner.frozen}</p>
    <div className="grid gap-1 bg-muted/50 p-3 text-[11px] text-muted-foreground"><p>{tpl(t.summary.createdBy, { name: getPerson(s.createdBy).name, date: fmtDateTime(s.createdAt, t) })}</p><p>{tpl(t.summary.lastEdited, { name: getPerson(s.lastEditedBy).name, date: fmtDateTime(s.lastEditedAt, t) })}</p>{s.decidedBy && s.decidedAt && <p>{tpl(s.status === "approved" ? t.summary.approvedBy : t.summary.rejectedBecause, { name: getPerson(s.decidedBy).name, date: fmtDateTime(s.decidedAt, t) })}</p>}</div>
    <Kpis cells={rows} metric="headcount" />
    <p className="text-xs"><strong>{t.common.senior}: </strong>{t.common.required} {senior.required} · {t.common.current} {senior.current} · {t.common.shortfall} {fmtSigned(senior.shortfall, lang)} · {t.common.surplus} {fmtSigned(senior.surplus, lang)} · {t.common.net} {fmtSigned(senior.gap, lang)}</p>
    <Panel title={t.planner.preview}><div className="overflow-auto"><table className="w-full min-w-[700px] text-[11px]"><thead className="border-b bg-muted/40 text-left"><tr>{[t.common.location, t.common.role, t.common.required, t.common.current, t.common.gap, t.sites.gapSenior].map((v, i) => <th key={i} className="p-2">{v}</th>)}</tr></thead><tbody>{rows.map(c => <tr key={c.location + c.role} className="border-b last:border-0"><td className="p-2">{t.locations[c.location]}</td><td className="p-2">{t.jobs[c.role]}</td><td className="p-2">{c.required}</td><td className="p-2">{c.current}</td><td className={`p-2 ${c.gap < 0 ? "text-destructive" : "text-success"}`}>{fmtSigned(c.gap, lang)}</td><td className={`p-2 ${c.seniorGap < 0 ? "text-destructive" : "text-success"}`}>{fmtSigned(c.seniorGap, lang)}</td></tr>)}</tbody></table></div></Panel>
    <div className="border p-3 text-xs"><h3 className="font-semibold">{t.summary.input} · {s.scenarioKey ? t.scenarios[s.scenarioKey] : s.scenarioName}</h3><p className="mt-1 text-muted-foreground">{scopedLocations.map(l => `${t.locations[l.id]}: ${s.cells.find(c => c.location === l.id && c.quarter === s.quarter)!.rigs} × ${activityFactor(s.sliders[l.id]).toFixed(2)}`).join(" · ")}</p></div>
    {s.status === "rejected" && <div className="border border-destructive/30 bg-red-50 p-3 text-xs text-destructive">{s.rejectionReason}</div>}
    {isSodBlocked(person, s) && s.status === "submitted" && <div data-testid="notice-sod" className="flex gap-2 border border-primary/20 bg-primary-soft p-3 text-xs"><ShieldAlert className="size-4 shrink-0" /><div><strong>{t.summary.sodTitle}</strong><p className="mt-1">{t.summary.sodBody}</p></div></div>}
    {!editGate.allowed && <p className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3" />{t.reasons[editGate.reasonKey!]}</p>}
    <div className="space-y-2"><Label htmlFor="summary-text">{t.summary.text}</Label>{dirty && <span className="ml-3 text-xs text-warning">{t.summary.unsaved}</span>}<Textarea id="summary-text" data-testid="input-summary-text" value={text} onChange={e => setText(e.target.value)} readOnly={!editGate.allowed || draft.isPending} placeholder={t.summary.textHint} className="min-h-[230px] text-[13px] leading-relaxed" /><p className="text-[11px] text-muted-foreground">{t.summary.aiReview}</p>{aiApplied && dirty && <p className="text-xs text-primary">{t.summary.aiApplied}</p>}</div>
    {draft.isError && <div className="flex items-center gap-2 border border-destructive/30 bg-red-50 p-3 text-xs" data-testid="error-ai"><AlertCircle className="size-4 text-destructive" /><span className="flex-1">{t.summary.aiError} {err?.data?.error ?? err?.message}</span><Button size="sm" variant="outline" onClick={runAi} data-testid="button-ai-retry">{t.common.retry}</Button></div>}
    <div className="flex flex-wrap gap-2 border-t pt-3"><GatedButton gate={aiGate} size="sm" variant="outline" onClick={runAi} disabled={draft.isPending} data-testid="button-ai-draft">{draft.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}{draft.isPending ? t.summary.drafting : t.summary.draftAi}</GatedButton><GatedButton gate={editGate} size="sm" variant="outline" disabled={!dirty || draft.isPending} data-testid="button-save-summary" onClick={() => { const r = actions.saveSummary(s.id, text, aiApplied); feedback(r, t.toasts.saved); if (r.ok) setAiApplied(false); }}><Save />{t.summary.save}</GatedButton><GatedButton gate={subGate} size="sm" data-testid="button-submit-summary" onClick={() => feedback(actions.submitSummary(s.id), t.toasts.submitted)}><Send />{t.summary.submit}</GatedButton><div className="ml-auto flex gap-2"><GatedButton gate={ap} size="sm" variant="outline" data-testid="button-reject-summary" onClick={() => setRejectOpen(true)}><XCircle />{t.summary.reject}</GatedButton><GatedButton gate={ap} size="sm" data-testid="button-approve-summary" onClick={() => feedback(actions.approveSummary(s.id), t.toasts.approved)}><CheckCircle2 />{t.summary.approve}</GatedButton></div></div>
    <Dialog open={rejectOpen} onOpenChange={setRejectOpen}><DialogContent><DialogHeader><DialogTitle>{t.summary.rejectTitle}</DialogTitle><DialogDescription>{t.summary.rejectBody}</DialogDescription></DialogHeader><Label>{t.summary.rejectReason}</Label><Textarea value={reason} onChange={e => setReason(e.target.value)} data-testid="input-reject-reason" /><DialogFooter><Button variant="outline" onClick={() => setRejectOpen(false)}>{t.common.cancel}</Button><Button disabled={!reason.trim()} data-testid="button-confirm-reject" onClick={() => { const r = actions.rejectSummary(s.id, reason); feedback(r, t.toasts.rejected); if (r.ok) { setRejectOpen(false); setReason(""); } }}>{t.summary.rejectConfirm}</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
