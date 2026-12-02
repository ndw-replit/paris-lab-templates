import { useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarCheck2,
  Check,
  CircleDashed,
  FileText,
  Lock,
  Mail,
  RefreshCw,
  Save,
  Scale,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useClassifyRequest } from '@workspace/api-client-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { REQUEST_TYPES, RULES, type OpsRequest, type PersonId, type RequestType } from '@/data/seed';
import { bookByDate, computeRoute, isBookingEligible, slaState, triggeredRules } from '@/domain/rules';
import { check } from '@/domain/permissions';
import { useWorkspace, personById } from '@/store/workspace';
import { useI18n } from '@/i18n/language';
import {
  ApprovalBadge,
  BookingBadge,
  GuardedButton,
  PersonChip,
  RouteBadge,
  SlaBadge,
  SodNotice,
  SourceBadge,
} from '@/components/kit';
import { BookDialog, RejectDialog } from '@/components/decision-dialogs';

const OWNER_OPTIONS: PersonId[] = ['camille', 'julien'];

export function RequestDrawer({ requestId, onClose }: { requestId: string | null; onClose: () => void }) {
  const { state } = useWorkspace();
  const { t } = useI18n();
  const found = requestId ? state.requests.find((r) => r.id === requestId) : undefined;
  const lastRef = useRef<OpsRequest | undefined>(undefined);
  if (found) lastRef.current = found;
  const r = found ?? lastRef.current;
  const [tab, setTab] = useState('request');

  return (
    <Sheet open={!!found} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-[660px]" data-testid="drawer-request">
        {r && (
          <>
            <SheetHeader className="space-y-2 border-b bg-card px-5 pb-3 pt-5 text-left">
              <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                <span className="font-mono text-[13px] font-semibold text-primary" data-testid="text-drawer-id">{r.id}</span>
                <span>·</span>
                <span>{r.site}</span>
                <span>·</span>
                <span>{t(`type.${r.type}`)}</span>
              </div>
              <SheetTitle className="pr-6 text-[17px] leading-snug">{r.subject}</SheetTitle>
              <SheetDescription asChild>
                <div className="grid grid-cols-4 gap-2 pt-1">
                  <StateCell label={t('state.source')}><SourceBadge status={r.sourceStatus} /></StateCell>
                  <StateCell label={t('state.route')}><RouteBadge route={computeRoute(r)} /></StateCell>
                  <StateCell label={t('state.approval')}><ApprovalBadge status={r.approval.status} /></StateCell>
                  <StateCell label={t('state.booking')}><BookingBadge state={r.booking.state} /></StateCell>
                </div>
              </SheetDescription>
            </SheetHeader>
            <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
              <TabsList className="h-10 w-full justify-start gap-1 rounded-none border-b bg-card px-4">
                {(['request', 'evidence', 'routing'] as const).map((k) => (
                  <TabsTrigger
                    key={k}
                    value={k}
                    className="relative h-10 rounded-none bg-transparent px-3 text-[13px] data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:origin-center after:scale-x-0 after:bg-accent after:transition-transform data-[state=active]:after:scale-x-100"
                    data-testid={`tab-drawer-${k}`}
                  >
                    {t(`drawer.tab.${k}`)}
                  </TabsTrigger>
                ))}
              </TabsList>
              <div className="min-h-0 flex-1 overflow-y-auto bg-background thin-scroll">
                <TabsContent value="request" className="m-0 space-y-4 p-5 rise">
                  <EmailCard r={r} />
                  <ClassificationForm key={`${r.id}-${r.type}-${r.amountEur}-${r.safetyRelated}-${r.owner}-${r.booking.state}`} r={r} />
                </TabsContent>
                <TabsContent value="evidence" className="m-0 p-5 rise">
                  <RuleEvidence r={r} />
                </TabsContent>
                <TabsContent value="routing" className="m-0 space-y-4 p-5 rise">
                  <RoutingPanel r={r} />
                </TabsContent>
              </div>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function StateCell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-md border border-border/80 bg-background px-2 py-1.5">
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function Panel({ title, icon, children, right, className }: { title: string; icon?: ReactNode; children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <section className={cn('card-surface', className)}>
      <div className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
        <h3 className="flex items-center gap-2 text-[12.5px] font-semibold text-foreground/85">
          {icon}
          {title}
        </h3>
        {right}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function EmailCard({ r }: { r: OpsRequest }) {
  const { t, fmt } = useI18n();
  return (
    <Panel title={t('drawer.email')} icon={<Mail className="h-4 w-4 text-primary" />} right={<span className="text-[11px] text-muted-foreground">{t('drawer.readOnly')}</span>}>
      <dl className="grid grid-cols-[90px_1fr] gap-x-3 gap-y-1 text-[12.5px]">
        <dt className="text-muted-foreground">{t('drawer.from')}</dt>
        <dd data-testid="text-requester">{r.requesterName} <span className="text-muted-foreground">&lt;{r.requesterEmail}&gt;</span></dd>
        <dt className="text-muted-foreground">{t('drawer.received')}</dt>
        <dd className="tabular">{fmt.dateShort(r.receivedAt)}, {fmt.time(r.receivedAt)}</dd>
        <dt className="text-muted-foreground">{t('drawer.subject')}</dt>
        <dd className="font-medium">{r.subject}</dd>
      </dl>
      <div className="mt-3 whitespace-pre-wrap rounded-md border-l-2 border-accent bg-muted/50 px-3.5 py-3 text-[13px] leading-relaxed text-foreground/85" data-testid="text-email-body">
        {r.body}
      </div>
    </Panel>
  );
}

function ClassificationForm({ r }: { r: OpsRequest }) {
  const { person, actions } = useWorkspace();
  const { t, fmt } = useI18n();
  const [type, setType] = useState<RequestType>(r.type);
  const [amount, setAmount] = useState(String(r.amountEur));
  const [safety, setSafety] = useState(r.safetyRelated);
  const [owner, setOwner] = useState<PersonId>(r.owner);
  const res = check(person, 'edit_classification', r);
  const amt = Number(amount);
  const valid = amount.trim() !== '' && Number.isFinite(amt) && amt >= 0;
  const dirty = type !== r.type || (valid && amt !== r.amountEur) || safety !== r.safetyRelated || owner !== r.owner;
  const oldRoute = computeRoute(r);
  const newRoute = computeRoute({ amountEur: valid ? amt : r.amountEur, safetyRelated: safety });
  const disabled = !res.allowed;

  const save = () => {
    actions.editRequest(r.id, { type, amountEur: amt, safetyRelated: safety, owner });
    toast({
      title: t('toast.saved.title', { id: r.id }),
      description: newRoute !== oldRoute ? t('toast.saved.routeChanged', { route: t(`route.${newRoute}`) }) : t('toast.saved.body'),
    });
  };

  return (
    <Panel
      title={t('drawer.classification')}
      icon={<Scale className="h-4 w-4 text-primary" />}
      right={r.booking.state === 'booked' ? <span className="flex items-center gap-1 text-[11px] text-muted-foreground"><Lock className="h-3 w-3" />{t('drawer.lockedBooked')}</span> : null}
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-[12px]">{t('field.type')}</Label>
          <Select value={type} onValueChange={(v) => setType(v as RequestType)} disabled={disabled}>
            <SelectTrigger className="h-9" data-testid="select-edit-type"><SelectValue /></SelectTrigger>
            <SelectContent>
              {REQUEST_TYPES.map((ty) => <SelectItem key={ty} value={ty}>{t(`type.${ty}`)}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-[12px]">{t('field.amount')}</Label>
          <div className="relative">
            <Input
              type="number"
              min={0}
              step={10}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={disabled}
              className="h-9 pr-8 tabular"
              data-testid="input-edit-amount"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground">€</span>
          </div>
          {!valid && <p className="text-[11px] text-destructive">{t('field.amountInvalid')}</p>}
        </div>
        <div className="space-y-1.5">
          <Label className="text-[12px]">{t('field.owner')}</Label>
          <Select value={owner} onValueChange={(v) => setOwner(v as PersonId)} disabled={disabled}>
            <SelectTrigger className="h-9" data-testid="select-edit-owner"><SelectValue /></SelectTrigger>
            <SelectContent>
              {OWNER_OPTIONS.map((id) => <SelectItem key={id} value={id}>{personById(id).name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-[12px]">{t('field.safety')}</Label>
          <label className={cn('flex h-9 items-center justify-between rounded-md border px-3', safety ? 'border-safety/40 bg-safety/5' : 'border-input bg-background')}>
            <span className={cn('flex items-center gap-1.5 text-[12.5px]', safety && 'font-medium text-safety')}>
              {safety && <ShieldAlert className="h-3.5 w-3.5" />}
              {safety ? t('field.safetyOn') : t('field.safetyOff')}
            </span>
            <Switch checked={safety} onCheckedChange={setSafety} disabled={disabled} data-testid="switch-edit-safety" />
          </label>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
        <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
          {t('drawer.routePreview')}
          <RouteBadge route={oldRoute} />
          {newRoute !== oldRoute && (
            <>
              <ArrowRight className="h-3.5 w-3.5" />
              <RouteBadge route={newRoute} className="pop" />
            </>
          )}
          {valid && <span className="tabular">· {fmt.eur(amt)}</span>}
        </div>
        <div className="flex gap-2">
          {dirty && !disabled && (
            <Button variant="ghost" size="sm" onClick={() => { setType(r.type); setAmount(String(r.amountEur)); setSafety(r.safetyRelated); setOwner(r.owner); }} data-testid="button-edit-discard">
              {t('common.discard')}
            </Button>
          )}
          <GuardedButton result={res} size="sm" onClick={save} disabled={!dirty || !valid} data-testid="button-edit-save">
            <Save />
            {t('common.save')}
          </GuardedButton>
        </div>
      </div>
      {dirty && r.approval.status !== 'not_required' && r.approval.status !== 'draft' && newRoute !== 'standard' && (
        <p className="mt-2 text-[11.5px] text-gold-ink">{t('drawer.editReturnsDraft')}</p>
      )}
    </Panel>
  );
}

function RuleEvidence({ r }: { r: OpsRequest }) {
  const { t, fmt } = useI18n();
  const rules = triggeredRules(r);
  const route = computeRoute(r);
  const valueHit = rules.includes('value');
  const safetyHit = rules.includes('safety');
  return (
    <div className="space-y-4">
      <div className="card-surface divide-y divide-border/70">
        <EvidenceRow
          hit={valueHit}
          title={t('evidence.amount.title')}
          detail={t('evidence.amount.detail', { amount: fmt.eur(r.amountEur), threshold: fmt.eur(RULES.approvalThresholdEur) })}
          verdict={valueHit ? t('evidence.amount.hit') : t('evidence.amount.miss')}
          testId="evidence-amount"
        />
        <EvidenceRow
          hit={safetyHit}
          title={t('evidence.safety.title')}
          detail={r.safetyRelated ? t('evidence.safety.on') : t('evidence.safety.off')}
          verdict={safetyHit ? t('evidence.safety.hit') : t('evidence.safety.miss')}
          testId="evidence-safety"
        />
        <div className="flex items-center justify-between gap-3 bg-muted/40 px-4 py-3">
          <div className="text-[12.5px] font-semibold">{t('evidence.result')}</div>
          <div className="flex items-center gap-2">
            <RouteBadge route={route} />
            <span className="text-[12px] text-muted-foreground">{route === 'standard' ? t('evidence.result.standard') : t('evidence.result.manager')}</span>
          </div>
        </div>
      </div>
      {valueHit && safetyHit && <p className="text-[12px] text-muted-foreground">{t('evidence.both')}</p>}
      <RulesText />
    </div>
  );
}

export function RulesText() {
  const { t, fmt } = useI18n();
  return (
    <div className="rounded-lg border border-dashed border-primary/25 bg-primary/[0.03] p-4">
      <div className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-primary">
        <Lock className="h-3.5 w-3.5" />
        {t('rules.title')}
      </div>
      <ol className="list-decimal space-y-1 pl-5 text-[12.5px] text-foreground/85">
        <li>{t('rules.value', { threshold: fmt.eur(RULES.approvalThresholdEur) })}</li>
        <li>{t('rules.safety')}</li>
        <li>{t('rules.standard', { days: RULES.standardBookingWorkingDays })}</li>
      </ol>
      <div className="mt-3 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
        <FileText className="h-3.5 w-3.5" />
        {t('rules.source')}: <span className="font-mono text-[11px] text-foreground/80" data-testid="text-rules-source">{RULES.sourceDocument}</span>
      </div>
    </div>
  );
}

function EvidenceRow({ hit, title, detail, verdict, testId }: { hit: boolean; title: string; detail: string; verdict: string; testId: string }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3" data-testid={testId}>
      <span className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full', hit ? 'bg-safety/12 text-safety' : 'bg-success/10 text-success')}>
        {hit ? <ShieldAlert className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-medium">{title}</div>
        <div className="text-[12.5px] text-muted-foreground tabular">{detail}</div>
      </div>
      <span className={cn('rounded px-1.5 py-0.5 text-[11px] font-semibold', hit ? 'bg-safety/10 text-safety' : 'bg-success/10 text-success')}>{verdict}</span>
    </div>
  );
}

function RoutingPanel({ r }: { r: OpsRequest }) {
  const route = computeRoute(r);
  return (
    <>
      {route === 'standard' ? <StandardRouting r={r} /> : <ExceptionRouting r={r} />}
      <AiClassifier key={r.id} r={r} />
    </>
  );
}

function StandardRouting({ r }: { r: OpsRequest }) {
  const { t } = useI18n();
  return (
    <Panel title={t('routing.title')} icon={<BookOpenCheck className="h-4 w-4 text-primary" />} right={<RouteBadge route="standard" />}>
      <div className="flex items-start gap-3 rounded-md bg-success/[0.07] px-3 py-2.5 text-[12.5px]">
        <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
        <div>
          <div className="font-medium text-success">{t('routing.noApproval')}</div>
          <div className="text-foreground/75">{t('routing.noApprovalBody')}</div>
        </div>
      </div>
      <BookingSection r={r} />
    </Panel>
  );
}

function BookingSection({ r }: { r: OpsRequest }) {
  const { person } = useWorkspace();
  const { t, fmt } = useI18n();
  const [open, setOpen] = useState(false);
  const res = check(person, 'book_request', r);
  if (r.booking.state === 'booked') {
    return (
      <div className="mt-3 flex items-center gap-3 rounded-md border border-primary/15 bg-primary/[0.04] px-3 py-2.5 text-[12.5px]" data-testid="text-booked-slot">
        <CalendarCheck2 className="h-4 w-4 text-primary" />
        <div>
          <div className="font-medium text-primary">{t('routing.bookedFor', { date: fmt.dateLong(r.booking.scheduledFor ?? '') })}</div>
          <div className="text-muted-foreground">
            {t('routing.bookedBy', { name: personById(r.booking.bookedBy ?? 'camille').name, time: fmt.dateTime(r.booking.bookedAt ?? '') })}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
      <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
        {t('col.bookBy')}: <span className="font-medium text-foreground tabular">{fmt.dateShort(bookByDate(r))}</span>
        {isBookingEligible(r) && <SlaBadge state={slaState(r)} />}
      </div>
      <GuardedButton result={res} size="sm" onClick={() => setOpen(true)} data-testid="button-drawer-book">
        <CalendarCheck2 />
        {t('routing.book')}
      </GuardedButton>
      <BookDialog ids={[r.id]} open={open} onOpenChange={setOpen} />
    </div>
  );
}

function ExceptionRouting({ r }: { r: OpsRequest }) {
  const { person, actions } = useWorkspace();
  const { t } = useI18n();
  const a = r.approval;
  const [exp, setExp] = useState(a.explanation ?? '');
  const [rejectOpen, setRejectOpen] = useState(false);
  const lastSynced = useRef(a.explanation ?? '');
  if ((a.explanation ?? '') !== lastSynced.current) {
    lastSynced.current = a.explanation ?? '';
    if (exp !== lastSynced.current) setExp(lastSynced.current);
  }
  const dirty = exp !== (a.explanation ?? '');
  const editRes = check(person, 'edit_classification', r);
  const submitRes = check(person, 'submit_routing', { ...r, approval: { ...a, explanation: exp } });
  const approveRes = check(person, 'approve_routing', r);

  const saveExp = () => {
    actions.editRequest(r.id, { explanation: exp });
    toast({ title: t('toast.explanationSaved.title', { id: r.id }), description: t('toast.explanationSaved.body') });
  };
  const submit = () => {
    if (dirty) actions.editRequest(r.id, { explanation: exp });
    actions.submit(r.id);
    toast({ title: t('toast.submitted.title', { id: r.id }), description: t('toast.submitted.body') });
  };
  const approve = () => {
    actions.approve(r.id);
    toast({ title: t('toast.approved.title', { id: r.id }), description: t('toast.approved.body') });
  };

  return (
    <>
      <Panel title={t('routing.title')} icon={<Scale className="h-4 w-4 text-primary" />} right={<div className="flex gap-1.5"><RouteBadge route={computeRoute(r)} /><ApprovalBadge status={a.status} /></div>}>
        <Timeline r={r} />
      </Panel>

      <Panel
        title={t('routing.explanation')}
        icon={<FileText className="h-4 w-4 text-primary" />}
        right={a.aiDrafted ? <span className="flex items-center gap-1 rounded bg-accent/25 px-1.5 py-0.5 text-[10.5px] font-semibold text-gold-ink"><Sparkles className="h-3 w-3" />{t('routing.aiDrafted')}</span> : null}
      >
        <Textarea
          rows={4}
          value={exp}
          onChange={(e) => setExp(e.target.value)}
          disabled={!editRes.allowed}
          placeholder={t('routing.explanationHint')}
          className="text-[13px] leading-relaxed"
          data-testid="input-explanation"
        />
        {dirty && (a.status === 'submitted' || a.status === 'approved' || a.status === 'rejected') && (
          <p className="mt-1.5 text-[11.5px] text-gold-ink">{t('drawer.editReturnsDraft')}</p>
        )}
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <GuardedButton result={editRes} variant="outline" size="sm" onClick={saveExp} disabled={!dirty} data-testid="button-save-explanation">
            <Save />
            {t('routing.saveDraft')}
          </GuardedButton>
          <GuardedButton result={submitRes} size="sm" onClick={submit} data-testid="button-submit-routing">
            <Send />
            {t('routing.submit')}
          </GuardedButton>
        </div>
      </Panel>

      <Panel title={t('routing.decision')} icon={<Check className="h-4 w-4 text-primary" />}>
        {a.status === 'approved' || a.status === 'rejected' ? (
          <DecisionSummary r={r} />
        ) : (
          <div className="space-y-3">
            <p className="text-[12.5px] text-muted-foreground">
              {a.status === 'submitted' ? t('routing.awaitingDecision') : t('routing.awaitingSubmission')}
            </p>
            <SodNotice result={approveRes} />
            <div className="flex gap-2">
              <GuardedButton result={approveRes} size="sm" className="bg-success border-success text-primary-foreground" onClick={approve} data-testid="button-drawer-approve">
                <Check />
                {t('decision.approve')}
              </GuardedButton>
              <GuardedButton result={approveRes} size="sm" variant="outline" className="text-destructive" onClick={() => setRejectOpen(true)} data-testid="button-drawer-reject">
                <X />
                {t('decision.reject')}
              </GuardedButton>
            </div>
          </div>
        )}
        {a.status === 'approved' && <BookingSection r={r} />}
      </Panel>
      <RejectDialog requestId={r.id} open={rejectOpen} onOpenChange={setRejectOpen} />
    </>
  );
}

export function DecisionSummary({ r, compact }: { r: OpsRequest; compact?: boolean }) {
  const { t, fmt } = useI18n();
  const a = r.approval;
  if (!a.decidedBy || !a.decidedAt) return null;
  const approved = a.status === 'approved';
  return (
    <div className={cn('flex items-start gap-2', compact ? 'text-[12px]' : 'text-[12.5px]')}>
      <span className={cn('pop mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full', approved ? 'bg-success text-primary-foreground' : 'bg-destructive text-destructive-foreground')}>
        {approved ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
      </span>
      <div className="min-w-0">
        <div className={cn('font-medium', approved ? 'text-success' : 'text-destructive')}>
          {approved ? t('decision.approvedBy', { name: personById(a.decidedBy).name }) : t('decision.rejectedBy', { name: personById(a.decidedBy).name })}
        </div>
        <div className="text-muted-foreground tabular">{fmt.dateTime(a.decidedAt)}</div>
        {!approved && a.rejectionReason && (
          <div className="mt-1 rounded bg-destructive/[0.06] px-2 py-1 text-foreground/80" data-testid={`text-rejection-reason-${r.id}`}>
            “{a.rejectionReason}”
          </div>
        )}
      </div>
    </div>
  );
}

function Timeline({ r }: { r: OpsRequest }) {
  const { t, fmt } = useI18n();
  const a = r.approval;
  const steps: { key: string; label: string; who?: PersonId; when?: string; done: boolean; tone?: 'ok' | 'bad' }[] = [
    { key: 'created', label: t('timeline.created'), who: a.createdBy, when: a.createdAt, done: !!a.createdAt },
  ];
  if (a.lastEditedAt && a.lastEditedAt !== a.createdAt) {
    steps.push({ key: 'edited', label: t('timeline.edited'), who: a.lastEditedBy, when: a.lastEditedAt, done: true });
  }
  steps.push({ key: 'submitted', label: t('timeline.submitted'), who: a.submittedBy, when: a.submittedAt, done: !!a.submittedAt });
  steps.push({
    key: 'decided',
    label: a.status === 'approved' ? t('timeline.approved') : a.status === 'rejected' ? t('timeline.rejected') : t('timeline.decision'),
    who: a.decidedBy,
    when: a.decidedAt,
    done: !!a.decidedAt,
    tone: a.status === 'approved' ? 'ok' : a.status === 'rejected' ? 'bad' : undefined,
  });
  return (
    <ol className="relative space-y-3 pl-1" data-testid="timeline-approval">
      {steps.map((s, i) => (
        <li key={s.key} className="relative flex gap-3">
          {i < steps.length - 1 && <span className={cn('absolute left-[9px] top-5 h-[calc(100%-4px)] w-px', s.done ? 'bg-primary/30' : 'border-l border-dashed border-border')} />}
          <span
            className={cn(
              'relative z-10 mt-0.5 flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full ring-4 ring-card',
              !s.done && 'bg-card text-muted-foreground',
              s.done && !s.tone && 'bg-primary text-primary-foreground',
              s.tone === 'ok' && 'bg-success text-primary-foreground',
              s.tone === 'bad' && 'bg-destructive text-destructive-foreground',
            )}
          >
            {s.done ? (s.tone === 'bad' ? <X className="h-3 w-3" /> : <Check className="h-3 w-3" />) : <CircleDashed className="h-4 w-4" />}
          </span>
          <div className="min-w-0 flex-1 text-[12.5px]">
            <div className={cn('font-medium', !s.done && 'text-muted-foreground')}>{s.label}</div>
            {s.done && s.who && s.when ? (
              <div className="flex flex-wrap items-center gap-x-2 text-muted-foreground">
                <PersonChip person={personById(s.who)} />
                <span className="tabular">{fmt.dateTime(s.when)}</span>
              </div>
            ) : (
              <div className="text-[12px] text-muted-foreground">{t('timeline.pending')}</div>
            )}
            {s.key === 'decided' && a.rejectionReason && <div className="mt-1 rounded bg-destructive/[0.06] px-2 py-1 text-foreground/80">“{a.rejectionReason}”</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

interface Draft {
  type: RequestType;
  amount: string;
  safety: boolean;
  explanation: string;
  model: string;
}

function AiClassifier({ r }: { r: OpsRequest }) {
  const { person, actions } = useWorkspace();
  const { t, fmt, lang } = useI18n();
  const mutation = useClassifyRequest();
  const [draft, setDraft] = useState<Draft | null>(null);
  const res = check(person, 'run_ai', r);

  const run = () => {
    setDraft(null);
    mutation.mutate(
      {
        data: {
          requestId: r.id,
          site: r.site,
          requester: r.requesterName,
          subject: r.subject,
          body: r.body,
          currentType: r.type,
          currentAmountEur: r.amountEur,
          currentSafetyRelated: r.safetyRelated,
          language: lang,
        },
      },
      {
        onSuccess: (p) => setDraft({ type: p.type, amount: String(p.amountEur), safety: p.safetyRelated, explanation: p.routingExplanation, model: p.model }),
      },
    );
  };

  const amt = draft ? Number(draft.amount) : 0;
  const valid = !!draft && draft.amount.trim() !== '' && Number.isFinite(amt) && amt >= 0;
  const proposedRoute = draft ? computeRoute({ amountEur: valid ? amt : r.amountEur, safetyRelated: draft.safety }) : null;

  const save = () => {
    if (!draft || !valid) return;
    actions.editRequest(r.id, { type: draft.type, amountEur: amt, safetyRelated: draft.safety, explanation: draft.explanation }, 'ai_draft');
    toast({
      title: t('toast.aiSaved.title', { id: r.id }),
      description: proposedRoute === 'standard' ? t('toast.aiSaved.standard') : t('toast.aiSaved.exception'),
    });
    setDraft(null);
    mutation.reset();
  };

  const err = mutation.error as { data?: { error?: string } | null; message?: string } | null;
  const errMsg = err ? err.data?.error || err.message || t('ai.errorGeneric') : '';

  return (
    <Panel
      title={t('ai.title')}
      icon={<Sparkles className="h-4 w-4 text-gold-ink" />}
      className="overflow-hidden"
      right={
        !draft && !mutation.isPending ? (
          <GuardedButton result={res} size="sm" variant="outline" onClick={run} data-testid="button-classify">
            <Sparkles />
            {t('ai.run')}
          </GuardedButton>
        ) : null
      }
    >
      {mutation.isPending && (
        <div className="space-y-2.5" data-testid="ai-loading">
          <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            {t('ai.loading', { id: r.id })}
          </div>
          <div className="shimmer h-3 w-4/5 rounded" />
          <div className="shimmer h-3 w-3/5 rounded" />
          <div className="shimmer h-3 w-2/3 rounded" />
        </div>
      )}
      {!mutation.isPending && mutation.isError && !draft && (
        <div className="flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/[0.05] px-3 py-2.5" data-testid="ai-error">
          <X className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1 text-[12.5px]">
            <div className="font-medium text-destructive">{t('ai.error')}</div>
            <div className="break-words text-foreground/80">{errMsg}</div>
          </div>
          <Button size="sm" variant="outline" onClick={run} data-testid="button-classify-retry">
            <RefreshCw />
            {t('common.retry')}
          </Button>
        </div>
      )}
      {!mutation.isPending && !mutation.isError && !draft && (
        <p className="text-[12.5px] text-muted-foreground">{t('ai.intro')}</p>
      )}
      {draft && (
        <div className="space-y-3 rise" data-testid="ai-proposal">
          <div className="grid grid-cols-[110px_1fr_1fr] items-center gap-x-3 gap-y-2 text-[12.5px]">
            <div />
            <div className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">{t('ai.current')}</div>
            <div className="text-[10.5px] font-semibold uppercase tracking-wide text-gold-ink">{t('ai.proposed')}</div>

            <div className="text-muted-foreground">{t('field.type')}</div>
            <div>{t(`type.${r.type}`)}</div>
            <Select value={draft.type} onValueChange={(v) => setDraft({ ...draft, type: v as RequestType })}>
              <SelectTrigger className={cn('h-8 text-[12.5px]', draft.type !== r.type && 'border-accent bg-accent/10')} data-testid="select-ai-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                {REQUEST_TYPES.map((ty) => <SelectItem key={ty} value={ty}>{t(`type.${ty}`)}</SelectItem>)}
              </SelectContent>
            </Select>

            <div className="text-muted-foreground">{t('field.amount')}</div>
            <div className="tabular">{fmt.eur(r.amountEur)}</div>
            <Input
              type="number"
              min={0}
              value={draft.amount}
              onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
              className={cn('h-8 text-[12.5px] tabular', valid && amt !== r.amountEur && 'border-accent bg-accent/10')}
              data-testid="input-ai-amount"
            />

            <div className="text-muted-foreground">{t('field.safety')}</div>
            <div>{r.safetyRelated ? t('common.yes') : t('common.no')}</div>
            <label className={cn('flex h-8 items-center justify-between rounded-md border px-2.5', draft.safety !== r.safetyRelated ? 'border-accent bg-accent/10' : 'border-input')}>
              <span className="text-[12.5px]">{draft.safety ? t('common.yes') : t('common.no')}</span>
              <Switch checked={draft.safety} onCheckedChange={(v) => setDraft({ ...draft, safety: v })} data-testid="switch-ai-safety" />
            </label>

            <div className="text-muted-foreground">{t('col.route')}</div>
            <div><RouteBadge route={computeRoute(r)} /></div>
            <div>{proposedRoute && <RouteBadge key={proposedRoute} route={proposedRoute} className="pop" />}</div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px]">{t('routing.explanation')}</Label>
            <Textarea rows={4} value={draft.explanation} onChange={(e) => setDraft({ ...draft, explanation: e.target.value })} className="text-[13px] leading-relaxed" data-testid="input-ai-explanation" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
            <span className="font-mono text-[10.5px] text-muted-foreground">{t('ai.model', { model: draft.model })}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => { setDraft(null); mutation.reset(); }} data-testid="button-ai-discard">{t('common.discard')}</Button>
              <GuardedButton result={res} size="sm" onClick={save} disabled={!valid} data-testid="button-ai-save">
                <Save />
                {t('routing.saveDraft')}
              </GuardedButton>
            </div>
          </div>
          <p className="text-[11.5px] text-muted-foreground">{t('ai.reviewNote')}</p>
        </div>
      )}
    </Panel>
  );
}
