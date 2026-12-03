import { useState } from 'react';
import { Sparkles, Save, Send, Check, X } from 'lucide-react';
import { seededNoteKeys } from '@/data/seed';
import { useWorkspace, draftFromPlan } from '@/state/workspace';
import { useT } from '@/i18n/use-t';
import { checkPermission, groupSummary, competencyKey } from '@/lib/domain';
import { GuardedButton, PlanStatusBadge, Panel } from '@/components/kit';
import { ReadinessBadge, ReadinessTimeline } from '@/components/readiness';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { buildBriefInput } from '@/lib/brief';

export function PlanEditor({ planId }: { planId: string }) {
  const ws = useWorkspace();
  const { t, fmtDate, fmtNum, fmtMoney, lang } = useT();
  const { toast } = useToast();
  const plan = ws.state.renewalPlans.find((p) => p.id === planId)!;
  const group = groupSummary(plan.recordId);
  const [draft, setDraft] = useState(() => draftFromPlan(plan));
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const permission = (action: Parameters<typeof checkPermission>[1]) => checkPermission(ws.person, action, plan);
  const editable = permission('edit_plan').allowed;
  const generate = async () => {
    if (!permission('ai_draft').allowed) return;
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/ai/renewal-brief', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildBriefInput(plan.recordId, lang, draft.notes)) });
      const data = await response.json();
      if (!response.ok || !data.brief) throw new Error(data.error ?? `HTTP ${response.status}`);
      setDraft((d) => ({ ...d, brief: data.brief, briefGeneratedAt: data.generatedAt }));
      ws.recordAiDraft(planId, data.brief);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  return <div className="space-y-5 mt-4">
    <div className="flex justify-between gap-3 items-center"><div><h3 className="font-semibold text-lg">{t(`crew.${plan.recordId}`)}</h3><p className="text-xs text-muted-foreground">{t('cohort.spend')}: <b className="text-foreground">{fmtMoney(group.trainingCost)}</b></p></div><PlanStatusBadge status={plan.status} /></div>
    <ReadinessTimeline rows={group.readiness} />
    <div className="border bg-card overflow-x-auto"><table className="skill-table"><thead><tr>{['cohort.name', 'person.action', 'cohort.ready', 'field.status'].map((k) => <th key={k}>{t(k)}</th>)}</tr></thead><tbody>{group.readiness.map((r) => <tr key={r.person.id} className="align-top"><td className="font-semibold">{r.person.name}</td><td className="min-w-80 space-y-2">{r.gaps.map((g) => <div key={g.requirement.code} className="text-[11px]"><b>{t(competencyKey(g.requirement))}</b><div className="text-muted-foreground">{g.courseDays > 0 && t('person.course', { name: t('path.training'), days: g.courseDays, cost: fmtMoney(g.courseCost) })}{g.courseDays > 0 && g.supervisedJobs > 0 && ' · '}{g.supervisedJobs > 0 && t('person.jobs', { jobs: g.supervisedJobs, months: fmtNum(g.months) })}</div></div>)}</td><td className="whitespace-nowrap">{fmtDate(r.readyDate)}</td><td><ReadinessBadge status={r.status} /></td></tr>)}</tbody></table></div>
    <Panel title={t('plans.seedLabel')}><p className="text-xs leading-relaxed text-muted-foreground">{t(seededNoteKeys[plan.recordId])}</p></Panel>
    <label className="block text-xs font-semibold">{t('plans.instructions')}<Textarea className="mt-2 bg-card font-normal text-sm" rows={3} disabled={!editable} value={draft.notes} onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))} /></label>
    <div><div className="flex flex-wrap justify-between items-center gap-2 mb-2"><label className="text-xs font-semibold" htmlFor="readiness-note">{t('plans.note')}</label><GuardedButton check={permission('ai_draft')} disabled={busy} size="sm" variant="outline" onClick={generate}><Sparkles size={14} />{busy ? t('plans.generating') : error ? t('plans.retry') : t('plans.ai')}</GuardedButton></div>
      {error && <div role="alert" className="text-xs text-destructive mb-3">{t('plans.error', { error })}</div>}
      <Textarea id="readiness-note" rows={7} className="bg-card text-xs leading-relaxed" disabled={!editable} value={draft.brief} onChange={(e) => setDraft((d) => ({ ...d, brief: e.target.value }))} />
    </div>
    <p className="text-xs text-muted-foreground">{t('plans.approvalNote')}</p>
    <div className="flex flex-wrap gap-2 border-t pt-4">
      <GuardedButton check={permission('edit_plan')} variant="outline" onClick={() => { ws.savePlan(planId, draft); toast({ title: t('plans.saved') }); }}><Save />{t('plans.save')}</GuardedButton>
      <GuardedButton check={permission('submit_plan')} onClick={() => ws.submitPlan(planId, draft)}><Send />{t('plans.submit')}</GuardedButton>
      <GuardedButton check={permission('approve_plan')} onClick={() => ws.approvePlan(planId)}><Check />{t('plans.approve')}</GuardedButton>
    </div>
    {plan.status === 'submitted' && <div className="border p-4"><label className="text-xs font-medium">{t('plans.rejectReason')}<Textarea className="mt-2 bg-card" disabled={!permission('reject_plan').allowed} value={comment} onChange={(e) => setComment(e.target.value)} /></label><GuardedButton className="mt-3" variant="outline" check={permission('reject_plan')} disabled={!comment.trim()} reasons={[t('reason.missing_reason')]} onClick={() => ws.rejectPlan(planId, comment)}><X />{t('plans.reject')}</GuardedButton></div>}
    {plan.rejectionReason && <p className="border-l-2 border-destructive pl-3 text-xs">{t('plans.rejectReason')}: {plan.rejectionReason}</p>}
    {!editable && <p className="text-xs text-muted-foreground">{permission('edit_plan').reasons.map((reason) => t(`reason.${reason}`)).join(' · ')}</p>}
  </div>;
}
