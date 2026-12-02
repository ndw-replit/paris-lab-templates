import { useState } from 'react';
import { AlertTriangle, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { useDraftRiskNote } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Gate } from '@/components/bits';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/i18n/language';
import type { TKey } from '@/i18n/translations';
import { deny, denyCreate, draftPermFor, planTypeFor } from '@/lib/permissions';
import { SNAPSHOT_LABEL, evidenceTickets, queueOf, scenario } from '@/lib/sla';
import { cn } from '@/lib/utils';
import { ownerOptions, useClocks, useStore } from '@/store/store';
import { useUi } from '@/store/ui';
import type { ActionPlan, QueueName } from '@/types';

const QUEUES: QueueName[] = ['Emergency', 'Heating', 'Electrical', 'Billing', 'Bookings'];

interface Props {
  queue?: QueueName;
  lockQueue?: boolean;
  plan?: ActionPlan;
  onDone?: (id: string) => void;
  compact?: boolean;
}

export function PlanForm({ queue: initialQueue = 'Emergency', lockQueue, plan, onDone, compact }: Props) {
  const { t, lang } = useLanguage();
  const store = useStore();
  const { me, state, queues, technicians } = store;
  const clocks = useClocks();
  const { toast } = useToast();
  const { openPlan } = useUi();
  const ai = useDraftRiskNote();

  const planType = plan?.planType ?? planTypeFor(me.role) ?? 'queue_action';
  const [queue, setQueue] = useState<QueueName>(plan?.queue ?? initialQueue);
  const [title, setTitle] = useState(plan?.title ?? '');
  const [actionText, setActionText] = useState(plan?.actionText ?? '');
  const [riskNote, setRiskNote] = useState(plan?.riskNote ?? '');
  const [owner, setOwner] = useState(plan?.owner ?? '');
  const [due, setDue] = useState(plan?.due ?? '2026-11-27T14:00');
  const [technician, setTechnician] = useState(plan?.cover.technician ?? state.planner.technician);
  const [capacity, setCapacity] = useState(plan?.cover.capacity ?? state.planner.capacity);
  const [aiDrafted, setAiDrafted] = useState(!!plan?.aiDrafted);
  const [model, setModel] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<'title' | 'actionText' | 'owner' | 'due', TKey>>>({});
  const [aiError, setAiError] = useState<string | null>(null);

  const saveDeny = plan ? deny(me.role, draftPermFor(plan.planType)) : denyCreate(me.role);
  const aiDeny = deny(me.role, 'ai_draft');
  const sc = scenario(state.tickets, state.planner);
  const queueTickets = evidenceTickets(clocks, queue);

  const runAi = () => {
    if (aiDeny) return;
    setAiError(null);
    const f = queueOf(queues, queue);
    ai.mutate(
      {
        data: {
          language: lang,
          snapshotLabel: SNAPSHOT_LABEL,
          facts: { queue, responseSlaHours: f.responseSla, avgResponseHours: f.avgResponse, resolutionSlaHours: f.resolutionSla, avgResolutionHours: f.avgResolution },
          tickets: queueTickets,
          scenario: { storm: state.planner.storm, demand: sc.demand, capacity: state.planner.capacity, uncovered: sc.uncovered, onCallTechnician: state.planner.technician },
        },
      },
      {
        onSuccess: (draft) => {
          setRiskNote(draft.summary);
          setActionText(draft.suggestedAction);
          setModel(draft.model);
          setAiDrafted(true);
          store.logAiDraft(queue);
          toast({ title: t('toast.aiDone'), description: t('toast.aiDoneBody') });
        },
        onError: (err) => {
          const data = (err as { data?: { error?: string } | null }).data;
          setAiError(data?.error || (err as Error).message || t('ai.error'));
        },
      },
    );
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!title.trim()) e.title = 'val.titleRequired';
    if (!actionText.trim()) e.actionText = 'val.actionRequired';
    if (!owner) e.owner = 'val.ownerRequired';
    if (!due) e.due = 'val.dueRequired';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = (submit: boolean) => {
    if (saveDeny || !validate()) return;
    const input = { queue, title: title.trim(), actionText: actionText.trim(), riskNote: riskNote.trim(), owner, due, planType, technician, capacity, aiDrafted };
    if (plan) {
      store.updatePlan(plan.id, input);
      if (submit) store.submitPlan(plan.id);
      toast({ title: t(submit ? 'toast.planSubmitted' : 'toast.planUpdated', { id: plan.id }) });
      onDone?.(plan.id);
    } else {
      const id = store.createPlan(input, submit);
      toast({
        title: t(submit ? 'toast.planSubmitted' : 'toast.planCreated', { id }),
        description: (
          <button type="button" className="mt-1 text-xs font-semibold underline underline-offset-2" onClick={() => openPlan(id)}>
            {t('toast.openPlan')}
          </button>
        ) as unknown as string,
      });
      onDone?.(id);
    }
  };

  const err = (k: keyof typeof errors) =>
    errors[k] ? <p className="mt-1 text-[11px] font-medium text-[hsl(var(--risk-breached))]">{t(errors[k]!)}</p> : null;
  const fieldCls = 'text-[13px]';

  return (
    <div className={cn('space-y-4', compact && 'space-y-3')} data-testid="form-plan">
      {/* AI block */}
      <div className="rounded-md border border-dashed border-primary/25 bg-primary/[0.03] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="max-w-md text-[11.5px] text-muted-foreground">{t('ai.intro')}</p>
          <Gate reason={aiDeny}>
            <Button size="sm" variant="outline" onClick={runAi} disabled={ai.isPending || !!aiDeny} data-testid="button-draft-risk-note" className="bg-card">
              {ai.isPending ? <Loader2 className="animate-spin" /> : <Sparkles className="text-[hsl(var(--accent-foreground))]" />}
              {ai.isPending ? t('ai.drafting') : aiDrafted ? t('ai.redraft') : t('ai.button')}
            </Button>
          </Gate>
        </div>
        <p className="mt-2 text-[10.5px] text-muted-foreground/80 tabular">
          {t('ai.context', { queue, n: queueTickets.length, storm: state.planner.storm ? t('common.yes') : t('common.no'), cap: state.planner.capacity })}
        </p>
        {ai.isPending && (
          <div className="mt-3 space-y-1.5">
            {[92, 78, 85].map((w, i) => (
              <div key={i} className="h-2.5 animate-pulse rounded bg-primary/10" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />
            ))}
          </div>
        )}
        {aiError && !ai.isPending && (
          <div className="fade-up mt-3 flex items-start justify-between gap-3 rounded border border-[hsl(var(--risk-breached)/0.3)] bg-[hsl(var(--risk-breached)/0.06)] p-2.5" data-testid="text-ai-error">
            <div className="flex gap-2 text-[12px]">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[hsl(var(--risk-breached))]" />
              <div>
                <div className="font-semibold text-[hsl(var(--risk-breached))]">{t('ai.error')}</div>
                <div className="text-muted-foreground">{aiError}</div>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={runAi} data-testid="button-ai-retry"><RotateCcw />{t('common.retry')}</Button>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label className="text-xs">{t('form.title')}</Label>
          <Input className={cn('mt-1', fieldCls)} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('form.titleHint')} data-testid="input-plan-title" />
          {err('title')}
        </div>
        <div>
          <Label className="text-xs">{t('form.queue')}</Label>
          <Select value={queue} onValueChange={(v) => setQueue(v as QueueName)} disabled={lockQueue || !!plan}>
            <SelectTrigger className={cn('mt-1', fieldCls)} data-testid="select-plan-queue"><SelectValue /></SelectTrigger>
            <SelectContent>{QUEUES.map((q) => <SelectItem key={q} value={q}>{q}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">{t('form.type')}</Label>
          <div className="mt-1 flex h-9 items-center rounded-md border bg-muted/50 px-3 text-[13px] text-muted-foreground">{t(`planType.${planType}` as TKey)}</div>
        </div>
      </div>

      {aiDrafted && (
        <div className="fade-up flex items-center gap-2 text-[11px] font-semibold text-[hsl(var(--accent-foreground))]">
          <span className="inline-flex items-center gap-1 rounded bg-[hsl(var(--accent)/0.35)] px-1.5 py-0.5"><Sparkles className="size-3" />{t('ai.label')}</span>
          {model && <span className="font-normal text-muted-foreground">{t('ai.model', { model })}</span>}
        </div>
      )}
      <div>
        <Label className="text-xs">{t('form.riskNote')}</Label>
        <Textarea className={cn('mt-1 min-h-[76px]', fieldCls, aiDrafted && 'border-[hsl(var(--accent))] bg-[hsl(var(--accent)/0.06)]')} value={riskNote} onChange={(e) => setRiskNote(e.target.value)} placeholder={t('form.riskHint')} data-testid="input-plan-risk-note" />
      </div>
      <div>
        <Label className="text-xs">{t('form.action')}</Label>
        <Textarea className={cn('mt-1 min-h-[76px]', fieldCls, aiDrafted && 'border-[hsl(var(--accent))] bg-[hsl(var(--accent)/0.06)]')} value={actionText} onChange={(e) => setActionText(e.target.value)} placeholder={t('form.actionHint')} data-testid="input-plan-action" />
        {err('actionText')}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label className="text-xs">{t('form.owner')}</Label>
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className={cn('mt-1', fieldCls)} data-testid="select-plan-owner"><SelectValue placeholder={t('form.ownerHint')} /></SelectTrigger>
            <SelectContent>{ownerOptions().map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
          </Select>
          {err('owner')}
        </div>
        <div>
          <Label className="text-xs">{t('form.due')}</Label>
          <Input type="datetime-local" className={cn('mt-1 tabular', fieldCls)} value={due} onChange={(e) => setDue(e.target.value)} data-testid="input-plan-due" />
          {err('due')}
        </div>
        <div>
          <Label className="text-xs">{t('form.technician')}</Label>
          <Select value={technician} onValueChange={setTechnician}>
            <SelectTrigger className={cn('mt-1', fieldCls)} data-testid="select-plan-technician"><SelectValue /></SelectTrigger>
            <SelectContent>{technicians.map((x) => <SelectItem key={x.name} value={x.name}>{x.name} · {x.site}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">{t('form.capacity')}</Label>
          <Select value={String(capacity)} onValueChange={(v) => setCapacity(Number(v))}>
            <SelectTrigger className={cn('mt-1 tabular', fieldCls)} data-testid="select-plan-capacity"><SelectValue /></SelectTrigger>
            <SelectContent>{Array.from({ length: 9 }, (_, i) => <SelectItem key={i} value={String(i)}>{i}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-md bg-muted/50 px-3 py-2 text-[11.5px] text-muted-foreground tabular">
        <span className="font-semibold text-foreground">{t('form.assumptions')}: </span>
        {t('ap.storm')} {state.planner.storm ? t('common.yes') : t('common.no')} · {t('ap.demand')} {sc.demand} · {t('ap.capacity')} {state.planner.capacity} · {t('ap.uncovered')} {sc.uncovered}
      </div>
      {plan?.status === 'rejected' && <p className="text-[11.5px] text-muted-foreground">{t('form.editRejected')}</p>}

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <Gate reason={saveDeny}>
          <Button variant="outline" onClick={() => save(false)} disabled={!!saveDeny} data-testid="button-save-draft">
            {plan ? t('form.saveChanges') : t('form.saveDraft')}
          </Button>
        </Gate>
        <Gate reason={saveDeny}>
          <Button onClick={() => save(true)} disabled={!!saveDeny} data-testid="button-save-submit">{t('form.saveSubmit')}</Button>
        </Gate>
      </div>
    </div>
  );
}
