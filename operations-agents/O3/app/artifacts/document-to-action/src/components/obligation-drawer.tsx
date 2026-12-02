import { useState } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { Sparkles, Lock, ArrowUpRight, Save, Quote, AlertTriangle, History as HistoryIcon } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useT } from '@/i18n/translations';
import { useWorkspace, type DrawerTab, type ObligationPatch } from '@/store/workspace';
import { can } from '@/lib/permissions';
import { defaultReminder } from '@/lib/obligations';
import { PEOPLE, personName, type Obligation, type Risk, type ScheduleType } from '@/data/seed';
import { AiBadge, ApprovalBadge, ExecBadge, PermButton, RiskBadge, ScheduleCell } from '@/components/common';
import { ApprovalActions, ExecutionPanel, RenewalNoticeCard } from '@/components/workflow';
import { cn } from '@/lib/utils';

export function ObligationDrawer() {
  const ws = useWorkspace();
  const o = ws.obligations.find((x) => x.id === ws.drawer.id);
  return (
    <Sheet open={!!ws.drawer.id && !!o} onOpenChange={(v) => !v && ws.closeDrawer()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[700px]" data-testid="drawer-obligation">
        {o && <DrawerBody key={o.id} o={o} />}
      </SheetContent>
    </Sheet>
  );
}

function DrawerBody({ o }: { o: Obligation }) {
  const ws = useWorkspace();
  const { t } = useT();
  const c = ws.contracts.find((x) => x.id === o.contractId);
  return (
    <>
      <div className="border-b bg-card px-6 pb-4 pt-5">
        <div className="flex items-center gap-2 pr-8 text-[11.5px] text-muted-foreground">
          <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary-foreground">{o.clauseRef}</span>
          <span className="truncate">{c?.counterparty}</span>
        </div>
        <SheetTitle className="mt-2 text-[18px] font-semibold tracking-[-0.01em]" data-testid="text-drawer-title">{o.title}</SheetTitle>
        <SheetDescription className="mt-1 text-[13px] text-muted-foreground">{o.task}</SheetDescription>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {o.needsReview && <AiBadge />}
          <ApprovalBadge status={o.status} />
          {o.status === 'approved' && <ExecBadge status={o.execution} />}
          <RiskBadge risk={o.risk} />
        </div>
      </div>
      <Tabs value={ws.drawer.tab} onValueChange={(v) => ws.setDrawerTab(v as DrawerTab)} className="flex min-h-0 flex-1 flex-col">
        <TabsList className="mx-6 mt-3 grid w-auto grid-cols-3" data-testid="tabs-drawer">
          <TabsTrigger value="source" data-testid="tab-source">{t('drawer.source')}</TabsTrigger>
          <TabsTrigger value="obligation" data-testid="tab-obligation">
            {t('drawer.obligation')}
            {o.needsReview && <span className="ml-1.5 h-1.5 w-1.5 rounded-full bg-accent" />}
          </TabsTrigger>
          <TabsTrigger value="review" data-testid="tab-review">{t('drawer.review')}</TabsTrigger>
        </TabsList>
        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-6 py-4">
          <TabsContent value="source" className="mt-0">
            <SourceTab o={o} />
          </TabsContent>
          <TabsContent value="obligation" className="mt-0">
            <ObligationForm o={o} />
          </TabsContent>
          <TabsContent value="review" className="mt-0">
            <ReviewTab o={o} />
          </TabsContent>
        </div>
      </Tabs>
    </>
  );
}

function SourceTab({ o }: { o: Obligation }) {
  const ws = useWorkspace();
  const { t, date } = useT();
  const c = ws.contracts.find((x) => x.id === o.contractId);
  const clause = c?.clauses.find((x) => x.ref === o.clauseRef);
  if (!c) return null;
  return (
    <div className="space-y-4">
      <div>
        <div className="eyebrow mb-2">{t('drawer.exactText')}</div>
        <figure className="relative rounded-lg border-l-[3px] border-accent bg-card p-4 shadow-sm" data-testid="text-source-clause">
          <Quote className="absolute right-3 top-3 h-4 w-4 text-accent" />
          <p className="font-serif text-[14.5px] leading-relaxed text-foreground">
            <span className="mr-1.5 font-sans font-semibold text-primary">{clause?.ref} {clause?.heading}:</span>
            {clause?.text}
          </p>
        </figure>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border bg-card p-4 text-[12.5px]">
        <div className="col-span-2">
          <dt className="eyebrow">{t('field.contract')}</dt>
          <dd className="mt-0.5 font-medium">{c.title}</dd>
        </div>
        <div>
          <dt className="eyebrow">{t('field.counterparty')}</dt>
          <dd className="mt-0.5">{c.counterparty}</dd>
        </div>
        <div>
          <dt className="eyebrow">{t('field.term')}</dt>
          <dd className="mt-0.5 num">{date(c.keyTerms.termStart)} – {date(c.keyTerms.termEnd)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="eyebrow">{t('field.file')}</dt>
          <dd className="mt-0.5 font-mono text-[11.5px] text-muted-foreground">{c.file}</dd>
        </div>
      </dl>
      <Link href={`/documents/${c.id}?clause=${o.clauseRef}`} onClick={() => ws.closeDrawer()} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary hover:underline" data-testid="link-view-in-reader">
        {t('common.viewInReader')}
        <ArrowUpRight className="h-3.5 w-3.5" />
      </Link>
      {c.renewalNotice && c.renewalNotice.clauseRef === o.clauseRef && <RenewalNoticeCard contract={c} compact />}
    </div>
  );
}

type FormState = {
  title: string;
  task: string;
  ownerId: string;
  scheduleType: ScheduleType;
  dueDate: string;
  recurrence: string;
  nextOccurrence: string;
  reminderDate: string;
  penalty: string;
  risk: Risk;
};

function ObligationForm({ o }: { o: Obligation }) {
  const ws = useWorkspace();
  const { t, tv } = useT();
  const { toast } = useToast();
  const perm = can(ws.role, 'editObligation', o);
  const ro = !perm.allowed;
  const initial: FormState = {
    title: o.title,
    task: o.task,
    ownerId: o.ownerId,
    scheduleType: o.scheduleType,
    dueDate: o.dueDate ?? '',
    recurrence: tv(o.recurrence),
    nextOccurrence: o.nextOccurrence ?? '',
    reminderDate: o.reminderDate ?? '',
    penalty: o.penalty ?? '',
    risk: o.risk,
  };
  const [f, setF] = useState<FormState>(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));

  const setDate = (k: 'dueDate' | 'nextOccurrence', v: string) =>
    setF((s) => {
      const prevDefault = defaultReminder(s[k] || null) ?? '';
      const keepAuto = !s.reminderDate || s.reminderDate === prevDefault;
      return { ...s, [k]: v, reminderDate: keepAuto ? defaultReminder(v || null) ?? '' : s.reminderDate };
    });

  const anchor = f.scheduleType === 'one_off' ? f.dueDate : f.scheduleType === 'recurring' ? f.nextOccurrence : '';

  const save = () => {
    const errs: string[] = [];
    if (!f.task.trim()) errs.push(t('drawer.errTask'));
    if (f.scheduleType === 'one_off' && !f.dueDate) errs.push(t('drawer.errDue'));
    if (f.scheduleType !== 'one_off' && !f.recurrence.trim()) errs.push(t('drawer.errRecurrence'));
    if (f.scheduleType !== 'continuous' && f.reminderDate && anchor && f.reminderDate >= anchor) errs.push(t('drawer.errReminder'));
    setErrors(errs);
    if (errs.length) return;
    const recurrence = f.scheduleType === 'one_off' ? null : f.recurrence.trim() === tv(o.recurrence) ? o.recurrence : f.recurrence.trim();
    const patch: ObligationPatch = {
      title: f.title.trim() || o.title,
      task: f.task.trim(),
      ownerId: f.ownerId,
      scheduleType: f.scheduleType,
      dueDate: f.scheduleType === 'one_off' ? f.dueDate : null,
      recurrence,
      nextOccurrence: f.scheduleType === 'recurring' ? f.nextOccurrence || null : null,
      reminderDate: f.scheduleType === 'continuous' ? null : f.reminderDate || null,
      penalty: f.penalty.trim() || null,
      risk: f.risk,
    };
    const changed = JSON.stringify(initial) !== JSON.stringify(f);
    ws.saveObligation(o.id, patch);
    if (!changed && !o.needsReview && o.status !== 'rejected') {
      toast({ title: t('drawer.noChanges') });
      return;
    }
    toast({ title: t('drawer.saved'), description: t('drawer.savedBody') });
  };

  const fieldCls = 'space-y-1.5';
  return (
    <div className="space-y-4">
      {o.needsReview && (
        <div className="flex gap-2.5 rounded-md border border-accent/70 bg-accent/15 p-3 text-[12.5px]" data-testid="banner-ai-review">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent-foreground" />
          <div>
            <div className="font-medium">{t('drawer.aiReviewBanner')}</div>
            {o.riskReason && <div className="mt-1 text-muted-foreground">{t('field.riskReason')}: {o.riskReason}</div>}
          </div>
        </div>
      )}
      {(o.status === 'approved' || o.status === 'submitted') && (
        <div className="flex items-center gap-2 rounded-md border bg-muted/60 p-2.5 text-[12.5px] text-muted-foreground" data-testid="banner-locked">
          <Lock className="h-3.5 w-3.5" />
          {t('drawer.lockedBanner', { status: t(`status.${o.status}`).toLowerCase() })}
        </div>
      )}
      {o.status === 'rejected' && o.rejectionReason && (
        <div className="flex gap-2 rounded-md border border-[hsl(var(--danger)/0.3)] bg-[hsl(var(--danger-soft))] p-3 text-[12.5px]" data-testid="banner-rejected">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--danger))]" />
          {t('drawer.rejectedBecause', { reason: o.rejectionReason })}
        </div>
      )}
      <fieldset disabled={ro} className="space-y-4 disabled:opacity-90">
        <div className={fieldCls}>
          <Label htmlFor="f-title">{t('field.title')}</Label>
          <Input id="f-title" value={f.title} onChange={(e) => set('title', e.target.value)} data-testid="input-title" />
        </div>
        <div className={fieldCls}>
          <Label htmlFor="f-task">{t('field.task')}</Label>
          <Textarea id="f-task" rows={3} value={f.task} onChange={(e) => set('task', e.target.value)} data-testid="input-task" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className={fieldCls}>
            <Label>{t('field.owner')}</Label>
            <Select value={f.ownerId} onValueChange={(v) => set('ownerId', v)} disabled={ro}>
              <SelectTrigger data-testid="select-owner"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PEOPLE.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className={fieldCls}>
            <Label>{t('field.scheduleType')}</Label>
            <Select value={f.scheduleType} onValueChange={(v) => set('scheduleType', v as ScheduleType)} disabled={ro}>
              <SelectTrigger data-testid="select-schedule-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(['one_off', 'recurring', 'continuous'] as ScheduleType[]).map((s) => (
                  <SelectItem key={s} value={s}>{t(`sched.${s}`)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="rounded-lg border bg-muted/30 p-3">
          {f.scheduleType === 'one_off' && (
            <div className="grid grid-cols-2 gap-3">
              <div className={fieldCls}>
                <Label htmlFor="f-due">{t('field.dueDate')}</Label>
                <Input id="f-due" type="date" value={f.dueDate} onChange={(e) => setDate('dueDate', e.target.value)} data-testid="input-due-date" />
              </div>
              <ReminderField f={f} set={set} anchor={anchor} ro={ro} />
            </div>
          )}
          {f.scheduleType === 'recurring' && (
            <div className="space-y-3">
              <div className={fieldCls}>
                <Label htmlFor="f-rec">{t('field.recurrence')}</Label>
                <Input id="f-rec" value={f.recurrence} onChange={(e) => set('recurrence', e.target.value)} data-testid="input-recurrence" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className={fieldCls}>
                  <Label htmlFor="f-next">{t('field.nextOccurrence')}</Label>
                  <Input id="f-next" type="date" value={f.nextOccurrence} onChange={(e) => setDate('nextOccurrence', e.target.value)} data-testid="input-next-occurrence" />
                </div>
                <ReminderField f={f} set={set} anchor={anchor} ro={ro} />
              </div>
              {o.requiresConfirmation && <ScheduleCell o={o} compact />}
            </div>
          )}
          {f.scheduleType === 'continuous' && (
            <div className="space-y-2">
              <div className={fieldCls}>
                <Label htmlFor="f-rec">{t('field.recurrence')}</Label>
                <Input id="f-rec" value={f.recurrence} onChange={(e) => set('recurrence', e.target.value)} data-testid="input-recurrence" />
              </div>
              <p className="text-[11.5px] text-muted-foreground">{t('drawer.continuousHint')}</p>
            </div>
          )}
        </div>

        <div className={fieldCls}>
          <Label htmlFor="f-pen">{t('field.penalty')}</Label>
          <Input id="f-pen" value={f.penalty} onChange={(e) => set('penalty', e.target.value)} data-testid="input-penalty" />
        </div>
        <div className={fieldCls}>
          <Label>{t('field.risk')}</Label>
          <div className="flex gap-2">
            {(['high', 'medium', 'low'] as Risk[]).map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => set('risk', r)}
                className={cn('flex-1 rounded-md border px-3 py-2 text-left transition-colors', f.risk === r ? 'border-primary bg-secondary' : 'border-border hover:border-primary/40')}
                data-testid={`option-risk-${r}`}
              >
                <RiskBadge risk={r} />
              </button>
            ))}
          </div>
        </div>
      </fieldset>

      {errors.length > 0 && (
        <ul className="space-y-1 rounded-md border border-[hsl(var(--danger)/0.3)] bg-[hsl(var(--danger-soft))] p-3 text-[12px] text-[hsl(var(--danger))]" data-testid="form-errors">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}

      <div className="sticky bottom-0 -mx-6 flex items-center justify-between gap-2 border-t bg-background/95 px-6 py-3 backdrop-blur">
        <span className="text-[11.5px] text-muted-foreground">
          {t('field.lastEditedBy')}: {personName(o.lastEditedBy)}
        </span>
        <PermButton action="editObligation" record={o} size="sm" onClick={save} data-testid="button-save-draft">
          <Save className="h-3.5 w-3.5" />
          {t('drawer.saveDraft')}
        </PermButton>
      </div>
    </div>
  );
}

function ReminderField({ f, set, anchor, ro }: { f: FormState; set: <K extends keyof FormState>(k: K, v: FormState[K]) => void; anchor: string; ro: boolean }) {
  const { t } = useT();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label htmlFor="f-rem">{t('field.reminderDate')}</Label>
        {!ro && anchor && (
          <button type="button" className="text-[11px] font-medium text-primary hover:underline" onClick={() => set('reminderDate', defaultReminder(anchor) ?? '')} data-testid="button-reminder-default">
            {t('drawer.set14')}
          </button>
        )}
      </div>
      <Input id="f-rem" type="date" value={f.reminderDate} onChange={(e) => set('reminderDate', e.target.value)} data-testid="input-reminder-date" />
      <p className="text-[10.5px] text-muted-foreground">{t('drawer.reminderHint')}</p>
    </div>
  );
}

function ReviewTab({ o }: { o: Obligation }) {
  const ws = useWorkspace();
  const { t, tv, dateTime } = useT();
  const history = ws.audit.filter((a) => a.recordId === o.id).slice().reverse();
  return (
    <div className="space-y-5">
      <section className="rounded-lg border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="eyebrow">{t('drawer.approvalFlow')}</div>
          <StepTrack status={o.status} />
        </div>
        <div className="mb-3 grid grid-cols-2 gap-3 text-[12.5px]">
          <div>
            <div className="text-muted-foreground">{t('field.createdBy')}</div>
            <div className="font-medium">{personName(o.createdBy)}</div>
          </div>
          <div>
            <div className="text-muted-foreground">{t('field.lastEditedBy')}</div>
            <div className="font-medium">{personName(o.lastEditedBy)}</div>
          </div>
        </div>
        {o.status === 'rejected' && o.rejectionReason && (
          <div className="mb-3 rounded-md bg-[hsl(var(--danger-soft))] p-2.5 text-[12.5px] text-[hsl(var(--danger))]">{t('drawer.rejectedBecause', { reason: o.rejectionReason })}</div>
        )}
        <ApprovalActions o={o} />
      </section>

      <section className="rounded-lg border bg-card p-4">
        <div className="eyebrow mb-3">{t('drawer.executionFlow')}</div>
        <ExecutionPanel o={o} />
      </section>

      <section>
        <div className="eyebrow mb-2 flex items-center gap-1.5"><HistoryIcon className="h-3 w-3" />{t('drawer.history')}</div>
        {history.length === 0 ? (
          <p className="text-[12.5px] text-muted-foreground">{t('drawer.noHistory')}</p>
        ) : (
          <ol className="relative space-y-3 border-l border-border pl-4" data-testid="list-history">
            {history.map((h, i) => (
              <motion.li key={h.id} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="relative text-[12.5px]">
                <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary" />
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold">{t(`action.${h.action}`)}</span>
                  <span className="text-muted-foreground">{personName(h.actorId)} · {tv(`role.${h.role}`)}</span>
                </div>
                {h.field && (h.before || h.after) && (
                  <div className="mt-0.5 text-muted-foreground">
                    {tv(h.field)}: <span className="line-through decoration-muted-foreground/40">{tv(h.before) || '—'}</span> → <span className="text-foreground">{tv(h.after) || '—'}</span>
                  </div>
                )}
                {h.note && <div className="mt-0.5 italic text-muted-foreground">{h.note}</div>}
                <div className="num text-[11px] text-muted-foreground/80">{dateTime(h.ts)}</div>
              </motion.li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function StepTrack({ status }: { status: Obligation['status'] }) {
  const { t } = useT();
  const steps: Obligation['status'][] = ['draft', 'submitted', status === 'rejected' ? 'rejected' : 'approved'];
  const idx = status === 'draft' ? 0 : status === 'submitted' ? 1 : 2;
  return (
    <div className="flex items-center gap-1 text-[10.5px] font-semibold">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center gap-1">
          <span
            className={cn(
              'rounded-full px-2 py-0.5 transition-colors',
              i < idx && 'bg-secondary text-primary',
              i === idx && (s === 'rejected' ? 'bg-[hsl(var(--danger))] text-white' : s === 'approved' ? 'bg-[hsl(var(--ok))] text-white' : 'bg-primary text-primary-foreground'),
              i > idx && 'bg-muted text-muted-foreground',
            )}
          >
            {t(`status.${s}`)}
          </span>
          {i < steps.length - 1 && <span className="h-px w-3 bg-border" />}
        </div>
      ))}
    </div>
  );
}

