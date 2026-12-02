import { useState, type ReactNode } from 'react';
import { ArrowRight, Check, CheckCircle2, FileX2, History, Pencil, Send, ShieldAlert, Sparkles, X } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState, Gate, RiskBadge, Remaining, StatusBadge, Th } from '@/components/bits';
import { PlanForm } from '@/components/plan-form';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/i18n/language';
import type { TKey } from '@/i18n/translations';
import { auditAction, auditValue } from '@/lib/audit-format';
import { dateTime, hours, pct } from '@/lib/format';
import { can, denyAssignPlanOwner, denyDecide, denyEdit, denySubmit, sodBlock } from '@/lib/permissions';
import { resolutionOverrun, resolutionOverrunPct } from '@/lib/sla';
import { cn } from '@/lib/utils';
import { ownerOptions, useStore } from '@/store/store';
import { useUi } from '@/store/ui';

export function PlanDrawer() {
  const { planId, closePlan } = useUi();
  const { t, lang } = useLanguage();
  const store = useStore();
  const { me, state } = store;
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState('plan');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonErr, setReasonErr] = useState(false);
  const [flash, setFlash] = useState<'approved' | 'rejected' | null>(null);

  const plan = state.plans.find((p) => p.id === planId);
  const close = () => { closePlan(); setEditing(false); setTab('plan'); setFlash(null); };

  if (!planId) return <Sheet open={false} />;

  const editDeny = plan ? denyEdit(me.role, plan) : null;
  const submitDeny = plan ? denySubmit(me.role, plan) : null;
  const decideDeny = plan ? denyDecide(me.role, me.name, plan) : null;
  const ownerDeny = plan ? denyAssignPlanOwner(me.role, plan) : null;
  const sod = plan && plan.status === 'submitted' && can(me.role, 'approve_plans') ? sodBlock(me.name, plan) : null;
  const history = plan ? state.audit.filter((a) => a.record === plan.id).sort((a, b) => +new Date(b.ts) - +new Date(a.ts)) : [];

  const approve = () => {
    if (!plan || decideDeny) return;
    store.approvePlan(plan.id);
    setFlash('approved');
    toast({ title: t('toast.planApproved', { id: plan.id }), description: t('toast.planApprovedBody') });
  };
  const reject = () => {
    if (!plan || decideDeny) return;
    if (reason.trim().length < 10) { setReasonErr(true); return; }
    store.rejectPlan(plan.id, reason.trim());
    setRejectOpen(false);
    setReason('');
    setReasonErr(false);
    setFlash('rejected');
    toast({ title: t('toast.planRejected', { id: plan.id }) });
  };
  const submit = () => {
    if (!plan || submitDeny) return;
    store.submitPlan(plan.id);
    toast({ title: t('toast.planSubmitted', { id: plan.id }) });
  };
  const setOwner = (o: string) => {
    if (!plan || ownerDeny) return;
    store.assignPlanOwner(plan.id, o);
    toast({ title: t('toast.planOwner', { id: plan.id, name: o }) });
  };

  const meta = (label: string, value: ReactNode) => (
    <div className="flex items-baseline justify-between gap-3 border-b border-dashed py-1.5 text-[12.5px] last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );

  return (
    <Sheet open={!!planId} onOpenChange={(o) => !o && close()}>
      <SheetContent side="right" className="w-full overflow-y-auto bg-background p-0 sm:max-w-[620px]" data-testid="drawer-plan">
        {!plan ? (
          <div className="p-6"><SheetTitle className="sr-only">{planId}</SheetTitle><EmptyState icon={FileX2} title={t('ap.notFound')} /></div>
        ) : (
          <>
            <SheetHeader className="space-y-1.5 border-b bg-card px-6 pb-4 pt-6 text-left">
              <div className="flex items-center gap-2">
                <span className="eyebrow tabular">{plan.id}</span>
                <span className="eyebrow">·</span>
                <span className="eyebrow">{t(`planType.${plan.planType}` as TKey)}</span>
                {plan.aiDrafted && <span className="inline-flex items-center gap-1 rounded bg-[hsl(var(--accent)/0.3)] px-1.5 text-[10px] font-semibold text-[hsl(var(--accent-foreground))]"><Sparkles className="size-2.5" />{t('ap.aiTag')}</span>}
              </div>
              <SheetTitle className="text-lg leading-snug">{plan.title}</SheetTitle>
              <SheetDescription asChild>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <StatusBadge status={plan.status} />
                  <span className="text-muted-foreground">{plan.queue}</span>
                  {plan.status === 'approved' && (
                    <span className={cn('inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground', flash === 'approved' && 'pop')} data-testid="badge-ready">
                      <CheckCircle2 className="size-3" />{t('plan.ready')}
                    </span>
                  )}
                </div>
              </SheetDescription>
            </SheetHeader>

            {sod && (
              <div className="fade-up mx-6 mt-4 flex gap-2.5 rounded-md border border-[hsl(var(--risk-at-risk)/0.35)] bg-[hsl(var(--risk-at-risk)/0.08)] px-3 py-2.5 text-[12.5px]" data-testid="notice-sod">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[hsl(var(--risk-at-risk))]" />
                <span className="font-medium text-foreground">{t(sod)}</span>
              </div>
            )}

            {/* Action bar */}
            {!editing && (
              <div className="flex flex-wrap items-center gap-2 border-b px-6 py-3">
                <Gate reason={editDeny}>
                  <Button size="sm" variant="outline" disabled={!!editDeny} onClick={() => { setEditing(true); setTab('plan'); }} data-testid="button-edit-plan"><Pencil />{t('ap.edit')}</Button>
                </Gate>
                <Gate reason={submitDeny}>
                  <Button size="sm" variant="outline" disabled={!!submitDeny} onClick={submit} data-testid="button-submit-plan"><Send />{t('ap.submit')}</Button>
                </Gate>
                <div className="ml-auto flex gap-2">
                  <Gate reason={decideDeny}>
                    <Button size="sm" variant="outline" disabled={!!decideDeny} onClick={() => setRejectOpen(true)} className="text-[hsl(var(--risk-breached))]" data-testid="button-reject-plan"><X />{t('ap.reject')}</Button>
                  </Gate>
                  <Gate reason={decideDeny}>
                    <Button size="sm" disabled={!!decideDeny} onClick={approve} data-testid="button-approve-plan"><Check />{t('ap.approve')}</Button>
                  </Gate>
                </div>
              </div>
            )}

            <div className="px-6 py-4">
              {editing ? (
                <div className="page-in">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{t('form.editPlan', { id: plan.id })}</h3>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(false)} data-testid="button-cancel-edit">{t('common.cancel')}</Button>
                  </div>
                  <PlanForm plan={plan} onDone={() => setEditing(false)} />
                </div>
              ) : (
                <Tabs value={tab} onValueChange={setTab}>
                  <TabsList className="h-8">
                    <TabsTrigger value="plan" className="text-xs" data-testid="tab-plan">{t('ap.tab.plan')}</TabsTrigger>
                    <TabsTrigger value="evidence" className="text-xs" data-testid="tab-evidence">{t('ap.tab.evidence')}</TabsTrigger>
                    <TabsTrigger value="history" className="text-xs" data-testid="tab-history">{t('ap.tab.history')} <span className="ml-1 tabular text-muted-foreground">{history.length}</span></TabsTrigger>
                  </TabsList>

                  <TabsContent value="plan" className="page-in mt-4 space-y-4">
                    {plan.status === 'rejected' && plan.rejectionReason && (
                      <div className={cn('rounded-md border border-[hsl(var(--risk-breached)/0.25)] bg-[hsl(var(--risk-breached)/0.05)] p-3 text-[12.5px]', flash === 'rejected' && 'pop')}>
                        <div className="eyebrow mb-1 !text-[hsl(var(--risk-breached))]">{t('ap.reason')}</div>
                        {plan.rejectionReason}
                      </div>
                    )}
                    {plan.riskNote && (
                      <div>
                        <div className="eyebrow mb-1">{t('form.riskNote')}</div>
                        <p className="text-[13px] leading-relaxed">{plan.riskNote}</p>
                      </div>
                    )}
                    <div>
                      <div className="eyebrow mb-1">{t('form.action')}</div>
                      <p className="rounded-md border-l-2 border-[hsl(var(--accent))] bg-card px-3 py-2 text-[13px] leading-relaxed">{plan.actionText}</p>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-2">
                      {meta(t('ap.assignOwner'), (
                        <Gate reason={ownerDeny}>
                          <div>
                            <Select value={plan.owner} onValueChange={setOwner} disabled={!!ownerDeny}>
                              <SelectTrigger className="h-7 w-[170px] text-xs" data-testid="select-plan-owner-drawer"><SelectValue /></SelectTrigger>
                              <SelectContent>{ownerOptions().map((o) => <SelectItem key={o} value={o} className="text-xs">{o}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                        </Gate>
                      ))}
                      {meta(t('form.due'), <span className="tabular">{dateTime(plan.due, lang)}</span>)}
                      {meta(t('ap.cover'), t('ap.coverValue', { tech: plan.cover.technician, cap: plan.cover.capacity }))}
                      {meta(t('ap.createdBy'), `${plan.createdBy} · ${dateTime(plan.createdAt, lang)}`)}
                      {meta(t('ap.lastEdited'), `${plan.lastEditedBy} · ${dateTime(plan.lastEditedAt, lang)}`)}
                      {plan.submittedAt && meta(t('ap.submittedAt'), dateTime(plan.submittedAt, lang))}
                      {plan.decidedBy && plan.decidedAt && meta(t('ap.decided'), `${plan.decidedBy} · ${dateTime(plan.decidedAt, lang)}`)}
                    </div>
                  </TabsContent>

                  <TabsContent value="evidence" className="page-in mt-4 space-y-4">
                    <p className="text-[11px] text-muted-foreground">{t('ap.captured', { date: dateTime(plan.evidence.capturedAt, lang) })}</p>
                    <div className="rounded-lg border bg-card p-4">
                      <div className="eyebrow mb-3">{t('ap.evidenceFacts')}</div>
                      <div className="grid grid-cols-2 gap-x-6 text-[12.5px]">
                        {meta(t('q.col.respSla'), hours(plan.evidence.facts.responseSla, lang))}
                        {meta(t('q.col.avgResp'), hours(plan.evidence.facts.avgResponse, lang))}
                        {meta(t('q.col.resSla'), hours(plan.evidence.facts.resolutionSla, lang))}
                        {meta(t('q.col.avgRes'), hours(plan.evidence.facts.avgResolution, lang))}
                        {meta(t('q.col.overrun'), hours(resolutionOverrun(plan.evidence.facts), lang, true))}
                        {meta(t('q.col.overrunPct'), pct(resolutionOverrunPct(plan.evidence.facts), lang, true))}
                      </div>
                    </div>
                    <div className="overflow-hidden rounded-lg border bg-card">
                      <div className="eyebrow border-b px-4 py-2.5">{t('ap.evidenceTickets')}</div>
                      {plan.evidence.tickets.length === 0 ? (
                        <EmptyState icon={FileX2} title={t('tk.emptyQueue')} />
                      ) : (
                        <table className="w-full text-[12.5px]">
                          <thead className="bg-muted/40"><tr><Th>{t('tk.col.id')}</Th><Th>{t('common.agent')}</Th><Th align="right">{t('tk.col.age')}</Th><Th align="right">{t('tk.col.remaining')}</Th><Th>{t('tk.col.risk')}</Th></tr></thead>
                          <tbody>
                            {plan.evidence.tickets.map((e) => (
                              <tr key={e.id} className="border-t">
                                <td className="px-3 py-2 font-semibold tabular">{e.id}</td>
                                <td className="px-3 py-2">{e.agent}</td>
                                <td className="px-3 py-2 text-right tabular">{hours(e.ageHours, lang)}</td>
                                <td className="px-3 py-2 text-right"><Remaining h={e.hoursRemaining} /></td>
                                <td className="px-3 py-2"><RiskBadge risk={e.risk} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                    <div className="rounded-lg border bg-card p-4">
                      <div className="eyebrow mb-3">{t('ap.assumptions')}</div>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        {[
                          [t('ap.storm'), plan.assumptions.storm ? t('common.yes') : t('common.no')],
                          [t('ap.demand'), plan.assumptions.demand],
                          [t('ap.capacity'), plan.assumptions.capacity],
                          [t('ap.uncovered'), plan.assumptions.uncovered],
                        ].map(([l, v]) => (
                          <div key={String(l)} className="rounded bg-muted/50 py-2">
                            <div className="text-[10.5px] text-muted-foreground">{l}</div>
                            <div className="tabular text-base font-semibold">{v}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="history" className="page-in mt-4">
                    {history.length === 0 ? (
                      <EmptyState icon={History} title={t('ap.noHistory')} />
                    ) : (
                      <ol className="relative space-y-3 border-l pl-5">
                        {history.map((h, i) => (
                          <li key={h.id} className="fade-up relative" style={{ animationDelay: `${i * 40}ms` }}>
                            <span className="absolute -left-[25px] top-1 size-2.5 rounded-full border-2 border-background bg-primary" />
                            <div className="text-[12.5px] font-semibold">{auditAction(h, t)}</div>
                            <div className="text-[11.5px] text-muted-foreground">{h.person} · {t(`role.${h.role}` as TKey)} · <span className="tabular">{dateTime(h.ts, lang)}</span></div>
                            {(h.before.kind !== 'none' || h.after.kind !== 'none') && (
                              <div className="mt-1 inline-flex items-center gap-1.5 rounded bg-muted/60 px-2 py-0.5 text-[11.5px]">
                                {auditValue(h.before, t) || '—'}<ArrowRight className="size-3" />{auditValue(h.after, t) || '—'}
                              </div>
                            )}
                          </li>
                        ))}
                      </ol>
                    )}
                  </TabsContent>
                </Tabs>
              )}
            </div>

            <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>{t('ap.rejectTitle', { id: plan.id })}</DialogTitle>
                  <DialogDescription>{t('ap.rejectBody')}</DialogDescription>
                </DialogHeader>
                <div>
                  <label className="text-xs font-medium">{t('ap.rejectReason')}</label>
                  <Textarea className="mt-1 min-h-[96px] text-[13px]" value={reason} onChange={(e) => { setReason(e.target.value); setReasonErr(false); }} placeholder={t('ap.rejectHint')} data-testid="input-reject-reason" />
                  {reasonErr && <p className="mt-1 text-[11px] font-medium text-[hsl(var(--risk-breached))]" data-testid="text-reject-error">{t('val.reasonRequired')}</p>}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setRejectOpen(false)}>{t('common.cancel')}</Button>
                  <Button variant="destructive" onClick={reject} data-testid="button-confirm-reject">{t('ap.rejectConfirm')}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
