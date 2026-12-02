import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck2, Check, FileWarning, Info, Lock, RotateCcw, Send, ShieldAlert, Sparkles, X } from 'lucide-react';
import { useDraftRenewalBrief } from '@workspace/api-client-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { courseSessions, people, planningOwners, providers, type RenewalPlan, type TrainingRecord } from '@/data/seed';
import {
  checkPermission,
  isMaker,
  lapseDays,
  makerIds,
  missingEvidence,
  planIssues,
  recordById,
  sessionSeatsUsed,
} from '@/lib/domain';
import { buildBriefInput } from '@/lib/brief';
import { useT } from '@/i18n/use-t';
import { draftFromPlan, isDirty, personById, useWorkspace, type PlanDraft } from '@/state/workspace';
import { AuditChanges, GuardedButton, PlanStatusBadge, Pill, SectionLabel } from '@/components/kit';
import { RejectDialog } from '@/components/reject-dialog';
import { cn } from '@/lib/utils';

export interface ExternalDate {
  date: string;
  nonce: number;
}

export function PlanPanel({ recordId, externalDate }: { recordId: string; externalDate?: ExternalDate | null }) {
  const { state } = useWorkspace();
  const plan = state.renewalPlans.find((p) => p.recordId === recordId);
  const record = recordById(recordId);
  if (!plan || !record) return null;
  return <PlanEditor key={`${plan.id}:${plan.lastEditedAt ?? ''}:${plan.status}`} plan={plan} record={record} externalDate={externalDate} />;
}

function errorMessage(err: unknown): string {
  const e = err as { data?: { error?: string } | null; message?: string } | null;
  return e?.data?.error || e?.message || 'Request failed';
}

function PlanEditor({ plan, record, externalDate }: { plan: RenewalPlan; record: TrainingRecord; externalDate?: ExternalDate | null }) {
  const ws = useWorkspace();
  const { state, person } = ws;
  const { t, fmtDate, fmtDay, fmtWeekday, fmtDateTime, lang } = useT();
  const { toast } = useToast();
  const [draft, setDraft] = useState<PlanDraft>(() => draftFromPlan(plan));
  const [rejectOpen, setRejectOpen] = useState(false);
  const ai = useDraftRenewalBrief();

  const editCheck = checkPermission(person, 'edit_plan', plan, record);
  const ownerCheck = checkPermission(person, 'assign_owner', plan, record);
  const aiCheck = checkPermission(person, 'ai_draft', plan, record);
  const merged: RenewalPlan = { ...plan, ...draft };
  const submitCheck = checkPermission(person, 'submit_plan', merged, record);
  const approveCheck = checkPermission(person, 'approve_plan', plan, record);
  const rejectCheck = checkPermission(person, 'reject_plan', plan, record);
  const dirty = isDirty(plan, draft);

  const canEditRef = useRef(editCheck.allowed);
  canEditRef.current = editCheck.allowed;
  useEffect(() => {
    if (!externalDate || !canEditRef.current) return;
    const s = courseSessions.find((x) => x.course === record.course && x.date === externalDate.date);
    setDraft((d) => ({ ...d, proposedDate: externalDate.date, provider: s ? s.provider : d.provider }));
  }, [externalDate, record.course]);

  const allPlans = useMemo(() => state.renewalPlans.map((p) => (p.id === plan.id ? merged : p)), [state.renewalPlans, plan.id, merged]);
  const issues = planIssues(merged, allPlans);
  const lapse = lapseDays(merged, record);
  const missing = missingEvidence(record, merged);
  const sessions = courseSessions.filter((s) => s.course === record.course);
  const history = state.audit.filter((a) => a.recordId === plan.id).slice().reverse();
  const makers = makerIds(plan).map((id) => personById(id)?.name ?? id);
  const iAmMaker = isMaker(person, plan);
  const decider = personById(plan.decidedBy);
  const submitter = personById(plan.submittedBy);
  const fieldsDisabled = !editCheck.allowed;

  const set = (patch: Partial<PlanDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const save = () => {
    ws.savePlan(plan.id, draft);
    toast({ title: t('plan.saved'), description: t('plan.savedBody', { id: plan.id }) });
  };
  const submit = () => {
    ws.submitPlan(plan.id, dirty && editCheck.allowed ? draft : null);
    toast({ title: t('plan.submitted'), description: t('plan.submittedBody', { id: plan.id }) });
  };
  const approve = () => {
    ws.approvePlan(plan.id);
    toast({ title: t('plan.approved'), description: t('plan.approvedBody', { id: plan.id }) });
  };
  const generate = () => {
    ai.mutate(
      { data: buildBriefInput(record, plan, draft, lang, state.asOfDate) },
      {
        onSuccess: (res) => {
          set({ brief: res.brief, briefGeneratedAt: res.generatedAt });
          ws.recordAiDraft(plan.id, res.brief);
          toast({ title: t('ai.done'), description: t('ai.doneBody') });
        },
      },
    );
  };

  return (
    <div className="space-y-6" data-testid={`plan-editor-${plan.id}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-muted-foreground">{t('plan.planId', { id: plan.id })}</span>
        <PlanStatusBadge status={plan.status} />
        {plan.status === 'submitted' && <Pill tone="muted"><Lock className="size-3" />{t('plan.lockedSubmitted')}</Pill>}
        {plan.status === 'approved' && <Pill tone="muted"><Lock className="size-3" />{t('plan.lockedApproved')}</Pill>}
        {dirty && <Pill tone="gold">{t('plan.unsaved')}</Pill>}
      </div>

      {plan.status === 'rejected' && (
        <div className="rounded-lg border border-[hsl(var(--danger)/0.3)] bg-[hsl(var(--danger)/0.06)] p-3 text-xs">
          <div className="font-semibold text-[hsl(var(--danger))] mb-0.5">{t('approval.reason')}</div>
          <p className="text-foreground">{plan.rejectionReason}</p>
          <p className="text-muted-foreground mt-1.5">{t('plan.rejectedEdit')}</p>
        </div>
      )}

      {/* Booking */}
      <section>
        <SectionLabel>{t('plan.booking')}</SectionLabel>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-xs font-medium">{t('common.proposedDate')}</span>
            <Input type="date" value={draft.proposedDate ?? ''} disabled={fieldsDisabled} min="2026-11-01" max="2027-03-31"
              onChange={(e) => set({ proposedDate: e.target.value || null })} className="h-9 tnum" data-testid="input-proposed-date" />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium">{t('common.provider')}</span>
            <Select value={draft.provider ?? '__none'} disabled={fieldsDisabled} onValueChange={(v) => set({ provider: v === '__none' ? null : v })}>
              <SelectTrigger className="h-9" data-testid="select-provider"><SelectValue placeholder={t('plan.providerPh')} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">{t('plan.providerPh')}</SelectItem>
                {providers.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </label>
          <label className="space-y-1 col-span-2">
            <span className="text-xs font-medium">{t('common.owner')}</span>
            <Select value={draft.ownerId ?? '__none'} disabled={!ownerCheck.allowed} onValueChange={(v) => set({ ownerId: v === '__none' ? null : v })}>
              <SelectTrigger className="h-9" data-testid="select-owner"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">{t('common.unassigned')}</SelectItem>
                {planningOwners.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name} <span className="text-muted-foreground">· {t(`owner.title.${o.titleKey}`)}{o.site ? `, ${o.site}` : ''}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        </div>

        <div className="mt-3">
          <div className="text-xs font-medium mb-1.5">{t('plan.sessions')}</div>
          {sessions.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t('plan.sessionsNone')}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {sessions.map((s) => {
                const used = sessionSeatsUsed(s, allPlans);
                const full = used >= s.capacity && draft.proposedDate !== s.date;
                const active = draft.proposedDate === s.date;
                const late = s.date > record.expires;
                return (
                  <button key={s.id} type="button" disabled={fieldsDisabled}
                    onClick={() => set({ proposedDate: s.date, provider: s.provider })}
                    data-testid={`button-session-${s.id}`}
                    className={cn('group text-left rounded-lg border px-2.5 py-1.5 text-[11.5px] transition-all disabled:cursor-not-allowed disabled:opacity-60',
                      active ? 'border-primary bg-[hsl(var(--primary-soft))] ring-1 ring-primary' : 'bg-card hover:border-primary/40 hover:-translate-y-px')}>
                    <div className="font-semibold tnum">{fmtWeekday(s.date)} {fmtDay(s.date)}</div>
                    <div className="text-muted-foreground">{s.site} · <span className={cn(full && 'text-[hsl(var(--danger))] font-medium')}>{full ? t('plan.full') : t('plan.seats', { used, cap: s.capacity })}</span></div>
                    {late && <div className="text-[hsl(var(--danger))] font-medium">{t('issue.after_expiry')}</div>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <label className="block space-y-1 mt-3">
          <span className="text-xs font-medium">{t('common.notes')}</span>
          <Textarea value={draft.notes} disabled={fieldsDisabled} onChange={(e) => set({ notes: e.target.value })} rows={2}
            placeholder={t('plan.notesPh')} className="text-sm resize-none" data-testid="input-notes" />
        </label>
      </section>

      {/* Checks + missing evidence */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border bg-background/60 p-3">
          <SectionLabel>{t('plan.checks')}</SectionLabel>
          {!draft.proposedDate ? (
            <p className="text-xs text-muted-foreground">{t('plan.checksNoDate')}</p>
          ) : issues.filter((i) => i !== 'no_calendar_session').length === 0 ? (
            <p className="text-xs text-[hsl(var(--ok))] flex items-start gap-1.5"><Check className="size-3.5 mt-px" />{t('plan.checksNone')}</p>
          ) : null}
          <ul className="space-y-1.5">
            {issues.map((i) => (
              <li key={i} className={cn('text-xs flex items-start gap-1.5', i === 'no_calendar_session' ? 'text-muted-foreground' : 'text-[hsl(var(--danger))] font-medium')}>
                {i === 'no_calendar_session' ? <Info className="size-3.5 mt-px shrink-0" /> : <ShieldAlert className="size-3.5 mt-px shrink-0" />}
                <span>{i === 'after_expiry' ? `${t('issue.after_expiry')} · ${t('plan.lapse', { n: lapse })}` : t(`issue.${i}`)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border bg-background/60 p-3">
          <SectionLabel>{t('plan.missing')}</SectionLabel>
          <ul className="space-y-1.5">
            {missing.map((m) => (
              <li key={m} className="text-xs flex items-start gap-1.5"><FileWarning className="size-3.5 mt-px shrink-0 text-[hsl(var(--warn))]" />{t(`evidence.${m}`)}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* AI brief */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <SectionLabel className="mb-0">{t('ai.title')}</SectionLabel>
          <GuardedButton check={aiCheck} size="sm" variant="outline" onClick={generate} disabled={ai.isPending} data-testid="button-draft-brief"
            className="h-7 border-[hsl(var(--accent))] bg-[hsl(var(--accent-soft))] text-[hsl(var(--accent-foreground))]">
            <Sparkles className={cn(ai.isPending && 'animate-pulse')} />
            {draft.brief ? t('ai.redraft') : t('ai.button')}
          </GuardedButton>
        </div>
        <AnimatePresence mode="wait">
          {ai.isPending ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-lg border bg-card p-3 space-y-2" data-testid="ai-loading">
              <div className="text-xs text-muted-foreground flex items-center gap-1.5"><Sparkles className="size-3.5 animate-pulse text-[hsl(var(--chart-2))]" />{t('ai.loading')}</div>
              <Skeleton className="h-3 w-[92%]" /><Skeleton className="h-3 w-[80%]" /><Skeleton className="h-3 w-[86%]" /><Skeleton className="h-3 w-[60%]" />
            </motion.div>
          ) : (
            <motion.div key="body" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {ai.isError && (
                <div className="mb-2 rounded-lg border border-[hsl(var(--danger)/0.3)] bg-[hsl(var(--danger)/0.06)] p-3 text-xs flex items-start justify-between gap-3" data-testid="ai-error">
                  <div>
                    <div className="font-semibold text-[hsl(var(--danger))]">{t('ai.error')}</div>
                    <div className="text-muted-foreground mt-0.5">{errorMessage(ai.error)}</div>
                  </div>
                  <GuardedButton check={aiCheck} size="sm" variant="outline" className="h-7" onClick={generate} data-testid="button-retry-brief">
                    <RotateCcw />{t('common.retry')}
                  </GuardedButton>
                </div>
              )}
              <Textarea value={draft.brief} disabled={fieldsDisabled} onChange={(e) => set({ brief: e.target.value })} rows={draft.brief ? 8 : 3}
                placeholder={t('ai.ph')} className="text-[13px] leading-relaxed" data-testid="input-brief" />
              <p className="text-[11px] text-muted-foreground mt-1.5">
                {draft.briefGeneratedAt ? `${t('ai.generatedAt', { time: fmtDateTime(draft.briefGeneratedAt.slice(0, 19)) })} · ` : ''}{t('ai.hint')}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <div className="flex flex-wrap items-center gap-2 border-t pt-4">
        <GuardedButton check={editCheck} disabled={!dirty} reasons={[t('reason.no_changes')]} onClick={save} size="sm" variant="outline" data-testid="button-save-plan">
          <Check />{t('plan.save')}
        </GuardedButton>
        <GuardedButton check={submitCheck} onClick={submit} size="sm" data-testid="button-submit-plan">
          <Send />{t('plan.submit')}
        </GuardedButton>
      </div>

      {/* Approval */}
      <section className="rounded-xl border bg-[hsl(var(--primary-soft)/0.5)] p-4">
        <SectionLabel>{t('approval.title')}</SectionLabel>
        <dl className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <dt className="text-muted-foreground">{t('approval.makers')}</dt>
            <dd className="font-medium mt-0.5" data-testid="text-makers">{makers.join(', ')}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t('approval.approver')}</dt>
            <dd className="font-medium mt-0.5" data-testid="text-approver">
              {decider ? `${decider.name} · ${fmtDate(plan.decidedAt)}` : <span className="text-muted-foreground font-normal">{t('approval.pending')}</span>}
            </dd>
          </div>
          {submitter && plan.submittedAt && (
            <div className="col-span-2 text-muted-foreground">{t('approval.submittedBy', { name: submitter.name, date: fmtDateTime(plan.submittedAt) })}</div>
          )}
        </dl>
        <div className={cn('mt-3 rounded-lg border p-2.5 text-xs flex items-start gap-2', iAmMaker ? 'border-[hsl(var(--warn)/0.4)] bg-[hsl(var(--warn)/0.08)]' : 'bg-card')} data-testid="notice-sod">
          <ShieldAlert className={cn('size-3.5 mt-px shrink-0', iAmMaker ? 'text-[hsl(var(--warn))]' : 'text-muted-foreground')} />
          <div>
            <div>{t('approval.sod', { names: makers.join(', ') })}</div>
            {iAmMaker && <div className="font-semibold mt-0.5 text-[hsl(var(--warn))]">{t('approval.sodYou')}</div>}
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground flex items-start gap-2"><CalendarCheck2 className="size-3.5 mt-px shrink-0 text-primary" />{t('approval.meaning')}</p>
        <div className="flex gap-2 mt-3">
          <GuardedButton check={approveCheck} onClick={approve} size="sm" className="bg-[hsl(var(--ok))] border-[hsl(var(--ok))] text-white" data-testid="button-approve-plan">
            <Check />{t('plan.approve')}
          </GuardedButton>
          <GuardedButton check={rejectCheck} onClick={() => setRejectOpen(true)} size="sm" variant="outline" className="text-[hsl(var(--danger))]" data-testid="button-reject-plan">
            <X />{t('plan.reject')}
          </GuardedButton>
        </div>
      </section>

      {/* History */}
      <section>
        <SectionLabel>{t('plan.history')}</SectionLabel>
        {history.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t('plan.historyEmpty')}</p>
        ) : (
          <ol className="relative border-l border-border ml-1.5 space-y-3">
            {history.map((h) => (
              <li key={h.id} className="pl-4 relative">
                <span className="absolute -left-[4.5px] top-1.5 size-2 rounded-full bg-primary ring-2 ring-card" />
                <div className="flex flex-wrap items-baseline gap-x-2 text-xs">
                  <span className="font-semibold">{t(`action.${h.action}`)}</span>
                  <span className="text-muted-foreground">{people.find((p) => p.id === h.personId)?.name} · {t(`role.${h.role}`)}</span>
                  <span className="text-muted-foreground tnum ml-auto">{fmtDateTime(h.timestamp)}</span>
                </div>
                <div className="mt-1"><AuditChanges changes={h.changes} dense /></div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <RejectDialog open={rejectOpen} onOpenChange={setRejectOpen} planId={plan.id} />
    </div>
  );
}
