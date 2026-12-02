import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { CalendarCheck2, Check, CheckCheck, Inbox as InboxIcon, Lock, ShieldAlert, Coins, Workflow, X } from 'lucide-react';
import { RULES } from '@/data/seed';
import { bookByDate, computeRoute, isBookingEligible, slaState, triggeredRules } from '@/domain/rules';
import { check } from '@/domain/permissions';
import { useWorkspace, personById } from '@/store/workspace';
import { useI18n } from '@/i18n/language';
import { useQueryParams } from '@/lib/use-query-params';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import {
  ApprovalBadge,
  EmptyState,
  GuardedButton,
  PageHeader,
  PersonChip,
  ReasonTooltip,
  RouteBadge,
  SlaBadge,
  SodNotice,
  useDocumentTitle,
} from '@/components/kit';
import { BookDialog, RejectDialog } from '@/components/decision-dialogs';
import { DecisionSummary } from '@/components/request-drawer';

export default function QueuePage() {
  const { state } = useWorkspace();
  const { t } = useI18n();
  const [params, setParams] = useQueryParams();
  const tab = params.get('tab') === 'booking' ? 'booking' : 'manager';
  useDocumentTitle(t('nav.queue'));

  const managerCount = state.requests.filter((r) => computeRoute(r) !== 'standard' && r.approval.status === 'submitted').length;
  const bookingCount = state.requests.filter((r) => isBookingEligible(r)).length;

  return (
    <div>
      <PageHeader eyebrow={t('queue.eyebrow')} title={t('queue.title')} description={t('queue.description')} />
      <RulesStrip />
      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v })} className="mt-4">
        <TabsList className="h-10 gap-1 rounded-lg border border-border bg-card p-1">
          <TabsTrigger value="manager" className="h-8 gap-2 px-3 text-[13px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground" data-testid="tab-manager">
            {t('queue.tab.manager')}
            <span className="tabular rounded-full bg-accent px-1.5 text-[10.5px] font-semibold leading-[17px] text-accent-foreground">{managerCount}</span>
          </TabsTrigger>
          <TabsTrigger value="booking" className="h-8 gap-2 px-3 text-[13px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground" data-testid="tab-booking">
            {t('queue.tab.booking')}
            <span className="tabular rounded-full bg-muted px-1.5 text-[10.5px] font-semibold leading-[17px] text-foreground">{bookingCount}</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="manager" className="mt-3 rise"><ManagerQueue /></TabsContent>
        <TabsContent value="booking" className="mt-3 rise"><BookingQueue /></TabsContent>
      </Tabs>
    </div>
  );
}

function RulesStrip() {
  const { t, fmt } = useI18n();
  const items = [
    { icon: <Coins className="h-4 w-4" />, tone: 'bg-accent/25 text-gold-ink', text: t('rules.value', { threshold: fmt.eur(RULES.approvalThresholdEur) }) },
    { icon: <ShieldAlert className="h-4 w-4" />, tone: 'bg-safety/10 text-safety', text: t('rules.safety') },
    { icon: <Workflow className="h-4 w-4" />, tone: 'bg-primary/[0.07] text-primary', text: t('rules.standard', { days: RULES.standardBookingWorkingDays }) },
  ];
  return (
    <section className="card-surface rise" style={{ animationDelay: '60ms' }} data-testid="panel-rules">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-2">
        <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-foreground/70">
          <Lock className="h-3.5 w-3.5" />
          {t('rules.title')}
        </div>
        <div className="text-[11px] text-muted-foreground">
          {t('rules.readOnly')} · <span className="font-mono">{RULES.sourceDocument}</span>
        </div>
      </div>
      <div className="grid divide-y divide-border/70 md:grid-cols-3 md:divide-x md:divide-y-0">
        {items.map((it, i) => (
          <div key={i} className="flex items-start gap-2.5 px-4 py-3 text-[12.5px]">
            <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-md', it.tone)}>{it.icon}</span>
            <span className="leading-snug text-foreground/85">{it.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function ManagerQueue() {
  const { state, person, actions } = useWorkspace();
  const { t, fmt } = useI18n();
  const [rejectId, setRejectId] = useState<string | null>(null);
  const rows = useMemo(() => {
    const order = { submitted: 0, draft: 1, rejected: 2, approved: 3, not_required: 4 } as const;
    return state.requests
      .filter((r) => computeRoute(r) !== 'standard')
      .sort((a, b) => order[a.approval.status] - order[b.approval.status] || (a.id < b.id ? -1 : 1));
  }, [state.requests]);

  if (rows.length === 0) {
    return (
      <div className="card-surface">
        <EmptyState icon={<CheckCheck className="h-5 w-5" />} title={t('queue.manager.empty.title')} body={t('queue.manager.empty.body')} />
      </div>
    );
  }

  return (
    <div className="card-surface">
      <div className="overflow-x-auto thin-scroll">
        <table className="w-full min-w-[1040px] text-[12.5px]">
          <thead className="border-b border-border/70 bg-muted/40 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">{t('col.request')}</th>
              <th className="px-3 py-2 font-medium">{t('col.rule')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('col.amount')}</th>
              <th className="px-3 py-2 font-medium">{t('col.author')}</th>
              <th className="px-3 py-2 font-medium">{t('col.site')}</th>
              <th className="px-3 py-2 font-medium">{t('col.approval')}</th>
              <th className="w-[300px] px-3 py-2 font-medium">{t('col.decision')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const res = check(person, 'approve_routing', r);
              const rules = triggeredRules(r);
              return (
                <tr key={r.id} className="border-b border-border/50 align-top transition-colors last:border-0 hover:bg-muted/30 rise" style={{ animationDelay: `${i * 30}ms` }} data-testid={`row-manager-${r.id}`}>
                  <td className="px-3 py-2.5">
                    <Link href={`/inbox?request=${r.id}`} className="font-mono text-[12px] font-semibold text-primary hover:underline">{r.id}</Link>
                    <div className="max-w-[260px] truncate text-[11.5px] text-muted-foreground" title={r.subject}>{r.subject}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <RouteBadge route={computeRoute(r)} />
                    <div className="mt-1 text-[11px] text-muted-foreground">
                      {rules.map((rule) => (rule === 'value' ? t('rule.short.value', { threshold: fmt.eur(RULES.approvalThresholdEur) }) : t('rule.short.safety'))).join(' + ')}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right tabular">{fmt.eur(r.amountEur)}</td>
                  <td className="px-3 py-2.5">{r.approval.createdBy ? <PersonChip person={personById(r.approval.createdBy)} /> : '—'}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">{r.site}</td>
                  <td className="px-3 py-2.5"><ApprovalBadge status={r.approval.status} /></td>
                  <td className="px-3 py-2.5">
                    {r.approval.status === 'approved' || r.approval.status === 'rejected' ? (
                      <DecisionSummary r={r} compact />
                    ) : r.approval.status === 'submitted' ? (
                      <div>
                        <div className="flex gap-1.5">
                          <GuardedButton
                            result={res}
                            size="sm"
                            className="h-7 border-success bg-success px-2.5 text-[12px] text-primary-foreground"
                            onClick={() => {
                              actions.approve(r.id);
                              toast({ title: t('toast.approved.title', { id: r.id }), description: t('toast.approved.body') });
                            }}
                            data-testid={`button-approve-${r.id}`}
                          >
                            <Check />
                            {t('decision.approve')}
                          </GuardedButton>
                          <GuardedButton result={res} size="sm" variant="outline" className="h-7 px-2.5 text-[12px] text-destructive" onClick={() => setRejectId(r.id)} data-testid={`button-reject-${r.id}`}>
                            <X />
                            {t('decision.reject')}
                          </GuardedButton>
                        </div>
                        <SodNotice result={res} compact />
                      </div>
                    ) : (
                      <span className="text-[12px] text-muted-foreground">{t('routing.awaitingSubmission')}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <RejectDialog requestId={rejectId} open={!!rejectId} onOpenChange={(o) => !o && setRejectId(null)} />
    </div>
  );
}

function BookingQueue() {
  const { state, person } = useWorkspace();
  const { t, fmt } = useI18n();
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);

  const rows = useMemo(() => {
    return state.requests
      .filter((r) => computeRoute(r) === 'standard' || r.approval.status === 'approved')
      .sort((a, b) => {
        if (a.booking.state !== b.booking.state) return a.booking.state === 'unbooked' ? -1 : 1;
        const da = bookByDate(a);
        const db = bookByDate(b);
        return da < db ? -1 : da > db ? 1 : a.id < b.id ? -1 : 1;
      });
  }, [state.requests]);

  const selectable = rows.filter((r) => check(person, 'book_request', r).allowed).map((r) => r.id);
  const sel = selected.filter((id) => selectable.includes(id));
  const allSelected = selectable.length > 0 && sel.length === selectable.length;
  const roleRes = check(person, 'book_request');
  const bookRes = !roleRes.allowed ? roleRes : sel.length === 0 ? { allowed: false, reasonKey: 'queue.booking.selectFirst' } : roleRes;
  const unbooked = rows.filter((r) => r.booking.state === 'unbooked').length;

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  if (rows.length === 0) {
    return (
      <div className="card-surface">
        <EmptyState icon={<InboxIcon className="h-5 w-5" />} title={t('queue.booking.empty.title')} body={t('queue.booking.empty.body')} />
      </div>
    );
  }

  return (
    <div className="card-surface">
      <div className="flex flex-wrap items-center gap-3 border-b border-border/70 px-3 py-2.5">
        <div className="text-[12px] text-muted-foreground" data-testid="text-booking-summary">
          {t('queue.booking.summary', { unbooked, booked: rows.length - unbooked })}
        </div>
        {sel.length > 0 && <span className="pop rounded-full bg-primary px-2 text-[11px] font-semibold leading-5 text-primary-foreground">{t('queue.booking.selected', { count: sel.length })}</span>}
        <div className="ml-auto">
          <GuardedButton result={bookRes} size="sm" onClick={() => setConfirm(true)} data-testid="button-book-selected">
            <CalendarCheck2 />
            {t('queue.booking.bookSelected', { count: sel.length })}
          </GuardedButton>
        </div>
      </div>
      <div className="overflow-x-auto thin-scroll">
        <table className="w-full min-w-[980px] text-[12.5px]">
          <thead className="border-b border-border/70 bg-muted/40 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            <tr>
              <th className="w-10 px-3 py-2">
                <Checkbox
                  checked={allSelected ? true : sel.length > 0 ? 'indeterminate' : false}
                  disabled={selectable.length === 0}
                  onCheckedChange={(v) => setSelected(v ? selectable : [])}
                  aria-label={t('queue.booking.selectAll')}
                  data-testid="checkbox-select-all"
                />
              </th>
              <th className="px-3 py-2 font-medium">{t('col.request')}</th>
              <th className="px-3 py-2 font-medium">{t('col.type')}</th>
              <th className="px-3 py-2 text-right font-medium">{t('col.amount')}</th>
              <th className="px-3 py-2 font-medium">{t('col.site')}</th>
              <th className="px-3 py-2 font-medium">{t('col.route')}</th>
              <th className="px-3 py-2 font-medium">{t('col.owner')}</th>
              <th className="px-3 py-2 font-medium">{t('col.bookBy')}</th>
              <th className="px-3 py-2 font-medium">{t('col.sla')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const res = check(person, 'book_request', r);
              const booked = r.booking.state === 'booked';
              const isSel = sel.includes(r.id);
              return (
                <tr
                  key={r.id}
                  className={cn('border-b border-border/50 transition-colors last:border-0 rise', isSel ? 'bg-accent/[0.14]' : 'hover:bg-muted/30', booked && 'text-foreground/70')}
                  style={{ animationDelay: `${Math.min(i, 18) * 16}ms` }}
                  data-testid={`row-booking-${r.id}`}
                >
                  <td className="px-3 py-2">
                    {booked ? (
                      <CheckCheck className="h-4 w-4 text-primary" />
                    ) : (
                      <ReasonTooltip result={res}>
                        <Checkbox checked={isSel} disabled={!res.allowed} onCheckedChange={() => toggle(r.id)} data-testid={`checkbox-book-${r.id}`} />
                      </ReasonTooltip>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <Link href={`/inbox?request=${r.id}`} className="font-mono text-[12px] font-semibold text-primary hover:underline">{r.id}</Link>
                    <div className="max-w-[240px] truncate text-[11.5px] text-muted-foreground" title={r.subject}>{r.subject}</div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">{t(`type.${r.type}`)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular">{fmt.eur(r.amountEur)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{r.site}</td>
                  <td className="px-3 py-2">
                    <RouteBadge route={computeRoute(r)} />
                    {computeRoute(r) !== 'standard' && <div className="mt-0.5 text-[10.5px] text-success">{t('approval.approved')}</div>}
                  </td>
                  <td className="px-3 py-2"><PersonChip person={personById(r.owner)} /></td>
                  <td className="whitespace-nowrap px-3 py-2 tabular">{fmt.dateShort(bookByDate(r))}</td>
                  <td className="px-3 py-2">
                    {booked ? (
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[5px] bg-primary px-1.5 py-[3px] text-[11px] font-medium text-primary-foreground" data-testid={`text-slot-${r.id}`}>
                        <CalendarCheck2 className="h-3 w-3 text-accent" />
                        {t('queue.booking.slot', { date: fmt.dateShort(r.booking.scheduledFor ?? '') })}
                      </span>
                    ) : (
                      <SlaBadge state={slaState(r)} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <BookDialog ids={sel} open={confirm} onOpenChange={setConfirm} onBooked={() => setSelected([])} />
    </div>
  );
}
