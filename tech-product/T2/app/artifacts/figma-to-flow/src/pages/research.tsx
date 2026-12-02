import { useEffect, useMemo, useRef, useState } from "react";
import { useSearch } from "wouter";
import { AlertTriangle, CheckCircle2, FilePlus2, FileText, Loader2, Plus, RefreshCw, Send, ShieldCheck, Sparkles, Trash2, X, XCircle, Save } from "lucide-react";
import { useDraftResearchScript } from "@workspace/api-client-react";
import type { ResearchScriptDraft, ResearchGapInput } from "@workspace/api-client-react";
import { useI18n, type TKey } from "@/i18n";
import { useStore, currentDraft, savePack, submitPack, decidePack, newPackVersion, personById } from "@/store/store";
import { DESIGN_BRIEF } from "@/data/seed";
import type { GroupId, Outcome, Pack, Participant, ParticipantStatus, Result, Task, TaskKey } from "@/data/types";
import { Badge2, EmptyState, Field, GateButton, Mono, PageHeader, Panel, Th, useCan } from "@/components/common";
import { approvalBlock } from "@/lib/permissions";
import { translations } from "@/i18n/translations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const GROUPS: GroupId[] = ["errors", "cancel_move", "tracking", "a11y"];
const TASK_KEYS: TaskKey[] = ["book", "reschedule_cancel", "track"];
const OUTCOMES: Outcome[] = ["success", "partial", "failed", "not_run"];
const PSTATUS: ParticipantStatus[] = ["invited", "confirmed", "completed", "no_show"];
const EMPTY_RESULT: Result = { outcome: "not_run", notes: "", gaps: [] };
type Edit = { tasks: Task[]; participants: Participant[]; results: Record<string, Result> };

function toGroupId(name: string): string {
  const n = name.trim().toLowerCase();
  for (const g of GROUPS) {
    if (g === n || translations.en[`group.${g}` as TKey].toLowerCase() === n || translations.fr[`group.${g}` as TKey].toLowerCase() === n) return g;
  }
  return name;
}

export default function Research() {
  const { t, dateTime } = useI18n();
  const { toast } = useToast();
  const packs = useStore((s) => s.packs);
  const pid = useStore((s) => s.prefs.personId);
  const draft = useStore((s) => currentDraft(s));
  const search = useSearch();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusParticipant, setFocusParticipant] = useState<string | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(search);
    if (p.get("pack")) setSelectedId(p.get("pack"));
    if (p.get("participant")) setFocusParticipant(p.get("participant"));
  }, [search]);
  const selected = packs.find((p) => p.id === selectedId) ?? draft ?? packs[packs.length - 1];

  const draftNew = (fromId?: string) => {
    const r = newPackVersion(fromId);
    if (r.ok && r.version) { toast({ title: t("research.newVersionDone", { version: r.version }) }); setSelectedId(null); }
    else if (!r.ok) toast({ title: t("err.generic"), description: t(r.error), variant: "destructive" });
  };

  return (
    <div>
      <PageHeader title={t("research.title")} subtitle={t("research.subtitle")} />
      {draft ? <Builder key={draft.id} pack={draft} focusParticipant={focusParticipant} /> : (
        <Panel className="mb-4">
          <EmptyState icon={<FilePlus2 className="h-5 w-5" />} title={t("research.noDraft")} body={t("research.noDraftBody")}
            action={<GateButton perm="pack.draft" size="sm" onClick={() => draftNew()} data-testid="button-new-version"><Plus className="h-3.5 w-3.5" />{t("research.newVersion")}</GateButton>} />
        </Panel>
      )}
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <Panel title={t("research.queue")} bodyClass="p-0">
          <table className="w-full text-[12.5px]">
            <thead className="border-b bg-muted/40"><tr><Th>{t("research.col.version")}</Th><Th>{t("research.col.author")}</Th><Th>{t("research.col.date")}</Th><Th>{t("research.col.status")}</Th></tr></thead>
            <tbody>
              {[...packs].reverse().map((p, i) => (
                <tr key={p.id} onClick={() => setSelectedId(p.id)} data-testid={`row-pack-${p.version}`} className={cn("cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-accent/10 fade-up", selected.id === p.id && "bg-primary/[0.05] shadow-[inset_3px_0_0_hsl(var(--primary))]")} style={{ animationDelay: `${i * 40}ms` }}>
                  <td className="px-3 py-2.5 font-semibold">{p.version}</td>
                  <td className="px-3 py-2.5">{personById(p.createdBy).name}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">{dateTime(p.submittedAt ?? p.createdAt)}</td>
                  <td className="px-3 py-2.5"><Badge2 code={p.status} label={t(`pack.${p.status}` as TKey)} testId={`status-pack-${p.version}`} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <PackView key={selected.id + pid} pack={selected} onRevise={() => draftNew(selected.id)} hasDraft={!!draft} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ builder */

function Builder({ pack, focusParticipant }: { pack: Pack; focusParticipant: string | null }) {
  const { t, lang, dateTime } = useI18n();
  const { toast } = useToast();
  const checklist = useStore((s) => s.checklist);
  const flowVersion = useStore((s) => s.flowVersion);
  const editDeny = useCan("research.edit");
  const ro = !!editDeny;
  const init = (): Edit => ({ tasks: pack.tasks, participants: pack.participants, results: pack.results });
  const [edit, setEdit] = useState<Edit>(init);
  const [aiApplied, setAiApplied] = useState<ResearchScriptDraft | null>(null);
  const saved = useRef(JSON.stringify(init()));
  const dirty = JSON.stringify(edit) !== saved.current;
  const ai = useDraftResearchScript();

  const runAi = () => {
    const gaps: ResearchGapInput[] = checklist.map((r) => ({
      group: t(`group.${r.groupId}` as TKey), severity: t(`sev.${r.severity}` as TKey), status: t(`gap.${r.status}` as TKey),
      screen: t(`screen.${r.screenId}` as TKey), notes: [r.evidence, r.errorCopy].filter(Boolean).join(" · ") || undefined,
    }));
    ai.mutate({ data: { language: lang, brief: DESIGN_BRIEF, flowVersion, participantProfile: t("research.participantProfile"), gaps } }, {
      onSuccess: (d) => {
        const byKey = new Map(d.tasks.map((x) => [x.key, x]));
        setEdit((e) => ({
          ...e,
          tasks: TASK_KEYS.map((k, i) => {
            const x = byKey.get(k) ?? d.tasks[i];
            return { key: k, title: x.title, scenario: x.scenario, successCriteria: [...x.successCriteria], linkedGaps: x.linkedGaps.map(toGroupId) };
          }),
        }));
        setAiApplied(d);
      },
    });
  };
  const aiErr = ai.error as { data?: { error?: string } | null; message?: string } | null;
  const aiErrMsg = aiErr ? (aiErr.data?.error ?? aiErr.message ?? "") : "";

  const doSave = () => {
    const r = savePack(pack.id, edit, !!aiApplied);
    if (r.ok) { saved.current = JSON.stringify(edit); setAiApplied(null); toast({ title: t("research.saved", { version: pack.version }), description: t("common.saved") }); return true; }
    toast({ title: t(r.error), variant: r.error === "common.noChanges" ? "default" : "destructive" });
    return false;
  };
  const doSubmit = () => {
    if (dirty && !doSave()) return;
    const r = submitPack(pack.id);
    if (r.ok) toast({ title: t("research.submitted", { version: pack.version }), description: t("research.awaiting") });
    else toast({ title: t("err.generic"), description: t(r.error), variant: "destructive" });
  };
  const discardAi = () => { setEdit((e) => ({ ...e, tasks: JSON.parse(saved.current).tasks })); setAiApplied(null); };

  const setTask = (i: number, p: Partial<Task>) => setEdit((e) => ({ ...e, tasks: e.tasks.map((x, j) => j === i ? { ...x, ...p } : x) }));
  const setPart = (i: number, p: Partial<Participant>) => setEdit((e) => ({ ...e, participants: e.participants.map((x, j) => j === i ? { ...x, ...p } : x) }));
  const setRes = (k: string, p: Partial<Result>) => setEdit((e) => ({ ...e, results: { ...e.results, [k]: { ...EMPTY_RESULT, ...e.results[k], ...p } } }));

  return (
    <Panel
      title={<span className="flex items-center gap-2">{t("research.current", { version: pack.version })}<Badge2 code={pack.status} label={t(`pack.${pack.status}` as TKey)} />{dirty && <span className="rounded bg-accent/40 px-1.5 py-0.5 text-[10.5px] font-semibold text-accent-foreground pop-in" data-testid="text-unsaved">{t("research.unsaved")}</span>}</span>}
      subtitle={`${t("research.createdBy", { name: personById(pack.createdBy).name, date: dateTime(pack.createdAt) })} · ${t("research.editedBy", { name: personById(pack.lastEditedBy).name, date: dateTime(pack.lastEditedAt) })}`}
      actions={
        <>
          <GateButton perm="research.ai" size="sm" variant="outline" onClick={runAi} disabled={ai.isPending} data-testid="button-ai-draft" className="border-accent bg-accent/15">
            {ai.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}{t("research.ai")}
          </GateButton>
          <GateButton perm="research.edit" size="sm" variant="outline" onClick={doSave} disabled={!dirty && !aiApplied} data-testid="button-save-pack"><Save className="h-3.5 w-3.5" />{t("research.save")}</GateButton>
          <GateButton perm="pack.submit" size="sm" onClick={doSubmit} data-testid="button-submit-pack"><Send className="h-3.5 w-3.5" />{t("research.submit")}</GateButton>
        </>
      }>
      {ai.isPending && (
        <div className="mb-3 flex items-center gap-2 rounded-md border border-accent/60 bg-accent/10 px-3 py-2 text-[12.5px] fade-up" data-testid="status-ai-loading">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />{t("research.aiLoading", { count: checklist.length })}
        </div>
      )}
      {ai.isError && !ai.isPending && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-destructive/30 bg-destructive/[0.06] px-3 py-2 text-[12.5px] fade-up" role="alert" data-testid="status-ai-error">
          <AlertTriangle className="h-4 w-4 text-destructive" /><span className="font-semibold">{t("research.aiError")}</span><span className="text-muted-foreground">{aiErrMsg}</span>
          <Button size="sm" variant="outline" className="ml-auto" onClick={runAi} data-testid="button-ai-retry"><RefreshCw className="h-3.5 w-3.5" />{t("common.retry")}</Button>
        </div>
      )}
      {aiApplied && !ai.isPending && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-primary/20 bg-primary/[0.05] px-3 py-2 text-[12.5px] fade-up" data-testid="status-ai-ready">
          <Sparkles className="h-4 w-4 text-primary" />{t("research.aiReady")}<Mono className="text-muted-foreground">{t("research.aiModel", { model: aiApplied.model })}</Mono>
          <Button size="sm" variant="ghost" className="ml-auto" onClick={discardAi} data-testid="button-ai-discard"><X className="h-3.5 w-3.5" />{t("research.aiDiscard")}</Button>
        </div>
      )}
      <Tabs defaultValue="script">
        <TabsList>
          <TabsTrigger value="script" data-testid="tab-script">{t("research.script")}</TabsTrigger>
          <TabsTrigger value="results" data-testid="tab-results">{t("research.results")}</TabsTrigger>
        </TabsList>
        <TabsContent value="script" className="fade-up">
          <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div>
              <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">{t("research.participants")} · {edit.participants.length}</h3>
              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-[12px]">
                  <thead className="border-b bg-muted/40"><tr><Th>#</Th><Th>{t("research.name")}</Th><Th>{t("research.building")}</Th><Th>{t("research.session")}</Th><Th>{t("common.status")}</Th></tr></thead>
                  <tbody>
                    {edit.participants.map((p, i) => (
                      <tr key={p.id} className={cn("border-b last:border-0", focusParticipant === p.id && "bg-accent/20")} data-testid={`row-participant-${p.id}`}>
                        <td className="px-2 py-1.5"><Mono className="text-muted-foreground">{p.id}</Mono></td>
                        <td className="px-1 py-1.5"><Input disabled={ro} value={p.name} onChange={(e) => setPart(i, { name: e.target.value })} className="h-7 min-w-[120px] text-[12px]" data-testid={`input-participant-name-${p.id}`} /></td>
                        <td className="px-1 py-1.5"><Input disabled={ro} value={`${p.building}`} onChange={(e) => setPart(i, { building: e.target.value })} className="h-7 min-w-[120px] text-[12px]" title={p.site} /></td>
                        <td className="px-1 py-1.5"><Input disabled={ro} type="datetime-local" min="2026-11-28T08:00" max="2026-12-11T18:00" value={p.session} onChange={(e) => setPart(i, { session: e.target.value })} className="h-7 text-[12px]" data-testid={`input-session-${p.id}`} /></td>
                        <td className="px-1 py-1.5">
                          <Select disabled={ro} value={p.status} onValueChange={(v) => setPart(i, { status: v as ParticipantStatus })}>
                            <SelectTrigger className="h-7 w-[110px] text-[12px]"><SelectValue /></SelectTrigger>
                            <SelectContent>{PSTATUS.map((s) => <SelectItem key={s} value={s}>{t(`pstatus.${s}` as TKey)}</SelectItem>)}</SelectContent>
                          </Select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">{t("research.tasks")} · {edit.tasks.length}</h3>
              <div className="space-y-2.5">
                {ai.isPending ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-[150px] w-full" />) : edit.tasks.map((task, i) => (
                  <div key={task.key} className="rounded-md border bg-card p-3 fade-up" style={{ animationDelay: `${i * 60}ms` }} data-testid={`card-task-${task.key}`}>
                    <div className="mb-2 flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded bg-primary text-[10.5px] font-bold text-primary-foreground">{i + 1}</span><span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t(`task.${task.key}` as TKey)}</span></div>
                    <div className="space-y-2">
                      <Input disabled={ro} value={task.title} onChange={(e) => setTask(i, { title: e.target.value })} className="h-8 text-[13px] font-medium" aria-label={t("research.taskTitle")} data-testid={`input-task-title-${task.key}`} />
                      <Textarea disabled={ro} value={task.scenario} onChange={(e) => setTask(i, { scenario: e.target.value })} rows={2} className="text-[12.5px]" aria-label={t("research.scenario")} data-testid={`input-task-scenario-${task.key}`} />
                      <div>
                        <div className="mb-1 text-[11px] font-medium text-muted-foreground">{t("research.criteria")}</div>
                        <ul className="space-y-1">
                          {task.successCriteria.map((c, ci) => (
                            <li key={ci} className="flex items-center gap-1.5">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary/60" />
                              <Input disabled={ro} value={c} onChange={(e) => setTask(i, { successCriteria: task.successCriteria.map((x, k) => k === ci ? e.target.value : x) })} className="h-7 text-[12px]" />
                              <button type="button" disabled={ro} onClick={() => setTask(i, { successCriteria: task.successCriteria.filter((_, k) => k !== ci) })} className="text-muted-foreground hover:text-destructive disabled:opacity-30" aria-label="remove"><Trash2 className="h-3.5 w-3.5" /></button>
                            </li>
                          ))}
                        </ul>
                        <Button size="sm" variant="ghost" disabled={ro} className="mt-1 h-7 text-[11.5px]" onClick={() => setTask(i, { successCriteria: [...task.successCriteria, ""] })} data-testid={`button-add-criterion-${task.key}`}><Plus className="h-3 w-3" />{t("research.addCriterion")}</Button>
                      </div>
                      <GapChips value={task.linkedGaps} disabled={ro} onChange={(v) => setTask(i, { linkedGaps: v })} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="results" className="fade-up">
          <ResultsGrid edit={edit} ro={ro} setRes={setRes} />
        </TabsContent>
      </Tabs>
    </Panel>
  );
}

function GapChips({ value, onChange, disabled }: { value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) {
  const { t } = useI18n();
  const extra = value.filter((v) => !GROUPS.includes(v as GroupId));
  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="mr-1 text-[11px] text-muted-foreground">{t("research.linkedGaps")}</span>
      {GROUPS.map((g) => {
        const on = value.includes(g);
        return <button key={g} type="button" disabled={disabled} onClick={() => onChange(on ? value.filter((x) => x !== g) : [...value, g])} data-testid={`chip-gap-${g}`}
          className={cn("rounded-full border px-2 py-0.5 text-[11px] transition-colors disabled:cursor-default", on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/40")}>{t(`group.${g}` as TKey)}</button>;
      })}
      {extra.map((x) => <span key={x} className="rounded-full border border-dashed px-2 py-0.5 text-[11px] text-muted-foreground">{x}</span>)}
    </div>
  );
}

function ResultsGrid({ edit, ro, setRes }: { edit: Edit; ro: boolean; setRes: (k: string, p: Partial<Result>) => void }) {
  const { t, num } = useI18n();
  const rates = TASK_KEYS.map((k) => {
    const rs = edit.participants.map((p) => edit.results[`${p.id}:${k}`]).filter((r) => r && r.outcome !== "not_run");
    const score = rs.reduce((s, r) => s + (r!.outcome === "success" ? 1 : r!.outcome === "partial" ? 0.5 : 0), 0);
    return { k, run: rs.length, rate: rs.length ? (score / rs.length) * 100 : null };
  });
  return (
    <div>
      <div className="mb-3 grid grid-cols-3 gap-3">
        {rates.map((r) => (
          <div key={r.k} className="rounded-md border bg-muted/30 p-3" data-testid={`stat-rate-${r.k}`}>
            <div className="text-[11px] text-muted-foreground">{t(`task.${r.k}` as TKey)} · {t("research.rate")}</div>
            <div className="mt-1 text-[22px] font-semibold tabular">{r.rate == null ? "—" : `${num(r.rate, 1)} %`}</div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-border"><div className="h-full origin-left rounded-full bg-primary transition-transform duration-500" style={{ transform: `scaleX(${(r.rate ?? 0) / 100})` }} /></div>
            <div className="mt-1 text-[11px] text-muted-foreground">{t("research.ran", { run: r.run, total: edit.participants.length })}</div>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-[12px]">
          <thead className="border-b bg-muted/40"><tr><Th>{t("research.name")}</Th>{TASK_KEYS.map((k) => <Th key={k}>{t(`task.${k}` as TKey)}</Th>)}</tr></thead>
          <tbody>
            {edit.participants.map((p) => (
              <tr key={p.id} className="border-b align-top last:border-0">
                <td className="px-3 py-2"><div className="font-medium">{p.name}</div><div className="text-[11px] text-muted-foreground">{p.building}</div></td>
                {TASK_KEYS.map((k) => {
                  const key = `${p.id}:${k}`; const r = edit.results[key] ?? { outcome: "not_run" as Outcome, notes: "", gaps: [] };
                  return (
                    <td key={k} className="min-w-[200px] space-y-1 px-2 py-2" data-testid={`cell-result-${key}`}>
                      <Select disabled={ro} value={r.outcome} onValueChange={(v) => setRes(key, { outcome: v as Outcome })}>
                        <SelectTrigger className="h-7 text-[12px]"><SelectValue /></SelectTrigger>
                        <SelectContent>{OUTCOMES.map((o) => <SelectItem key={o} value={o}>{t(`outcome.${o}` as TKey)}</SelectItem>)}</SelectContent>
                      </Select>
                      <Input disabled={ro} value={r.notes} onChange={(e) => setRes(key, { notes: e.target.value })} placeholder={t("research.resultNotes")} className="h-7 text-[12px]" />
                      <div className="flex flex-wrap gap-1">
                        {GROUPS.map((g) => {
                          const on = r.gaps.includes(g);
                          return <button key={g} type="button" disabled={ro} title={t(`group.${g}` as TKey)} onClick={() => setRes(key, { gaps: on ? r.gaps.filter((x) => x !== g) : [...r.gaps, g] })}
                            className={cn("rounded px-1.5 py-0.5 text-[10px] transition-colors", on ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground hover:text-foreground")}>{t(`group.${g}` as TKey).split(" ")[0]}</button>;
                        })}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ pack view + approval */

function PackView({ pack, onRevise, hasDraft }: { pack: Pack; onRevise: () => void; hasDraft: boolean }) {
  const { t, dateTime } = useI18n();
  const { toast } = useToast();
  const pid = useStore((s) => s.prefs.personId);
  const me = personById(pid);
  const block = approvalBlock(me.role, me.id, pack);
  const sod = block === "deny.sodCreated" || block === "deny.sodEdited";
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonErr, setReasonErr] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const counts = useMemo(() => ({ open: pack.snapshot.filter((s) => s.status === "open").length, progress: pack.snapshot.filter((s) => s.status === "in_progress").length, resolved: pack.snapshot.filter((s) => s.status === "resolved").length }), [pack.snapshot]);

  const approve = () => {
    const r = decidePack(pack.id, true);
    if (r.ok) { setFlash(true); toast({ title: t("research.approved", { version: pack.version }), description: me.name }); }
    else toast({ title: t("err.generic"), description: t(r.error), variant: "destructive" });
  };
  const reject = () => {
    if (!reason.trim()) { setReasonErr(t("research.rejectErr")); return; }
    const r = decidePack(pack.id, false, reason);
    if (r.ok) { setRejectOpen(false); setReason(""); toast({ title: t("research.rejected", { version: pack.version }), description: reason.trim() }); }
    else setReasonErr(t(r.error));
  };

  return (
    <Panel title={<span className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground" />{t("research.contents")} · {pack.version}<Badge2 code={pack.status} label={t(`pack.${pack.status}` as TKey)} /></span>}
      subtitle={`${t("field.flowVersion")} ${pack.flowVersion}`}>
      <div className={cn("mb-4 rounded-md border p-3 transition-colors", pack.status === "approved" ? "border-emerald-700/30 bg-emerald-700/[0.05]" : pack.status === "rejected" ? "border-destructive/25 bg-destructive/[0.04]" : "bg-muted/30")} data-testid="panel-approval">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5" />{t("research.approval")}</span>
          {flash && pack.status === "approved" && <CheckCircle2 className="h-5 w-5 text-emerald-700 pop-in" />}
        </div>
        <div className="space-y-0.5 text-[12px] text-muted-foreground">
          <div>{t("research.createdBy", { name: personById(pack.createdBy).name, date: dateTime(pack.createdAt) })}</div>
          <div>{t("research.editedBy", { name: personById(pack.lastEditedBy).name, date: dateTime(pack.lastEditedAt) })}</div>
          {pack.decidedBy && pack.decidedAt && <div className="font-medium text-foreground">{t("research.decidedBy", { status: t(`pack.${pack.status}` as TKey), name: personById(pack.decidedBy).name, date: dateTime(pack.decidedAt) })}</div>}
        </div>
        {pack.rejectReason && <div className="mt-2 rounded border-l-2 border-destructive bg-card px-2.5 py-1.5 text-[12.5px]" data-testid="text-reject-reason"><span className="font-semibold">{t("research.rejectReasonLabel")}:</span> {pack.rejectReason}</div>}
        {pack.status === "submitted" && sod && block && (
          <div className="mt-2 flex items-start gap-2 rounded border border-accent bg-accent/20 px-2.5 py-1.5 text-[12.5px] font-medium fade-up" data-testid="text-sod-notice"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t(block)}</div>
        )}
        {pack.status === "submitted" && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <GateButton block={block} size="sm" onClick={approve} data-testid="button-approve-pack" className="bg-emerald-700 text-white"><CheckCircle2 className="h-3.5 w-3.5" />{t("research.approve")}</GateButton>
            <GateButton block={block} size="sm" variant="outline" className="text-destructive" onClick={() => { setRejectOpen(true); setReasonErr(null); }} data-testid="button-reject-pack"><XCircle className="h-3.5 w-3.5" />{t("research.reject")}</GateButton>
            {!block && <span className="text-[11.5px] text-muted-foreground">{t("research.awaiting")}</span>}
          </div>
        )}
        {pack.status === "draft" && <div className="mt-2 text-[12px] text-muted-foreground">{t("research.notSubmittedYet")}</div>}
        {pack.status === "rejected" && !hasDraft && (
          <GateButton perm="pack.draft" size="sm" className="mt-3" onClick={onRevise} data-testid="button-revise-pack"><FilePlus2 className="h-3.5 w-3.5" />{t("research.revise")}</GateButton>
        )}
      </div>
      <Tabs defaultValue="script">
        <TabsList>
          <TabsTrigger value="script">{t("research.script")}</TabsTrigger>
          <TabsTrigger value="snapshot">{t("research.snapshot")}</TabsTrigger>
          <TabsTrigger value="results">{t("research.results")}</TabsTrigger>
        </TabsList>
        <TabsContent value="script" className="space-y-2 fade-up">
          {pack.tasks.map((task, i) => (
            <div key={task.key} className="rounded-md border p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{i + 1}. {t(`task.${task.key}` as TKey)}</div>
              <div className="mt-0.5 text-[13px] font-semibold">{task.title}</div>
              <p className="mt-1 text-[12.5px] text-muted-foreground">{task.scenario}</p>
              <ul className="mt-1.5 list-inside list-disc text-[12px]">{task.successCriteria.map((c, k) => <li key={k}>{c}</li>)}</ul>
              <div className="mt-1.5 flex flex-wrap gap-1">{task.linkedGaps.map((g) => <span key={g} className="rounded-full bg-primary/[0.07] px-2 py-0.5 text-[10.5px] text-primary">{GROUPS.includes(g as GroupId) ? t(`group.${g}` as TKey) : g}</span>)}</div>
            </div>
          ))}
        </TabsContent>
        <TabsContent value="snapshot" className="fade-up">
          <div className="mb-2 text-[12px] text-muted-foreground">{t("research.snapshotSummary", counts)}</div>
          <div className="max-h-[300px] overflow-y-auto rounded-md border">
            <table className="w-full text-[12px]">
              <tbody>
                {pack.snapshot.map((s) => (
                  <tr key={s.rowId} className="border-b last:border-0">
                    <td className="px-2.5 py-1.5"><Mono>{s.rowId}</Mono></td>
                    <td className="px-2.5 py-1.5">{t(`screen.${s.screenId}` as TKey)}</td>
                    <td className="px-2.5 py-1.5">{t(`group.${s.groupId}` as TKey)}</td>
                    <td className="px-2.5 py-1.5"><Badge2 code={s.severity} label={t(`sev.${s.severity}` as TKey)} /></td>
                    <td className="px-2.5 py-1.5"><Badge2 code={s.status} label={t(`gap.${s.status}` as TKey)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
        <TabsContent value="results" className="fade-up">
          <ResultsGrid edit={{ tasks: pack.tasks, participants: pack.participants, results: pack.results }} ro setRes={() => undefined} />
        </TabsContent>
      </Tabs>
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("research.rejectTitle", { version: pack.version })}</DialogTitle>
            <DialogDescription>{t("research.createdBy", { name: personById(pack.createdBy).name, date: dateTime(pack.createdAt) })}</DialogDescription>
          </DialogHeader>
          <Field label={t("research.rejectReason")} error={reasonErr}>
            <Textarea rows={4} value={reason} onChange={(e) => { setReason(e.target.value); setReasonErr(null); }} placeholder={t("research.rejectHint")} data-testid="input-reject-reason" aria-invalid={!!reasonErr} className={reasonErr ? "border-destructive" : ""} />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>{t("common.cancel")}</Button>
            <Button variant="destructive" onClick={reject} data-testid="button-confirm-reject">{t("research.reject")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}


