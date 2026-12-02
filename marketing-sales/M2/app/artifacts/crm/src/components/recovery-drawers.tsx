import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, FileText, Loader2, RotateCcw, ShieldAlert, Sparkles, XCircle, History, Info } from 'lucide-react';
import { useDraftNextStep } from '@workspace/api-client-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useLang } from '@/i18n';
import { en } from '@/i18n/translations';
import { brand } from '@/config/brand';
import { useStore, personName } from '@/lib/store';
import { addDays, fmtDate, fmtMoney } from '@/lib/format';
import { PEOPLE, TODAY } from '@/data/seed';
import { EmptyState, Fact, GateButton, InactivityBadge, LockedValue, PlanBadge, StageBadge, Stamp } from './kit';
import { cn } from '@/lib/utils';

function errorMessage(err: unknown): string {
  const e = err as { data?: { error?: string } | null; message?: string } | null;
  return e?.data?.error || e?.message || '';
}

/* ------------------------------------------------------------------ */
/* Maker: create / edit a recovery plan                                */
/* ------------------------------------------------------------------ */

export function PlanEditor({ dealId, onClose }: { dealId: string | null; onClose: () => void }) {
  const store = useStore();
  const { lang, t } = useLang();
  const { toast } = useToast();
  const view = store.views.find((v) => v.deal.id === dealId);
  const plan = view?.plan ?? null;

  const [ownerId, setOwnerId] = useState('');
  const [action, setAction] = useState('');
  const [note, setNote] = useState('');
  const [due, setDue] = useState('');
  const [aiDrafted, setAiDrafted] = useState(false);
  const [aiModel, setAiModel] = useState<string | undefined>();
  const [aiFresh, setAiFresh] = useState(false);
  const [errs, setErrs] = useState<{ action?: string; owner?: string; due?: string }>({});
  const draft = useDraftNextStep();

  useEffect(() => {
    if (!dealId) return;
    const v = store.views.find((x) => x.deal.id === dealId);
    const p = v?.plan;
    setOwnerId(p?.ownerId ?? v?.deal.ownerId ?? '');
    setAction(p?.action ?? '');
    setNote(p?.note ?? '');
    setDue(p?.due ?? addDays(TODAY, 7));
    setAiDrafted(p?.aiDrafted ?? false);
    setAiModel(p?.aiModel);
    setAiFresh(false);
    setErrs({});
    draft.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealId]);

  if (!view) {
    return (
      <Sheet open={false} onOpenChange={() => onClose()}>
        <SheetContent />
      </Sheet>
    );
  }

  const ctx = { deal: view.deal, plan };
  const canEdit = store.can('editPlan', ctx);
  const canAi = store.can('useAi', ctx);
  const canSubmit = canEdit.allowed ? { allowed: true } : canEdit;
  const locked = plan && (plan.status === 'submitted' || plan.status === 'approved');

  const runAi = () => {
    draft.mutate(
      {
        data: {
          language: lang,
          companyName: brand.companyName,
          asOfDate: store.ws.asOf,
          deal: {
            name: view.deal.name,
            account: view.account.name,
            amountEur: view.deal.amount,
            stage: en.stages[view.deal.stage],
            closeDate: view.deal.closeDate,
            owner: view.owner.name,
            lastActivity: view.lastActivity,
            daysInactive: view.daysInactive,
            currentNextStep: view.deal.nextStep || null,
          },
          activities: [...view.activities].reverse().map((a) => ({ date: a.date, type: en.activityTypes[a.type], note: a.note })),
        },
      },
      {
        onSuccess: (res) => {
          setAction(res.proposedAction);
          setNote(res.ownerNote);
          setAiDrafted(true);
          setAiModel(res.model);
          setAiFresh(true);
          store.recordAiDraft(view.deal.id, res.model);
          toast({ title: t.toasts.aiDrafted, description: t.toasts.aiDraftedBody });
        },
      },
    );
  };

  const save = (submit: boolean) => {
    const e: typeof errs = {};
    if (!action.trim()) e.action = t.plan.actionRequired;
    if (!ownerId) e.owner = t.plan.ownerRequired;
    if (!due) e.due = t.plan.dueRequired;
    setErrs(e);
    if (Object.keys(e).length) return;
    if (store.savePlan(view.deal.id, { ownerId, action, note, due, aiDrafted, aiModel }, submit)) {
      toast({ title: submit ? t.toasts.planSubmitted : t.toasts.planSaved, description: t.common.noCustomerActivity });
      onClose();
    }
  };

  const disabled = !canEdit.allowed;

  return (
    <Sheet open={!!dealId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden bg-background p-0 sm:max-w-[600px]" data-testid="drawer-plan-editor">
        <SheetHeader className="space-y-0 border-b border-border bg-card px-6 pb-4 pt-5 text-left">
          <p className="text-xs font-medium text-muted-foreground">{t.plan.editorTitle}</p>
          <SheetTitle className="mt-1 text-lg font-semibold">{view.deal.name}</SheetTitle>
          <SheetDescription className="text-xs">{t.plan.editorSub}</SheetDescription>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">{view.account.name}</span>
            <LockedValue className="tabular text-sm text-muted-foreground">{fmtMoney(view.deal.amount, lang)}</LockedValue>
            <InactivityBadge days={view.daysInactive} stale={view.stale} />
            <PlanBadge status={plan?.status ?? 'none'} />
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5 scroll-thin">
          {plan?.status === 'rejected' && (
            <div className="flex gap-2.5 rounded-lg border border-[hsl(var(--stale)/0.25)] bg-stale-soft px-3.5 py-3 text-sm text-stale" data-testid="notice-rejected">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {t.plan.rejectedBanner(plan.rejectionReason ?? '')}
            </div>
          )}
          {locked && (
            <div className="flex gap-2.5 rounded-lg border border-border bg-muted px-3.5 py-3 text-sm text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              {t.plan.lockedBanner}
            </div>
          )}

          <div className="rounded-xl border border-[hsl(var(--accent-strong)/0.25)] bg-accent-soft/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-accent-strong">
                <Sparkles className="h-4 w-4" /> {t.integrations.ai.name}
              </div>
              <GateButton check={canAi} size="sm" variant="outline" className="bg-card" onClick={runAi} disabled={draft.isPending} data-testid="button-ai-draft">
                {draft.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />}
                {draft.isPending ? t.plan.aiRunning : t.plan.aiButton}
              </GateButton>
            </div>
            <AnimatePresence>
              {draft.isError && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <div className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-[hsl(var(--stale)/0.25)] bg-card px-3 py-2.5 text-sm" data-testid="error-ai">
                    <div className="flex gap-2 text-stale">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-medium">{t.plan.aiFailed}</p>
                        <p className="mt-0.5 text-xs opacity-80" title={errorMessage(draft.error) || undefined}>
                          {t.plan.aiFailedHint}
                        </p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={runAi} data-testid="button-ai-retry">
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> {t.common.retry}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            {aiDrafted && aiModel && !draft.isError && (
              <p className="mt-2 text-xs text-accent-strong/90">{t.plan.aiBanner(aiModel)}</p>
            )}
          </div>

          <div className={cn('space-y-4 transition-opacity', draft.isPending && 'opacity-50')}>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Label className="text-xs">{t.plan.action}</Label>
                {aiDrafted && <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-foreground">{t.plan.aiBadge}</span>}
              </div>
              <Textarea
                rows={3}
                value={action}
                onChange={(e) => setAction(e.target.value)}
                placeholder={t.plan.actionHint}
                disabled={disabled || draft.isPending}
                className={cn(aiFresh && 'border-[hsl(var(--accent-strong)/0.4)] bg-accent-soft/30')}
                data-testid="input-plan-action"
              />
              {errs.action && <p className="text-xs text-stale">{errs.action}</p>}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Label className="text-xs">{t.plan.note}</Label>
                {aiDrafted && <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-accent-foreground">{t.plan.aiBadge}</span>}
              </div>
              <Textarea
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.plan.noteHint}
                disabled={disabled || draft.isPending}
                className={cn(aiFresh && 'border-[hsl(var(--accent-strong)/0.4)] bg-accent-soft/30')}
                data-testid="input-plan-note"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">{t.plan.owner}</Label>
                <Select value={ownerId} onValueChange={setOwnerId} disabled={disabled}>
                  <SelectTrigger data-testid="select-plan-owner">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PEOPLE.filter((p) => p.role !== 'audit' && p.role !== 'cfo').map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errs.owner && <p className="text-xs text-stale">{errs.owner}</p>}
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{t.plan.due}</Label>
                <Input type="date" min={TODAY} value={due} onChange={(e) => setDue(e.target.value)} disabled={disabled} data-testid="input-plan-due" />
                {errs.due && <p className="text-xs text-stale">{errs.due}</p>}
              </div>
            </div>
          </div>
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t.plan.approvedEffect}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-card px-6 py-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <GateButton check={canEdit} variant="outline" size="sm" onClick={() => save(false)} disabled={draft.isPending} data-testid="button-save-plan">
            {t.plan.saveDraft}
          </GateButton>
          <GateButton check={canSubmit} size="sm" onClick={() => save(true)} disabled={draft.isPending} data-testid="button-submit-plan">
            {t.plan.saveSubmit}
          </GateButton>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Approver: evidence + approve / reject                               */
/* ------------------------------------------------------------------ */

export function ApproverDrawer({ dealId, onClose, onEdit }: { dealId: string | null; onClose: () => void; onEdit: (id: string) => void }) {
  const store = useStore();
  const { lang, t } = useLang();
  const { toast } = useToast();
  const view = store.views.find((v) => v.deal.id === dealId);
  const plan = view?.plan ?? null;
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonErr, setReasonErr] = useState(false);
  const [celebrate, setCelebrate] = useState<'approved' | 'rejected' | null>(null);

  useEffect(() => {
    setRejecting(false);
    setReason('');
    setReasonErr(false);
    setCelebrate(null);
  }, [dealId]);

  const decide = store.can('approvePlan', { deal: view?.deal, plan });
  const sodBlocked = !!plan && plan.status === 'submitted' && decide.reasonKey === 'sod';
  const editCheck = store.can('editPlan', { deal: view?.deal, plan });

  const approve = () => {
    if (!view) return;
    if (store.approvePlan(view.deal.id)) {
      setCelebrate('approved');
      toast({ title: t.toasts.planApproved, description: t.toasts.planApprovedBody });
    }
  };
  const reject = () => {
    if (!view) return;
    if (!reason.trim()) {
      setReasonErr(true);
      return;
    }
    if (store.rejectPlan(view.deal.id, reason)) {
      setCelebrate('rejected');
      setRejecting(false);
      toast({ title: t.toasts.planRejected, description: t.toasts.planRejectedBody });
    }
  };

  return (
    <Sheet open={!!view} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden bg-background p-0 sm:max-w-[640px]" data-testid="drawer-approver">
        {view && (
          <>
            <SheetHeader className="space-y-0 border-b border-border bg-card px-6 pb-4 pt-5 text-left">
              <p className="text-xs font-medium text-muted-foreground">{t.plan.approverTitle}</p>
              <SheetTitle className="mt-1 text-lg font-semibold">{view.deal.name}</SheetTitle>
              <SheetDescription className="text-xs">{t.plan.approverSub}</SheetDescription>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <PlanBadge status={plan?.status ?? 'none'} />
                {plan?.aiDrafted && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                    <Sparkles className="h-3 w-3" /> {t.plan.aiBadge}
                  </span>
                )}
              </div>
            </SheetHeader>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5 scroll-thin">
              <AnimatePresence>
                {celebrate && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium',
                      celebrate === 'approved' ? 'border-[hsl(var(--success)/0.25)] bg-success-soft text-success' : 'border-[hsl(var(--stale)/0.25)] bg-stale-soft text-stale',
                    )}
                    data-testid="notice-decision"
                  >
                    {celebrate === 'approved' ? <CheckCircle2 className="animate-pop h-5 w-5" /> : <XCircle className="animate-pop h-5 w-5" />}
                    <div>
                      <p>{celebrate === 'approved' ? t.toasts.planApproved : t.toasts.planRejected}</p>
                      <p className="text-xs font-normal opacity-85">{celebrate === 'approved' ? t.toasts.planApprovedBody : t.toasts.planRejectedBody}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {sodBlocked && (
                <div className="flex gap-3 rounded-xl border border-[hsl(var(--accent-strong)/0.3)] bg-accent-soft px-4 py-3 text-sm text-accent-strong" data-testid="notice-sod">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                  <p className="font-medium">{t.reasons.sod}</p>
                </div>
              )}

              <section>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{t.plan.evidence}</p>
                <dl className="grid grid-cols-3 gap-x-4 gap-y-3 rounded-xl border border-border bg-card p-4">
                  <Fact label={t.table.account}>{view.account.name}</Fact>
                  <Fact label={t.table.amount}>
                    <LockedValue className="tabular">{fmtMoney(view.deal.amount, lang)}</LockedValue>
                  </Fact>
                  <Fact label={t.table.stage}>
                    <StageBadge stage={view.deal.stage} />
                  </Fact>
                  <Fact label={t.table.closeDate}>{fmtDate(view.deal.closeDate, lang)}</Fact>
                  <Fact label={t.table.owner}>{view.owner.name}</Fact>
                  <Fact label={t.table.lastActivity}>{fmtDate(view.lastActivity, lang)}</Fact>
                </dl>
                <div className={cn('mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold', view.stale ? 'bg-stale-soft text-stale' : 'bg-muted text-muted-foreground')}>
                  <AlertTriangle className="h-4 w-4" />
                  <span className="tabular">{t.plan.inactive(view.daysInactive)}</span>
                </div>
              </section>

              <section>
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  <History className="h-3.5 w-3.5" /> {t.drawer.history}
                </p>
                <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                  {view.activities.map((a) => (
                    <li key={a.id} className="px-4 py-2.5 text-sm">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold tabular">{fmtDate(a.date, lang)}</span>
                        <span className="rounded bg-primary-soft px-1.5 py-0.5 font-medium text-primary">{t.activityTypes[a.type]}</span>
                        <span className="ml-auto text-muted-foreground">{a.source === 'hubspot' ? t.common.importedHubspot : t.common.loggedInCrm(personName(a.createdBy))}</span>
                      </div>
                      <p className="mt-1 text-foreground/90">{a.note}</p>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  <FileText className="h-3.5 w-3.5" /> {t.drawer.recoveryPlan}
                </p>
                {!plan ? (
                  <div className="rounded-xl border border-dashed border-border bg-card">
                    <EmptyState
                      compact
                      icon={<FileText className="h-5 w-5" />}
                      title={t.plan.noPlanTitle}
                      body={t.plan.noPlanBody}
                      action={
                        <GateButton check={editCheck} size="sm" onClick={() => onEdit(view.deal.id)} data-testid="button-draft-from-review">
                          {t.recovery.draftPlan}
                        </GateButton>
                      }
                    />
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl border border-border bg-card p-4">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">{t.plan.action}</p>
                      <p className="mt-1 text-sm font-medium leading-relaxed">{plan.action}</p>
                    </div>
                    {plan.note && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">{t.plan.note}</p>
                        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/85">{plan.note}</p>
                      </div>
                    )}
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3">
                      <Fact label={t.plan.owner}>{personName(plan.ownerId)}</Fact>
                      <Fact label={t.plan.due}>{fmtDate(plan.due, lang)}</Fact>
                      <Fact label={t.fields.aiDrafted}>{plan.aiDrafted ? `${t.common.yes}${plan.aiModel ? ` · ${plan.aiModel}` : ''}` : t.common.no}</Fact>
                      <Fact label={t.plan.createdBy}>
                        {personName(plan.createdBy)} · <Stamp ts={plan.createdAt} />
                      </Fact>
                      <Fact label={t.plan.editedBy}>
                        {personName(plan.lastEditedBy)} · <Stamp ts={plan.lastEditedAt} />
                      </Fact>
                      {plan.submittedBy && plan.submittedAt && (
                        <Fact label={t.plan.submittedBy}>
                          {personName(plan.submittedBy)} · <Stamp ts={plan.submittedAt} />
                        </Fact>
                      )}
                      {plan.decidedBy && plan.decidedAt && (
                        <Fact label={t.plan.decidedBy}>
                          {personName(plan.decidedBy)} · <Stamp ts={plan.decidedAt} />
                        </Fact>
                      )}
                    </dl>
                    {plan.status === 'rejected' && plan.rejectionReason && (
                      <div className="rounded-lg bg-stale-soft px-3 py-2 text-sm text-stale">
                        <span className="font-semibold">{t.fields.rejectionReason}:</span> {plan.rejectionReason}
                      </div>
                    )}
                  </div>
                )}
              </section>

              <AnimatePresence>
                {rejecting && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="space-y-1.5 rounded-xl border border-[hsl(var(--stale)/0.25)] bg-card p-4">
                    <Label className="text-xs">{t.plan.rejectReason}</Label>
                    <Textarea
                      rows={3}
                      value={reason}
                      onChange={(e) => {
                        setReason(e.target.value);
                        setReasonErr(false);
                      }}
                      placeholder={t.plan.rejectHint}
                      autoFocus
                      data-testid="input-reject-reason"
                    />
                    {reasonErr && <p className="text-xs text-stale">{t.plan.reasonRequired}</p>}
                  </motion.div>
                )}
              </AnimatePresence>

              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t.plan.approvedEffect}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border bg-card px-6 py-3">
              {rejecting ? (
                <>
                  <Button variant="ghost" size="sm" onClick={() => setRejecting(false)}>
                    {t.common.cancel}
                  </Button>
                  <Button size="sm" variant="destructive" onClick={reject} data-testid="button-confirm-reject">
                    {t.plan.confirmReject}
                  </Button>
                </>
              ) : (
                <>
                  <GateButton check={decide} size="sm" variant="outline" onClick={() => setRejecting(true)} data-testid="button-reject-plan">
                    <XCircle className="mr-1.5 h-3.5 w-3.5" /> {t.plan.reject}
                  </GateButton>
                  <GateButton check={decide} size="sm" onClick={approve} data-testid="button-approve-plan">
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> {t.plan.approve}
                  </GateButton>
                </>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
