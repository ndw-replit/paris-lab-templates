import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowUpRight, CalendarClock, CheckCircle2, History, ListTodo, Mail, MapPin, Phone, Building2 } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useLang } from '@/i18n';
import { useStore, personName } from '@/lib/store';
import { fmtDate, fmtMoney } from '@/lib/format';
import { ACTIVITY_TYPES, PEOPLE, TODAY, type ActivityType } from '@/data/seed';
import { Fact, GateButton, InactivityBadge, LockedValue, PersonAvatar, PlanBadge, StageBadge, EmptyState } from './kit';
import { TaskForm } from './task-form';
import { cn } from '@/lib/utils';

export type DealTab = 'account' | 'activity' | 'next';

export function DealDrawer({ dealId, onClose, initialTab = 'account' }: { dealId: string | null; onClose: () => void; initialTab?: DealTab }) {
  const store = useStore();
  const { lang, t } = useLang();
  const { toast } = useToast();
  const view = store.views.find((v) => v.deal.id === dealId);
  const [tab, setTab] = useState<DealTab>(initialTab);

  // activity form
  const [actDate, setActDate] = useState(TODAY);
  const [actType, setActType] = useState<ActivityType>('call');
  const [actNote, setActNote] = useState('');
  const [actErr, setActErr] = useState<{ date?: string; note?: string }>({});
  const [justLogged, setJustLogged] = useState<string | null>(null);

  // next step form
  const [nsText, setNsText] = useState('');
  const [nsDue, setNsDue] = useState('');
  const [nsOwner, setNsOwner] = useState('');
  const [nsSaved, setNsSaved] = useState(false);

  useEffect(() => {
    if (!dealId) return;
    setTab(initialTab);
    const v = store.views.find((x) => x.deal.id === dealId);
    setNsText(v?.deal.nextStep ?? '');
    setNsDue(v?.deal.nextStepDue ?? '');
    setNsOwner(v?.deal.nextStepOwnerId ?? '');
    setActDate(TODAY);
    setActType('call');
    setActNote('');
    setActErr({});
    setNsSaved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealId, initialTab]);

  const open = !!view;
  const deal = view?.deal;
  const ctx = { deal, plan: view?.plan };
  const canLog = store.can('logActivity', ctx);
  const canNext = store.can('editNextStep', ctx);

  const submitActivity = () => {
    if (!view) return;
    const errs: typeof actErr = {};
    if (!actDate || actDate > TODAY) errs.date = t.drawer.dateFuture;
    if (!actNote.trim()) errs.note = t.drawer.noteRequired;
    setActErr(errs);
    if (Object.keys(errs).length) return;
    if (store.logActivity(view.deal.id, { date: actDate, type: actType, note: actNote })) {
      const newest = actDate > view.lastActivity ? actDate : view.lastActivity;
      toast({ title: t.toasts.activityLogged, description: t.toasts.activityLoggedBody(fmtDate(newest, lang)) });
      setActNote('');
      setJustLogged(actDate + actNote);
      setTimeout(() => setJustLogged(null), 1600);
    }
  };

  const saveNext = () => {
    if (!view) return;
    if (store.updateNextStep(view.deal.id, { text: nsText, due: nsDue, ownerId: nsOwner === 'none' ? '' : nsOwner })) {
      toast({ title: t.toasts.nextSaved, description: t.common.noCustomerActivity });
      setNsSaved(true);
      setTimeout(() => setNsSaved(false), 1800);
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-hidden border-l border-border bg-background p-0 sm:max-w-[600px]" data-testid="drawer-deal">
        {view && deal && (
          <>
            <SheetHeader className="space-y-0 border-b border-border bg-card px-6 pb-4 pt-5 text-left">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Building2 className="h-3.5 w-3.5" />
                {view.account.name}
              </div>
              <SheetTitle className="mt-1 text-lg font-semibold tracking-[-0.01em]" data-testid="text-drawer-deal">
                {deal.name}
              </SheetTitle>
              <SheetDescription className="sr-only">{view.account.name}</SheetDescription>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StageBadge stage={deal.stage} />
                <InactivityBadge days={view.daysInactive} stale={view.stale} />
                {view.plan && <PlanBadge status={view.plan.status} />}
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-x-4 gap-y-3 rounded-lg border border-border bg-background/60 p-3">
                <Fact label={t.table.amount}>
                  <LockedValue className="tabular">{fmtMoney(deal.amount, lang)}</LockedValue>
                </Fact>
                <Fact label={t.table.closeDate}>
                  <span className="tabular">{fmtDate(deal.closeDate, lang)}</span>
                </Fact>
                <Fact label={t.table.owner}>{view.owner.name}</Fact>
                <Fact label={t.table.lastActivity}>
                  <span className="tabular">{fmtDate(view.lastActivity, lang)}</span>
                </Fact>
                <Fact label={t.table.daysInactive}>
                  <span className={cn('tabular', view.stale && 'text-stale')}>{t.common.days(view.daysInactive)}</span>
                </Fact>
                <Fact label={t.table.nextStep}>
                  <span className={cn(!deal.nextStep && 'text-muted-foreground')}>{deal.nextStep || t.common.notSet}</span>
                </Fact>
              </dl>
            </SheetHeader>

            <Tabs value={tab} onValueChange={(v) => setTab(v as DealTab)} className="flex min-h-0 flex-1 flex-col">
              <TabsList className="mx-6 mt-4 grid h-9 w-auto grid-cols-3 bg-muted/80">
                <TabsTrigger value="account" data-testid="tab-account">
                  {t.drawer.tabAccount}
                </TabsTrigger>
                <TabsTrigger value="activity" data-testid="tab-activity">
                  {t.drawer.tabActivity}
                  <span className="ml-1.5 rounded bg-background/70 px-1 text-[10px] tabular">{view.activities.length}</span>
                </TabsTrigger>
                <TabsTrigger value="next" data-testid="tab-next">
                  {t.drawer.tabNext}
                </TabsTrigger>
              </TabsList>

              <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 pt-4 scroll-thin">
                <TabsContent value="account" className="mt-0">
                  <motion.div key="acc" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="space-y-5">
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                      <Fact label={t.drawer.sector}>{t.sectors[view.account.sector]}</Fact>
                      <Fact label={t.drawer.site}>{view.account.site}</Fact>
                      <Fact label={t.drawer.city}>{view.account.city}</Fact>
                      <Fact label={t.drawer.since}>{view.account.since}</Fact>
                    </dl>
                    <div className="flex items-start gap-2 text-sm text-muted-foreground">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                      {view.account.address}
                    </div>
                    <div className="rounded-lg border border-border bg-card p-4">
                      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t.drawer.contact}</p>
                      <div className="mt-3 flex items-start gap-3">
                        <PersonAvatar name={view.account.contact.name} size="md" tone="accent" />
                        <div className="min-w-0 text-sm">
                          <p className="font-semibold">{view.account.contact.name}</p>
                          <p className="text-muted-foreground">{view.account.contact.title}</p>
                          <p className="mt-2 flex items-center gap-1.5 text-foreground/80">
                            <Mail className="h-3.5 w-3.5" /> {view.account.contact.email}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 text-foreground/80 tabular">
                            <Phone className="h-3.5 w-3.5" /> {view.account.contact.phone}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="rounded-lg border border-border bg-card p-4">
                      <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t.drawer.dealOwner}</p>
                      <div className="mt-3 flex items-center gap-3">
                        <PersonAvatar name={view.owner.name} size="md" />
                        <div className="text-sm">
                          <p className="font-semibold">{view.owner.name}</p>
                          <p className="text-muted-foreground">{view.owner.role ? t.roles[view.owner.role] : ''}</p>
                          <p className="text-foreground/70">{view.owner.email}</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </TabsContent>

                <TabsContent value="activity" className="mt-0">
                  <motion.div key="act" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="space-y-6">
                    <div className="rounded-lg border border-border bg-card p-4">
                      <p className="text-sm font-semibold">{t.drawer.logTitle}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{t.drawer.logHint}</p>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">{t.fields.activityDate}</Label>
                          <Input type="date" max={TODAY} value={actDate} onChange={(e) => setActDate(e.target.value)} disabled={!canLog.allowed} data-testid="input-activity-date" />
                          {actErr.date && <p className="text-xs text-stale">{actErr.date}</p>}
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">{t.fields.activityType}</Label>
                          <Select value={actType} onValueChange={(v) => setActType(v as ActivityType)} disabled={!canLog.allowed}>
                            <SelectTrigger data-testid="select-activity-type">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {ACTIVITY_TYPES.map((a) => (
                                <SelectItem key={a} value={a}>
                                  {t.activityTypes[a]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="col-span-2 space-y-1.5">
                          <Label className="text-xs">{t.fields.activity}</Label>
                          <Textarea rows={2} value={actNote} onChange={(e) => setActNote(e.target.value)} placeholder={t.drawer.noteHint} disabled={!canLog.allowed} data-testid="input-activity-note" />
                          {actErr.note && <p className="text-xs text-stale">{actErr.note}</p>}
                        </div>
                      </div>
                      <div className="mt-3 flex justify-end">
                        <GateButton check={canLog} size="sm" onClick={submitActivity} data-testid="button-log-activity">
                          {t.drawer.logButton}
                        </GateButton>
                      </div>
                    </div>

                    <div>
                      <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                        <History className="h-4 w-4 text-muted-foreground" /> {t.drawer.history}
                      </p>
                      {view.activities.length === 0 ? (
                        <EmptyState compact icon={<History className="h-5 w-5" />} title={t.drawer.historyEmpty} />
                      ) : (
                        <ol className="relative space-y-3 border-l border-border pl-5">
                          {view.activities.map((a, i) => (
                            <motion.li
                              key={a.id}
                              initial={{ opacity: 0, x: -6 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: i * 0.04 }}
                              className={cn('relative rounded-lg border border-border bg-card px-3.5 py-2.5', justLogged === a.date + a.note && 'ring-2 ring-accent')}
                              data-testid={`row-activity-${a.id}`}
                            >
                              <span className={cn('absolute -left-[26px] top-3.5 h-2.5 w-2.5 rounded-full border-2 border-background', i === 0 ? 'bg-accent' : 'bg-primary/40')} />
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                                <span className="font-semibold tabular text-foreground">{fmtDate(a.date, lang)}</span>
                                <span className="rounded bg-primary-soft px-1.5 py-0.5 font-medium text-primary">{t.activityTypes[a.type]}</span>
                                <span className="ml-auto text-muted-foreground">
                                  {a.source === 'hubspot' ? t.common.importedHubspot : t.common.loggedInCrm(personName(a.createdBy))}
                                </span>
                              </div>
                              <p className="mt-1.5 text-sm text-foreground/90">{a.note}</p>
                            </motion.li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </motion.div>
                </TabsContent>

                <TabsContent value="next" className="mt-0">
                  <motion.div key="next" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="space-y-6">
                    <div className="rounded-lg border border-border bg-card p-4">
                      <p className="text-sm font-semibold">{t.drawer.nextTitle}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{t.drawer.nextHint}</p>
                      <div className="mt-3 space-y-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">{t.fields.nextStep}</Label>
                          <Textarea rows={2} value={nsText} onChange={(e) => setNsText(e.target.value)} placeholder={t.drawer.nextTextHint} disabled={!canNext.allowed} data-testid="input-next-step" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs">{t.fields.nextStepDue}</Label>
                            <Input type="date" value={nsDue} onChange={(e) => setNsDue(e.target.value)} disabled={!canNext.allowed} data-testid="input-next-due" />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">{t.fields.nextStepOwner}</Label>
                            <Select value={nsOwner || 'none'} onValueChange={setNsOwner} disabled={!canNext.allowed}>
                              <SelectTrigger data-testid="select-next-owner">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">{t.drawer.unassigned}</SelectItem>
                                {PEOPLE.filter((p) => p.role !== 'audit' && p.role !== 'cfo').map((p) => (
                                  <SelectItem key={p.id} value={p.id}>
                                    {p.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-end gap-3">
                        {nsSaved && (
                          <span className="animate-pop inline-flex items-center gap-1 text-xs font-medium text-success">
                            <CheckCircle2 className="h-3.5 w-3.5" /> {t.toasts.nextSaved}
                          </span>
                        )}
                        <GateButton check={canNext} size="sm" onClick={saveNext} data-testid="button-save-next-step">
                          {t.drawer.saveNext}
                        </GateButton>
                      </div>
                    </div>

                    <div>
                      <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                        <ListTodo className="h-4 w-4 text-muted-foreground" /> {t.drawer.tasks}
                      </p>
                      {view.tasks.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-border px-4 py-4 text-center text-sm text-muted-foreground">{t.drawer.tasksEmpty}</p>
                      ) : (
                        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                          {view.tasks.map((task) => (
                            <li key={task.id} className="flex items-center gap-3 px-3.5 py-2.5 text-sm" data-testid={`row-task-${task.id}`}>
                              <CalendarClock className="h-4 w-4 shrink-0 text-muted-foreground" />
                              <span className="min-w-0 flex-1 truncate">{task.title}</span>
                              <span className="tabular text-xs text-muted-foreground">{fmtDate(task.due, lang)}</span>
                              <PersonAvatar name={personName(task.assigneeId)} size="xs" />
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-3 rounded-lg border border-border bg-card p-4">
                        <p className="mb-3 text-sm font-semibold">{t.drawer.scheduleTask}</p>
                        <TaskForm dealId={deal.id} />
                      </div>
                    </div>

                    {view.stale && (
                      <div className="flex items-center justify-between rounded-lg border border-[hsl(var(--stale)/0.2)] bg-stale-soft/60 px-4 py-3">
                        <div className="flex items-center gap-3 text-sm">
                          <span className="font-semibold">{t.drawer.recoveryPlan}</span>
                          <PlanBadge status={view.plan?.status ?? 'none'} />
                        </div>
                        <Link href={`/recovery?plan=${deal.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline" data-testid="link-open-recovery">
                          {t.drawer.openRecovery} <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}
                  </motion.div>
                </TabsContent>
              </div>
            </Tabs>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
