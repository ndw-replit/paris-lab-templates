import { useState, type ReactNode } from 'react';
import { useDraftTreasuryBrief } from '@workspace/api-client-react';
import { AlertCircle, CheckCircle2, Loader2, ShieldAlert, Sparkles, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Gate, Panel, Pill, StatusBadge, report } from '@/components/shared';
import { buildBriefInput } from '@/domain/brief';
import { canDecidePlan, canEditBrief, personById } from '@/domain/permissions';
import { formatDateTime, formatEur } from '@/domain/format';
import { useT } from '@/i18n';
import { approvePlan, bumpAiBriefCount, recordAiDraft, rejectPlan, saveBrief, useCurrentUser } from '@/state/workspace';
import type { Scenario, ScenarioAnalysis } from '@/domain/types';

function Weeks({ weeks, tone }: { weeks: number[]; tone: 'bad' | 'good' }) {
  const { t } = useT();
  if (weeks.length === 0) return <Pill tone="good">{t('common.none')}</Pill>;
  return <span className="flex flex-wrap gap-1">{weeks.map((w) => <Pill key={w} tone={tone}>{t('common.wk', { week: w })}</Pill>)}</span>;
}

function BriefSection({ scenario, analysis }: { scenario: Scenario; analysis: ScenarioAnalysis }) {
  const { t, lang, scenarioName } = useT();
  const user = useCurrentUser();
  const m = useDraftTreasuryBrief();
  const [draft, setDraft] = useState<string | null>(null);
  const [aiDrafted, setAiDrafted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const check = canEditBrief(user, scenario);
  const plan = scenario.plan;

  const run = () => {
    setError(null);
    m.mutate(
      { data: buildBriefInput(scenario, analysis, lang, scenarioName(scenario)) },
      {
        onSuccess: (res) => {
          setDraft(res.brief);
          setAiDrafted(true);
          recordAiDraft(scenario.id, res.model);
          bumpAiBriefCount();
          report({ ok: true }, 'brief.draftedOk');
        },
        onError: (err) => {
          const e = err as { data?: { error?: string } | null; message?: string };
          setError(e.data?.error ?? e.message ?? 'Error');
        },
      },
    );
  };

  return (
    <div className="border-t border-border px-4 py-3" data-testid="section-brief">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="label-caps">{t('brief.title')}</span>
        <div className="flex gap-1.5">
          {plan?.brief && draft === null && !m.isPending && (
            <Gate check={check}>
              <Button size="sm" variant="ghost" disabled={!check.allowed} onClick={() => { setDraft(plan.brief ?? ''); setAiDrafted(!!plan.briefAiDrafted); }} data-testid="button-edit-brief">{t('brief.edit')}</Button>
            </Gate>
          )}
          <Gate check={check}>
            <Button size="sm" variant="secondary" disabled={!check.allowed || m.isPending} onClick={run} data-testid="button-draft-brief">
              {m.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-[hsl(36_70%_35%)]" />}
              {plan?.brief || draft ? t('brief.redraft') : t('brief.draft')}
            </Button>
          </Gate>
        </div>
      </div>

      {m.isPending && (
        <div className="rounded-md border border-accent/50 bg-accent/10 px-3 py-3" data-testid="status-brief-running">
          <div className="flex items-center gap-2 text-[12.5px] font-medium text-primary"><Loader2 className="h-3.5 w-3.5 animate-spin" />{t('brief.running')}</div>
          <div className="mt-1 text-[11.5px] text-muted-foreground">{t('brief.runningSub', { lang: t(`lang.${lang}`) })}</div>
          <div className="mt-2 space-y-1.5">
            {[92, 80, 86, 60].map((w, i) => <div key={i} className="h-2 animate-pulse rounded bg-primary/10" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />)}
          </div>
        </div>
      )}

      {error && !m.isPending && (
        <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5" data-testid="status-brief-error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div className="flex-1">
            <div className="text-[12.5px] font-medium text-destructive">{t('brief.failed')}</div>
            <div className="mt-0.5 text-[11.5px] text-foreground/80">{error}</div>
          </div>
          <Button size="sm" variant="outline" onClick={run} data-testid="button-retry-brief">{t('common.retry')}</Button>
        </div>
      )}

      {draft !== null && !m.isPending && (
        <div className="rise space-y-2">
          <div className="text-[11px] text-muted-foreground">{t('brief.editHint')}</div>
          <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={12} className="bg-card text-[12.5px] leading-relaxed" data-testid="textarea-brief" />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)} data-testid="button-discard-brief">{t('brief.discard')}</Button>
            <Button size="sm" disabled={!draft.trim()} onClick={() => { if (report(saveBrief(scenario.id, draft, aiDrafted), 'brief.savedOk')) setDraft(null); }} data-testid="button-save-brief">{t('brief.save')}</Button>
          </div>
        </div>
      )}

      {draft === null && !m.isPending && (plan?.brief ? (
        <div className="rounded-md border border-border bg-secondary/40 px-3 py-2.5" data-testid="text-saved-brief">
          <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            {plan.briefAiDrafted ? <Pill tone="warn"><Sparkles className="h-2.5 w-2.5" />{t('brief.aiAssisted')}</Pill> : <Pill>{t('brief.manual')}</Pill>}
            {plan.briefUpdatedBy && plan.briefUpdatedAt && <span>{t('brief.savedBy', { name: personById(plan.briefUpdatedBy).name, date: formatDateTime(plan.briefUpdatedAt, lang) })}</span>}
          </div>
          <p className="max-h-[220px] overflow-y-auto whitespace-pre-wrap text-[12.5px] leading-relaxed">{plan.brief}</p>
        </div>
      ) : (
        !error && <div className="rounded-md border border-dashed border-border px-3 py-4 text-center text-[12px] text-muted-foreground">{t('brief.none')}</div>
      ))}
    </div>
  );
}

export function ReviewPanel({ scenario, analysis }: { scenario: Scenario; analysis: ScenarioAnalysis }) {
  const { t, lang, action, scenarioName } = useT();
  const user = useCurrentUser();
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');

  if (scenario.kind !== 'saved') {
    return (
      <Panel title={t('planner.review')}>
        <div className="py-6 text-center text-[12.5px] text-muted-foreground">{t('planner.reviewPreset')}</div>
      </Panel>
    );
  }
  const plan = scenario.plan ?? { status: 'draft' as const };
  const decide = canDecidePlan(user, scenario);
  const sod = decide.reasons.find((r) => r.code === 'sodCreator' || r.code === 'sodLastEditor');
  const row = (label: string, value: ReactNode, testId?: string) => (
    <div className="grid grid-cols-[150px_1fr] items-start gap-2 py-1 text-[12.5px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0" data-testid={testId}>{value}</span>
    </div>
  );

  return (
    <Panel title={<span className="flex items-center gap-2">{t('planner.review')} · <span className="truncate font-normal text-foreground">{scenarioName(scenario)}</span></span>} action={<StatusBadge status={plan.status} />} bodyClass="p-0">
      <div className="px-4 py-3">
        {row(t('planner.author'), `${personById(scenario.createdBy).name} · ${formatDateTime(scenario.createdAt, lang)}`, 'text-author')}
        {row(t('planner.lastEditor'), `${personById(scenario.lastEditedBy).name} · ${formatDateTime(scenario.lastEditedAt, lang)}`, 'text-last-editor')}
        {row(t('planner.breachPre'), <Weeks weeks={analysis.preMitigation.breachWeeks} tone="bad" />)}
        {row(t('planner.breachPost'), <Weeks weeks={analysis.breachWeeks} tone="bad" />)}
        {row(t('planner.financing'), <span className="num font-semibold text-primary" data-testid="text-financing-cost">{formatEur(analysis.financingCostEur, lang)}</span>)}
        {row(t('planner.status'), <StatusBadge status={plan.status} />)}
        <div className="mt-2">
          <div className="label-caps mb-1">{t('planner.actions')}</div>
          {analysis.actions.length === 0 ? <div className="text-[12px] text-muted-foreground">{t('planner.noActions')}</div> : (
            <ul className="space-y-1">{analysis.actions.map((a, i) => <li key={i} className="flex gap-2 text-[12.5px] leading-snug"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{action(a)}</li>)}</ul>
          )}
        </div>
        {(plan.submissionNote || plan.submissionNoteKey) && (
          <div className="mt-3 rounded border-l-2 border-primary/40 bg-secondary/50 px-3 py-2 text-[12px]">
            <div className="label-caps mb-0.5">{t('planner.submissionNote')}{plan.submittedBy && ` · ${personById(plan.submittedBy).name}`}</div>
            {plan.submissionNoteKey ? t(plan.submissionNoteKey) : plan.submissionNote}
          </div>
        )}
        {(plan.decisionNote || plan.decisionNoteKey) && (
          <div className={`mt-2 rounded border-l-2 px-3 py-2 text-[12px] ${plan.status === 'rejected' ? 'border-destructive bg-destructive/5' : 'border-[hsl(var(--positive))] bg-[hsl(160_40%_95%)]'}`}>
            <div className="label-caps mb-0.5">{t('planner.decisionNote')}{plan.decidedBy && ` · ${personById(plan.decidedBy).name}`}{plan.decidedAt && ` · ${formatDateTime(plan.decidedAt, lang)}`}</div>
            {plan.decisionNoteKey ? t(plan.decisionNoteKey) : plan.decisionNote}
          </div>
        )}
      </div>

      {sod && (
        <div className="mx-4 mb-3 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5" data-testid="callout-sod">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div>
            <div className="text-[12.5px] font-semibold text-destructive">{t('planner.sodTitle')}</div>
            <div className="text-[12px] text-foreground/85">{sod.code === 'sodCreator' ? t('planner.sodCreator') : t('planner.sodLastEditor')}</div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
        <Gate check={decide}>
          <Button size="sm" disabled={!decide.allowed} onClick={() => { setNote(''); setApproveOpen(true); }} className="bg-[hsl(var(--positive))] text-white" data-testid="button-approve"><CheckCircle2 className="h-3.5 w-3.5" />{t('planner.approve')}</Button>
        </Gate>
        <Gate check={decide}>
          <Button size="sm" variant="outline" disabled={!decide.allowed} onClick={() => { setReason(''); setRejectOpen(true); }} className="text-destructive" data-testid="button-reject"><XCircle className="h-3.5 w-3.5" />{t('planner.reject')}</Button>
        </Gate>
      </div>

      <BriefSection scenario={scenario} analysis={analysis} />

      <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('planner.approveTitle')}</AlertDialogTitle>
            <AlertDialogDescription className="text-foreground/85">{t('planner.approveBody')}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5">
            <Label className="text-[12px]">{t('planner.approveNote')} ({t('common.optional')})</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} data-testid="textarea-approve-note" />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => report(approvePlan(scenario.id, note), 'planner.approvedOk')} data-testid="button-approve-confirm">{t('planner.approve')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('planner.rejectTitle')}</DialogTitle>
            <DialogDescription>{t('planner.rejectBody')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label className="text-[12px]">{t('planner.rejectReason')} *</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} required data-testid="textarea-reject-reason" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejectOpen(false)}>{t('common.cancel')}</Button>
            <Button variant="destructive" disabled={!reason.trim()} onClick={() => { if (report(rejectPlan(scenario.id, reason), 'planner.rejectedOk')) setRejectOpen(false); }} data-testid="button-reject-confirm">{t('planner.reject')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
