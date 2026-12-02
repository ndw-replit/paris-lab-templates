import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { useDraftProposal } from '@workspace/api-client-react';
import type { ProposalDraftInput } from '@workspace/api-client-react';
import {
  AlertTriangle,
  ArrowLeft,
  CircleCheck,
  FileQuestion,
  GitBranchPlus,
  Lock,
  Mail,
  PackagePlus,
  Plus,
  RotateCw,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { AuthorityBadge, EmptyState, GuardedButton, PageHeader, Panel, StatusBadge } from '@/components/kit';
import { brand } from '@/config/brand';
import { customerById, customerRequests, customers, personById, priceList } from '@/data/seed';
import type { Authority, PriceItemId, QuoteLine } from '@/data/types';
import { useI18n } from '@/i18n';
import { computeTotals, requiredAuthority, REP_LIMIT } from '@/lib/pricing';
import { canCreate, canEdit, canNewVersion, latestVersion, roleCheck, type Check } from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

interface FormState {
  customerId: string;
  requestId: string | null;
  lines: QuoteLine[];
  termYears: number;
  discountPercent: number;
  makerNotes: string;
  scopeSummary: string;
  discountRationale: string;
}

const EMPTY: FormState = {
  customerId: '',
  requestId: null,
  lines: [],
  termYears: 3,
  discountPercent: 0,
  makerNotes: '',
  scopeSummary: '',
  discountRationale: '',
};

function errorMessage(e: unknown): string {
  const anyE = e as { data?: { error?: string } | null; message?: string } | null;
  return anyE?.data?.error || anyE?.message || '';
}

export default function BuilderPage() {
  const { t, fmt, lang } = useI18n();
  const ws = useWorkspace();
  const params = useParams<{ quoteId?: string }>();
  const [, navigate] = useLocation();
  const quoteId = params.quoteId;
  const isNew = !quoteId;
  const quote = quoteId ? ws.state.quotes.find((q) => q.id === quoteId) : undefined;
  const v = quote ? latestVersion(quote) : undefined;
  const me = ws.me;

  const [form, setForm] = useState<FormState>(EMPTY);
  const [ai, setAi] = useState<{ model: string; generatedAt: string } | null>(null);
  const [addItem, setAddItem] = useState<string>('');
  const [confirmClear, setConfirmClear] = useState<null | 'save' | 'submit'>(null);
  const initFor = useRef<string | null>(null);
  const baseline = useRef<string>(JSON.stringify(EMPTY));

  const initKey = quote && v ? `${quote.id}:${v.version}` : isNew ? 'new' : 'missing';
  useEffect(() => {
    if (initFor.current === initKey) return;
    initFor.current = initKey;
    let next: FormState = EMPTY;
    if (quote && v) {
      next = {
        customerId: quote.customerId,
        requestId: quote.requestId,
        lines: v.lines.map((l) => ({ ...l })),
        termYears: v.termYears,
        discountPercent: v.discountPercent,
        makerNotes: v.makerNotes,
        scopeSummary: v.scopeSummary,
        discountRationale: v.discountRationale,
      };
    }
    setForm(next);
    setAi(null);
    baseline.current = JSON.stringify(next);
  }, [initKey, quote, v]);

  const draft = useDraftProposal();

  const locked = !!v && v.status !== 'draft' && v.status !== 'rejected';
  const editCheck: Check = isNew ? canCreate(me) : canEdit(me, v);
  const editable = editCheck.ok;
  const dirty = JSON.stringify(form) !== baseline.current || !!ai;

  const totals = useMemo(() => computeTotals(form.lines, form.discountPercent, form.termYears), [form.lines, form.discountPercent, form.termYears]);
  const authority = requiredAuthority(form.discountPercent);
  const customer = customerById(form.customerId);
  const request = customerRequests.find((r) => r.id === form.requestId);
  const customerReqs = customerRequests.filter((r) => r.customerId === form.customerId);
  const available = priceList.filter((p) => !form.lines.some((l) => l.priceItemId === p.id));
  const hasAuth = !!v?.directorAuth;

  const set = <K extends keyof FormState>(k: K, val: FormState[K]) => setForm((f) => ({ ...f, [k]: val }));

  if (quoteId && !quote) {
    return (
      <Panel className="mt-6">
        <EmptyState
          icon={<FileQuestion className="h-5 w-5" />}
          title={t('builder.notFound')}
          action={<Button variant="outline" size="sm" onClick={() => navigate('/quotes')}>{t('builder.backToQuotes')}</Button>}
        />
      </Panel>
    );
  }

  const saveCheck: Check = !editable
    ? editCheck
    : !form.customerId
      ? { ok: false, reason: 'deny.noCustomer' }
      : form.lines.length === 0
        ? { ok: false, reason: 'deny.noLines' }
        : { ok: true };

  const submitRole = roleCheck(me, 'submitQuote');
  const submitCheck: Check = !submitRole.ok
    ? submitRole
    : !saveCheck.ok
      ? saveCheck
      : authority === 'director' && (isNew || dirty || !hasAuth)
        ? { ok: false, reason: 'deny.needsDirectorAuth' }
        : { ok: true };

  const aiCheck: Check = !roleCheck(me, 'draftProposal').ok ? roleCheck(me, 'draftProposal') : !editable ? editCheck : { ok: true };
  const aiReady = !!form.customerId && form.lines.length > 0;

  const doSave = (): { quoteId: string; record: string } | null => {
    const res = ws.saveVersion({ quoteId: quote?.id, ...form, ai });
    baseline.current = JSON.stringify(form);
    setAi(null);
    return res;
  };

  const handleSave = () => {
    if (!dirty && !isNew) {
      toast(t('builder.noChanges'));
      return;
    }
    if (hasAuth && dirty) {
      setConfirmClear('save');
      return;
    }
    finishSave();
  };
  const finishSave = () => {
    const res = ws.saveVersion({ quoteId: quote?.id, ...form, ai });
    baseline.current = JSON.stringify(form);
    setAi(null);
    toast.success(t('builder.savedToast'), { description: t('builder.savedBody', { record: res.record, net: fmt.money(res.net) }) });
    if (isNew) navigate(`/builder/${res.quoteId}`, { replace: true });
  };

  const handleSubmit = () => {
    let id = quote?.id;
    if (isNew || dirty) {
      const res = doSave();
      id = res?.quoteId;
    }
    if (!id) return;
    const record = ws.submit(id);
    toast.success(t('builder.submittedToast'), { description: t('builder.submittedBody', { record }) });
    navigate(`/quotes?open=${id}&tab=versions`);
  };

  const runDraft = () => {
    if (!customer) return;
    const payload: ProposalDraftInput = {
      language: lang,
      companyName: brand.companyName,
      customer: customer.name,
      customerRequest: request ? `${request.subject}\n\n${request.body}` : t('builder.noRequestText'),
      lines: totals.lines.map((l) => ({ service: t(`service.${l.priceItemId}`), unit: t(`unit.${l.unitCode}`), quantity: l.quantity, unitPrice: l.unitPrice, annualTotal: l.annualTotal })),
      termYears: form.termYears,
      discountPercent: form.discountPercent,
      annualList: totals.annualList,
      annualSaving: Math.round(totals.annualSaving * 100) / 100,
      annualNet: Math.round(totals.annualNet * 100) / 100,
      termNet: Math.round(totals.termNet * 100) / 100,
      requiredAuthority: authority,
      makerNotes: form.makerNotes || undefined,
    };
    draft.mutate(
      { data: payload },
      {
        onSuccess: (res) => {
          setForm((f) => ({ ...f, scopeSummary: res.scopeSummary, discountRationale: res.discountRationale }));
          setAi({ model: res.model, generatedAt: res.generatedAt });
          toast.success(t('builder.aiToast'), { description: t('builder.aiToastBody') });
        },
      },
    );
  };

  const nvCheck = quote ? canNewVersion(me, quote) : { ok: false };

  return (
    <div>
      <div className="mb-2">
        <Link href="/quotes" className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-primary" data-testid="link-back-quotes">
          <ArrowLeft className="h-3.5 w-3.5" /> {t('builder.backToQuotes')}
        </Link>
      </div>
      <PageHeader
        title={isNew ? t('builder.titleNew') : t('builder.titleEdit', { number: quote!.id })}
        subtitle={t('builder.subtitle')}
        eyebrow={
          v ? (
            <span className="inline-flex items-center gap-2 normal-case tracking-normal">
              <span className="tnum">{t('common.versionN', { n: v.version })}</span>
              <StatusBadge status={v.status} />
            </span>
          ) : undefined
        }
        actions={
          <>
            <span className={cn('mr-1 flex items-center gap-1.5 text-[11.5px]', dirty ? 'text-[hsl(var(--warning))]' : 'text-muted-foreground')} data-testid="text-save-state">
              {dirty ? <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--warning))]" /> : <CircleCheck className="h-3.5 w-3.5" />}
              {dirty ? t('builder.unsaved') : t('builder.saved')}
            </span>
            <GuardedButton variant="outline" check={saveCheck} onClick={handleSave} data-testid="button-save-draft">
              <Save className="mr-1.5 h-4 w-4" />
              {t('builder.saveDraft')}
            </GuardedButton>
            <GuardedButton check={submitCheck} onClick={handleSubmit} data-testid="button-submit">
              <Send className="mr-1.5 h-4 w-4" />
              {t('builder.submit')}
            </GuardedButton>
          </>
        }
      />

      <div className="space-y-2">
        {!editable && !locked && editCheck.reason && (
          <Banner tone="neutral" icon={<Lock className="h-4 w-4" />}>{t(editCheck.reason)}</Banner>
        )}
        {locked && v && (
          <Banner tone="neutral" icon={<Lock className="h-4 w-4" />} action={
            <GuardedButton size="sm" variant="outline" check={nvCheck} onClick={() => {
              const r = ws.newVersion(quote!.id);
              toast.success(t('dialog.newVersionToast'), { description: t('dialog.newVersionBody', { record: r }) });
            }} data-testid="button-builder-new-version">
              <GitBranchPlus className="mr-1.5 h-3.5 w-3.5" />{t('drawer.newVersion')}
            </GuardedButton>
          }>
            {t('builder.lockedBanner', { n: v.version, status: t(`status.${v.status}`).toLowerCase() })}
          </Banner>
        )}
        {v?.status === 'rejected' && v.decision?.reason && (
          <Banner tone="danger" icon={<ShieldAlert className="h-4 w-4" />}>{t('builder.rejectedBanner', { n: v.version, reason: v.decision.reason })}</Banner>
        )}
        {hasAuth && editable && v?.directorAuth && (
          <Banner tone="warn" icon={<AlertTriangle className="h-4 w-4" />}>{t('builder.authBanner', { name: personById(v.directorAuth.by).name })}</Banner>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <Panel title={`${t('builder.customer')} · ${t('builder.request')}`}>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('builder.customer')}</label>
                <Select
                  value={form.customerId}
                  disabled={!editable}
                  onValueChange={(cid) => {
                    const first = customerRequests.find((r) => r.customerId === cid);
                    setForm((f) => ({ ...f, customerId: cid, requestId: first?.id ?? null }));
                  }}
                >
                  <SelectTrigger className="bg-background" data-testid="select-builder-customer"><SelectValue placeholder={t('builder.chooseCustomer')} /></SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name} · {c.site}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('builder.request')}</label>
                <Select value={form.requestId ?? 'none'} disabled={!editable || !form.customerId} onValueChange={(rid) => set('requestId', rid === 'none' ? null : rid)}>
                  <SelectTrigger className="bg-background" data-testid="select-builder-request"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t('builder.noRequestOption')}</SelectItem>
                    {customerReqs.map((r) => (
                      <SelectItem key={r.id} value={r.id}>{r.subject}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {request && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 rounded-md border border-dashed bg-background/60 px-3 py-2.5 text-[12.5px]">
                <div className="mb-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Mail className="h-3 w-3" /> {request.from} · {fmt.dateTime(request.date)}
                </div>
                <p className="leading-relaxed">{request.body}</p>
              </motion.div>
            )}
          </Panel>

          <Panel
            title={t('builder.services')}
            subtitle={t('builder.lockedPrice')}
            actions={
              <div className="flex items-center gap-2">
                <Select value={addItem} onValueChange={setAddItem} disabled={!editable || available.length === 0}>
                  <SelectTrigger className="h-8 w-[260px] bg-background text-[12px]" data-testid="select-add-service">
                    <SelectValue placeholder={available.length ? t('builder.chooseService') : t('builder.allAdded')} />
                  </SelectTrigger>
                  <SelectContent>
                    {available.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {t(`service.${p.id}`)} — {fmt.money(p.unitPrice)} / {t(`unit.${p.unitCode}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <GuardedButton
                  size="sm"
                  check={editable ? (addItem ? { ok: true } : { ok: false, reason: 'deny.noLines' }) : editCheck}
                  onClick={() => {
                    if (!addItem) return;
                    setForm((f) => ({ ...f, lines: [...f.lines, { priceItemId: addItem as PriceItemId, quantity: 1 }] }));
                    setAddItem('');
                  }}
                  data-testid="button-add-service"
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  {t('builder.addService')}
                </GuardedButton>
              </div>
            }
            bodyClassName="p-0"
          >
            {form.lines.length === 0 ? (
              <EmptyState icon={<PackagePlus className="h-5 w-5" />} title={t('builder.noLinesTitle')} body={t('builder.noLinesBody')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-[12.5px]">
                  <thead className="border-b bg-secondary/40 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2 text-left font-semibold">{t('builder.col.service')}</th>
                      <th className="px-3 py-2 text-left font-semibold">{t('builder.col.unit')}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t('builder.col.qty')}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t('builder.col.unitPrice')}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t('builder.col.total')}</th>
                      <th className="w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    <AnimatePresence initial={false}>
                      {totals.lines.map((l, idx) => (
                        <motion.tr
                          key={l.priceItemId}
                          layout
                          initial={{ opacity: 0, backgroundColor: 'hsl(var(--accent) / 0.25)' }}
                          animate={{ opacity: 1, backgroundColor: 'hsl(var(--accent) / 0)' }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.5 }}
                          className="border-b border-border/60 last:border-0"
                          data-testid={`row-line-${l.priceItemId}`}
                        >
                          <td className="px-4 py-2 font-medium">{t(`service.${l.priceItemId}`)}</td>
                          <td className="px-3 py-2 text-muted-foreground">{t(`unit.${l.unitCode}`)}</td>
                          <td className="px-3 py-2 text-right">
                            <Input
                              type="number"
                              min={0}
                              step={1}
                              value={form.lines[idx].quantity}
                              disabled={!editable}
                              onChange={(e) => {
                                const q = Math.max(0, Math.floor(Number(e.target.value) || 0));
                                setForm((f) => ({ ...f, lines: f.lines.map((x, i) => (i === idx ? { ...x, quantity: q } : x)) }));
                              }}
                              className="tnum ml-auto h-8 w-[88px] bg-background text-right"
                              data-testid={`input-qty-${l.priceItemId}`}
                            />
                          </td>
                          <td className="tnum px-3 py-2 text-right text-muted-foreground">
                            <span className="inline-flex items-center gap-1"><Lock className="h-3 w-3 opacity-40" />{fmt.money(l.unitPrice)}</span>
                          </td>
                          <td className="tnum px-3 py-2 text-right font-semibold text-primary">{fmt.money(l.annualTotal)}</td>
                          <td className="px-2 py-2 text-right">
                            <button
                              disabled={!editable}
                              onClick={() => setForm((f) => ({ ...f, lines: f.lines.filter((_, i) => i !== idx) }))}
                              className="rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-30"
                              aria-label={t('builder.remove')}
                              data-testid={`button-remove-${l.priceItemId}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                  <tfoot>
                    <tr className="border-t bg-secondary/30">
                      <td colSpan={4} className="px-4 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('totals.annualList')}</td>
                      <td className="tnum px-3 py-2 text-right font-semibold text-primary">{fmt.money(totals.annualList)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </Panel>

          <Panel title={`${t('builder.term')} · ${t('builder.discount')}`}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[180px_1fr]">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('builder.term')}</label>
                <Select value={String(form.termYears)} disabled={!editable} onValueChange={(x) => set('termYears', Number(x))}>
                  <SelectTrigger className="bg-background" data-testid="select-term"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((n) => <SelectItem key={n} value={String(n)}>{fmt.years(n)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('builder.discount')}</label>
                <div className="flex items-center gap-4">
                  <div className="relative w-[96px] shrink-0">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={form.discountPercent}
                      disabled={!editable}
                      onChange={(e) => set('discountPercent', Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                      className="tnum h-9 bg-background pr-7 text-right font-semibold"
                      data-testid="input-discount"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground">%</span>
                  </div>
                  <div className="relative flex-1 pt-1">
                    <Slider value={[Math.min(20, form.discountPercent)]} min={0} max={20} step={0.5} disabled={!editable} onValueChange={([x]) => set('discountPercent', x)} data-testid="slider-discount" />
                    <div className="relative mt-1.5 h-3 text-[9.5px] text-muted-foreground">
                      {[0, 5, 10, 15, 20].map((m) => (
                        <span key={m} className="tnum absolute -translate-x-1/2" style={{ left: `${(m / 20) * 100}%` }}>{m}%</span>
                      ))}
                    </div>
                  </div>
                </div>
                {me.role === 'sales' && form.discountPercent > REP_LIMIT && editable && (
                  <p className="mt-2 rounded-md bg-[hsl(var(--accent-soft))] px-2.5 py-1.5 text-[12px] text-accent-foreground" data-testid="text-rep-request">
                    {t('builder.repRequest', { p: fmt.percent(form.discountPercent), authority: t(`authority.${authority}`) })}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-4">
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('builder.rationale')}</label>
              <Textarea value={form.makerNotes} disabled={!editable} onChange={(e) => set('makerNotes', e.target.value)} placeholder={t('builder.rationaleHint')} className="min-h-[70px] bg-background" data-testid="input-maker-notes" />
            </div>
          </Panel>

          <Panel
            title={
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-accent-foreground" />
                {t('builder.aiTitle')}
              </span>
            }
            subtitle={t('builder.aiSub')}
            actions={
              <GuardedButton
                size="sm"
                variant={form.scopeSummary || form.discountRationale ? 'outline' : 'default'}
                check={!aiCheck.ok ? aiCheck : aiReady ? { ok: true } : { ok: false, reason: form.customerId ? 'deny.noLines' : 'deny.noCustomer' }}
                onClick={runDraft}
                disabled={draft.isPending}
                data-testid="button-draft-proposal"
              >
                {draft.isPending ? <RotateCw className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />}
                {draft.isPending ? t('builder.aiLoading') : form.scopeSummary || form.discountRationale ? t('builder.aiRedraft') : t('builder.aiButton')}
              </GuardedButton>
            }
          >
            {draft.isError && (
              <div className="mb-3 flex items-start justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-[12.5px]" data-testid="error-ai">
                <div>
                  <div className="font-semibold text-destructive">{t('builder.aiError')}</div>
                  {errorMessage(draft.error) && <div className="mt-0.5 text-muted-foreground">{errorMessage(draft.error)}</div>}
                </div>
                <Button size="sm" variant="outline" onClick={runDraft} data-testid="button-ai-retry">
                  <RotateCw className="mr-1.5 h-3.5 w-3.5" />
                  {t('common.retry')}
                </Button>
              </div>
            )}
            {ai && !draft.isPending && (
              <div className="mb-3 flex items-center gap-1.5 rounded-md bg-[hsl(var(--accent-soft))] px-3 py-1.5 text-[11.5px] text-accent-foreground" data-testid="text-ai-meta">
                <Sparkles className="h-3 w-3" />
                {t('builder.aiGenerated', { model: ai.model, time: fmt.time(ai.generatedAt) })}
              </div>
            )}
            {draft.isPending ? (
              <div className="space-y-4" data-testid="ai-loading">
                {[0, 1].map((k) => (
                  <div key={k} className="space-y-2">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-[92%]" />
                    <Skeleton className="h-3 w-[70%]" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('drawer.scopeSummary')}</label>
                  <Textarea value={form.scopeSummary} disabled={!editable} onChange={(e) => set('scopeSummary', e.target.value)} className="min-h-[140px] bg-background text-[13px] leading-relaxed" data-testid="input-scope-summary" />
                  <p className="mt-1 text-[11px] text-muted-foreground">{t('builder.scopeHint')}</p>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t('drawer.discountRationale')}</label>
                  <Textarea value={form.discountRationale} disabled={!editable} onChange={(e) => set('discountRationale', e.target.value)} className="min-h-[140px] bg-background text-[13px] leading-relaxed" data-testid="input-discount-rationale" />
                  <p className="mt-1 text-[11px] text-muted-foreground">{t('builder.rationaleTextHint')}</p>
                </div>
              </div>
            )}
            {!aiReady && editable && !draft.isPending && <p className="mt-2 text-[11.5px] text-muted-foreground">{t('builder.aiNeedInput')}</p>}
          </Panel>
        </div>

        <div className="space-y-4 xl:sticky xl:top-[72px] xl:self-start">
          <section className="overflow-hidden rounded-lg border border-primary bg-primary text-primary-foreground shadow-[0_12px_30px_-18px_hsl(var(--primary))]">
            <div className="flex items-center justify-between border-b border-primary-foreground/10 px-4 py-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/70">{t('builder.liveTotals')}</span>
              <AuthorityBadgeInverse authority={authority} />
            </div>
            <dl className="space-y-2.5 px-4 py-3.5 text-[12.5px]">
              <Row label={t('totals.annualList')} value={fmt.money(totals.annualList)} testid="total-annual-list" />
              <Row label={`${t('totals.annualSaving')} (${fmt.percent(form.discountPercent)})`} value={`− ${fmt.money(totals.annualSaving)}`} accent testid="total-annual-saving" />
              <div className="h-px bg-primary-foreground/15" />
              <Row label={t('totals.annualNet')} value={fmt.money(totals.annualNet)} big testid="total-annual-net" />
            </dl>
            <div className="bg-accent px-4 py-3 text-accent-foreground">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider">{t('totals.termNet')}</span>
                <motion.span key={Math.round(totals.termNet)} initial={{ opacity: 0.4, y: -3 }} animate={{ opacity: 1, y: 0 }} className="tnum text-[22px] font-bold" data-testid="total-term-net">
                  {fmt.money(totals.termNet)}
                </motion.span>
              </div>
              <div className="text-[11px] opacity-80">{t('builder.termNetHint', { years: fmt.years(form.termYears) })}</div>
            </div>
          </section>

          <Panel title={t('builder.policyTitle')} subtitle={t('builder.policySource')}>
            <p className="mb-3 rounded border-l-2 border-accent bg-background px-2.5 py-1.5 text-[11.5px] italic text-muted-foreground">“{t('policy.text')}”</p>
            <div className="space-y-1.5">
              {(
                [
                  ['rep', 'builder.policyRep', 'builder.policyRepBody'],
                  ['director', 'builder.policyDirector', 'builder.policyDirectorBody'],
                  ['cfo', 'builder.policyCfo', 'builder.policyCfoBody'],
                ] as const
              ).map(([a, title, body]) => {
                const on = a === authority;
                return (
                  <div key={a} className={cn('relative rounded-md border px-3 py-2 transition-all', on ? 'border-primary bg-secondary shadow-sm' : 'border-transparent opacity-60')} data-testid={`policy-${a}`}>
                    {on && <motion.span layoutId="policy-on" className="absolute left-0 top-2 h-[calc(100%-16px)] w-[3px] rounded-r bg-accent" />}
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-primary">{t(title)}</span>
                      {on ? <span className="rounded bg-accent px-1.5 text-[9.5px] font-bold uppercase text-accent-foreground">{t('builder.current')}</span> : <AuthorityBadge authority={a} />}
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">{t(body)}</p>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 rounded-md bg-background px-3 py-2">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t('builder.nextStep')}</div>
              <div className="mt-0.5 text-[12.5px] font-medium text-primary" data-testid="text-next-step">
                {authority === 'director' && hasAuth && !dirty ? t('builder.next.rep') : t(`builder.next.${authority}`)}
              </div>
              {authority === 'director' && <p className="mt-1 text-[11px] text-muted-foreground">{t('builder.sodNote')}</p>}
              <p className="mt-1 text-[11px] text-muted-foreground">{t('builder.finalAlways')}</p>
            </div>
          </Panel>
        </div>
      </div>

      <AlertDialog open={!!confirmClear} onOpenChange={(o) => !o && setConfirmClear(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-[hsl(var(--warning))]" />{t('builder.authClearTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('builder.authClearBody', { n: v?.version ?? 1, name: v?.directorAuth ? personById(v.directorAuth.by).name : '' })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmClear(null);
                finishSave();
              }}
              data-testid="button-confirm-clear-auth"
            >
              {t('builder.authClearConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Row({ label, value, big, accent, testid }: { label: string; value: string; big?: boolean; accent?: boolean; testid: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-primary-foreground/70">{label}</dt>
      <dd className={cn('tnum font-semibold', big && 'text-[19px]', accent && 'text-accent')} data-testid={testid}>
        {value}
      </dd>
    </div>
  );
}

function AuthorityBadgeInverse({ authority }: { authority: Authority }) {
  const { t } = useI18n();
  return (
    <span className={cn('rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider', authority === 'cfo' ? 'border-accent bg-accent text-accent-foreground' : 'border-primary-foreground/30 text-primary-foreground')}>
      {t(`authority.${authority}`)}
    </span>
  );
}

function Banner({ tone, icon, children, action }: { tone: 'neutral' | 'warn' | 'danger'; icon: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'flex items-center gap-3 rounded-md border px-3 py-2 text-[12.5px]',
        tone === 'neutral' && 'border-primary/20 bg-secondary text-primary',
        tone === 'warn' && 'border-accent bg-[hsl(var(--accent-soft))] text-accent-foreground',
        tone === 'danger' && 'border-destructive/30 bg-destructive/5 text-destructive',
      )}
      data-testid={`banner-${tone}`}
    >
      <span className="shrink-0">{icon}</span>
      <span className="flex-1">{children}</span>
      {action}
    </motion.div>
  );
}
