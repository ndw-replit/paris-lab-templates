import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import {
  ArrowRightLeft,
  CheckCircle2,
  Copy,
  FileText,
  GitBranchPlus,
  Inbox,
  Mail,
  Pencil,
  Printer,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AuthorityBadge, EmptyState, Field, GuardedButton, StatusBadge } from '@/components/kit';
import { DecisionDialog, type DecisionTarget } from '@/components/decision-dialogs';
import { customerById, customerRequests, personById, priceList } from '@/data/seed';
import type { Quote, Version } from '@/data/types';
import { useI18n } from '@/i18n';
import { computeTotals, requiredAuthority } from '@/lib/pricing';
import {
  canDecide,
  canDirectorAuth,
  canDuplicate,
  canEdit,
  canNewVersion,
  canSubmit,
  directorAuthState,
  latestVersion,
  roleCheck,
} from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

export type DrawerTab = 'request' | 'versions' | 'output';

export function QuoteDrawer({ quoteId, tab, onTab, onClose }: { quoteId: string | null; tab: DrawerTab; onTab: (t: DrawerTab) => void; onClose: () => void }) {
  const ws = useWorkspace();
  const quote = quoteId ? ws.state.quotes.find((q) => q.id === quoteId) : undefined;
  return (
    <Sheet open={!!quote} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-[min(780px,96vw)] flex-col gap-0 overflow-hidden border-l-card-border bg-background p-0 sm:max-w-none">
        {quote && <DrawerBody quote={quote} tab={tab} onTab={onTab} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function DrawerBody({ quote, tab, onTab, onClose }: { quote: Quote; tab: DrawerTab; onTab: (t: DrawerTab) => void; onClose: () => void }) {
  const { t, fmt } = useI18n();
  const ws = useWorkspace();
  const [, navigate] = useLocation();
  const [decision, setDecision] = useState<DecisionTarget | null>(null);
  const me = ws.me;
  const v = latestVersion(quote);
  const customer = customerById(quote.customerId);
  const totals = computeTotals(v.lines, v.discountPercent, v.termYears);
  const authority = requiredAuthority(v.discountPercent);

  const editCheck = canEdit(me, v);
  const nvCheck = canNewVersion(me, quote);
  const dupCheck = canDuplicate(me);
  const submitCheck = canSubmit(me, v);
  const approveCheck = canDecide(me, v, 'approveQuote');
  const rejectCheck = canDecide(me, v, 'rejectQuote');
  const dirCheck = canDirectorAuth(me, v);
  const sod = [approveCheck, dirCheck].find((c) => c.sod);

  return (
    <>
      <div className="border-b bg-card px-6 pb-4 pt-5">
        <div className="flex items-start justify-between gap-4 pr-8">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <span className="tnum">{quote.id}</span>
              <span>·</span>
              <span>{t('common.versionN', { n: v.version })}</span>
              <span>·</span>
              <span>{customer?.site}</span>
            </div>
            <SheetTitle className="mt-1 truncate text-xl font-semibold text-primary" data-testid="text-drawer-customer">
              {customer?.name}
            </SheetTitle>
            <SheetDescription className="mt-0.5 text-[12px]">
              {t('common.owner')}: {personById(quote.ownerId).name} · {t('common.created')} {fmt.date(quote.createdAt)}
            </SheetDescription>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <AuthorityBadge authority={authority} />
            <StatusBadge status={v.status} />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-px overflow-hidden rounded-md border bg-border">
          {[
            [t('totals.annualList'), fmt.money(totals.annualList)],
            [t('totals.discount'), `${fmt.percent(v.discountPercent)}`],
            [t('totals.annualNet'), fmt.money(totals.annualNet)],
            [`${t('totals.termNet')} · ${fmt.years(v.termYears)}`, fmt.money(totals.termNet)],
          ].map(([k, val]) => (
            <div key={k} className="bg-background px-3 py-2">
              <div className="truncate text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{k}</div>
              <div className="tnum text-[15px] font-semibold text-primary">{val}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <GuardedButton size="sm" check={editCheck} onClick={() => navigate(`/builder/${quote.id}`)} data-testid="button-edit-quote">
            <Pencil className="mr-1.5 h-3.5 w-3.5" />
            {t('drawer.edit')}
          </GuardedButton>
          <GuardedButton
            size="sm"
            variant="outline"
            check={submitCheck}
            onClick={() => {
              const r = ws.submit(quote.id);
              toast.success(t('dialog.submittedToast'), { description: t('dialog.submittedBody', { record: r }) });
            }}
            data-testid="button-submit-quote"
          >
            <Send className="mr-1.5 h-3.5 w-3.5" />
            {t('drawer.submit')}
          </GuardedButton>
          <GuardedButton
            size="sm"
            variant="outline"
            check={nvCheck}
            onClick={() => {
              const r = ws.newVersion(quote.id);
              toast.success(t('dialog.newVersionToast'), { description: t('dialog.newVersionBody', { record: r }) });
              onTab('versions');
            }}
            data-testid="button-new-version"
          >
            <GitBranchPlus className="mr-1.5 h-3.5 w-3.5" />
            {t('drawer.newVersion')}
          </GuardedButton>
          <GuardedButton
            size="sm"
            variant="outline"
            check={dupCheck}
            onClick={() => {
              const r = ws.duplicate(quote.id);
              toast.success(t('dialog.duplicateToast'), { description: t('dialog.duplicateBody', { record: r.record }) });
              navigate(`/quotes?open=${r.quoteId}&tab=versions`);
            }}
            data-testid="button-duplicate-quote"
          >
            <Copy className="mr-1.5 h-3.5 w-3.5" />
            {t('drawer.duplicate')}
          </GuardedButton>
          <div className="mx-1 w-px self-stretch bg-border" />
          {requiredAuthority(v.discountPercent) === 'director' && v.status === 'draft' && (
            <GuardedButton size="sm" variant="outline" check={dirCheck} onClick={() => setDecision({ kind: 'director', quoteId: quote.id })} data-testid="button-director-auth">
              <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
              {t('approvals.authorise')}
            </GuardedButton>
          )}
          {v.status === 'submitted' && (
            <>
              <GuardedButton size="sm" variant="outline" check={approveCheck} onClick={() => setDecision({ kind: 'approve', quoteId: quote.id })} data-testid="button-approve">
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                {t('approvals.approve')}
              </GuardedButton>
              <GuardedButton size="sm" variant="outline" check={rejectCheck} onClick={() => setDecision({ kind: 'reject', quoteId: quote.id })} data-testid="button-reject">
                <XCircle className="mr-1.5 h-3.5 w-3.5" />
                {t('approvals.reject')}
              </GuardedButton>
            </>
          )}
        </div>
        {sod && sod.reason && (
          <div className="mt-3 flex items-start gap-2 rounded-md border border-accent bg-[hsl(var(--accent-soft))] px-3 py-2 text-[12px] text-accent-foreground" data-testid="banner-sod">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t(sod.reason)}
          </div>
        )}
      </div>

      <Tabs value={tab} onValueChange={(x) => onTab(x as DrawerTab)} className="flex min-h-0 flex-1 flex-col">
        <TabsList className="mx-6 mt-3 w-fit">
          <TabsTrigger value="request" data-testid="tab-request">{t('drawer.tabRequest')}</TabsTrigger>
          <TabsTrigger value="versions" data-testid="tab-versions">
            {t('drawer.tabVersions')} <span className="ml-1.5 rounded bg-primary/10 px-1 text-[10px] tnum">{quote.versions.length}</span>
          </TabsTrigger>
          <TabsTrigger value="output" data-testid="tab-output">{t('drawer.tabOutput')}</TabsTrigger>
        </TabsList>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8 pt-4">
          <TabsContent value="request" className="mt-0">
            <RequestTab quote={quote} />
          </TabsContent>
          <TabsContent value="versions" className="mt-0">
            <VersionsTab quote={quote} />
          </TabsContent>
          <TabsContent value="output" className="mt-0">
            <OutputTab quote={quote} onClose={onClose} />
          </TabsContent>
        </div>
      </Tabs>
      <DecisionDialog target={decision} onClose={() => setDecision(null)} />
    </>
  );
}

function RequestTab({ quote }: { quote: Quote }) {
  const { t, fmt } = useI18n();
  const req = customerRequests.find((r) => r.id === quote.requestId);
  if (!req) return <EmptyState icon={<Inbox className="h-5 w-5" />} title={t('drawer.noRequest')} body={t('drawer.noRequestBody')} />;
  return (
    <motion.article initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-lg border bg-card" data-testid="card-request">
      <div className="flex items-center gap-2 border-b bg-secondary/50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-primary">
        {req.source === 'gmail' ? <Mail className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
        {req.source === 'gmail' ? t('drawer.sourceGmail') : t('drawer.sourceHubspot')}
      </div>
      <dl className="grid grid-cols-[80px_1fr] gap-x-3 gap-y-1 border-b px-4 py-3 text-[12.5px]">
        <dt className="text-muted-foreground">{t('drawer.from')}</dt>
        <dd className="font-medium">{req.from}</dd>
        <dt className="text-muted-foreground">{t('drawer.to')}</dt>
        <dd>{req.to}</dd>
        <dt className="text-muted-foreground">{t('drawer.date')}</dt>
        <dd className="tnum">{req.date.replace('T', ' ').slice(0, 16)}<span className="ml-2 text-muted-foreground">({fmt.dateTime(req.date)})</span></dd>
        <dt className="text-muted-foreground">{t('drawer.subject')}</dt>
        <dd className="font-semibold text-primary">{req.subject}</dd>
      </dl>
      <p className="whitespace-pre-wrap px-4 py-4 text-[13.5px] leading-relaxed text-foreground" data-testid="text-request-body">{req.body}</p>
    </motion.article>
  );
}

function VersionCard({ quote, v, i }: { quote: Quote; v: Version; i: number }) {
  const { t, fmt } = useI18n();
  const totals = computeTotals(v.lines, v.discountPercent, v.termYears);
  const das = directorAuthState(v);
  const isLatest = v.version === quote.versions.length;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05 }}
      className={cn('rounded-lg border bg-card', isLatest && 'border-primary/30 shadow-[0_0_0_3px_hsl(var(--primary)/0.05)]')}
      data-testid={`card-version-${v.version}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="rounded bg-primary px-1.5 py-0.5 text-[11px] font-bold text-primary-foreground tnum">v{v.version}</span>
          {isLatest && <span className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t('common.latest')}</span>}
          <StatusBadge status={v.status} />
          <AuthorityBadge authority={requiredAuthority(v.discountPercent)} />
        </div>
        <div className="tnum text-[12px] text-muted-foreground">
          {fmt.money(totals.annualList)} · <span className="font-semibold text-primary">{fmt.percent(v.discountPercent)}</span> · {fmt.money(totals.annualNet)} / {fmt.years(v.termYears)}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 px-4 py-3 text-[12px]">
        <div className="space-y-0.5 text-muted-foreground">
          <div>{t('drawer.createdBy', { name: personById(v.createdBy).name, date: fmt.dateTime(v.createdAt) })}</div>
          <div>{t('drawer.lastEdited', { name: personById(v.lastEditedBy).name, date: fmt.dateTime(v.lastEditedAt) })}</div>
          {v.submitted && <div>{t('drawer.submittedBy', { name: personById(v.submitted.by).name, date: fmt.dateTime(v.submitted.at) })}</div>}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">{t('drawer.directorAuth')}</span>
            <span className={cn('font-medium', das === 'pending' && 'text-[hsl(var(--warning))]', das === 'recorded' && 'text-[hsl(var(--success))]')}>
              {das === 'recorded' && v.directorAuth
                ? t('drawer.recordedBy', { name: personById(v.directorAuth.by).name, date: fmt.date(v.directorAuth.at) })
                : das === 'pending'
                  ? t('drawer.pending')
                  : t('drawer.notRequired')}
            </span>
          </div>
          {requiredAuthority(v.discountPercent) === 'cfo' && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">{t('drawer.cfoAuth')}</span>
              <span className={cn('font-medium', v.cfoDiscountAuth ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--warning))]')}>
                {v.cfoDiscountAuth
                  ? t('drawer.cfoAuthValue', { name: personById(v.cfoDiscountAuth.by).name, p: fmt.percent(v.cfoDiscountAuth.percent), date: fmt.date(v.cfoDiscountAuth.at) })
                  : t('drawer.pending')}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">{t('drawer.decision')}</span>
            <span className="font-medium">
              {v.decision
                ? t(v.decision.outcome === 'approved' ? 'drawer.approvedBy' : 'drawer.rejectedBy', { name: personById(v.decision.by).name, date: fmt.date(v.decision.at) })
                : v.status === 'submitted'
                  ? t('drawer.awaiting')
                  : t('drawer.notSubmitted')}
            </span>
          </div>
        </div>
      </div>
      {v.decision?.reason && (
        <div className="mx-4 mb-3 rounded-md border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-[12px]">
          <span className="font-semibold text-destructive">{t('drawer.reason')}: </span>
          {v.decision.reason}
        </div>
      )}
      {!v.decision && v.previousRejection && (
        <div className="mx-4 mb-3 rounded-md border-l-2 border-muted-foreground/40 bg-muted px-3 py-2 text-[12px] text-muted-foreground">
          {t('drawer.previousRejection', { name: personById(v.previousRejection.by).name, date: fmt.date(v.previousRejection.at) })}: “{v.previousRejection.reason}”
        </div>
      )}
      <table className="w-full border-t text-[12px]">
        <tbody>
          {totals.lines.map((l) => (
            <tr key={l.priceItemId} className="border-b border-border/50 last:border-0">
              <td className="px-4 py-1.5">{t(`service.${l.priceItemId}`)}</td>
              <td className="tnum px-2 py-1.5 text-right text-muted-foreground">
                {fmt.number(l.quantity)} × {fmt.money(l.unitPrice)}
              </td>
              <td className="tnum px-4 py-1.5 text-right font-medium">{fmt.money(l.annualTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </motion.div>
  );
}

function VersionsTab({ quote }: { quote: Quote }) {
  const { t } = useI18n();
  const versions = [...quote.versions].reverse();
  return (
    <div className="space-y-4">
      <CompareVersions quote={quote} />
      {versions.map((v, i) => (
        <VersionCard key={v.version} quote={quote} v={v} i={i} />
      ))}
      <p className="text-center text-[11px] text-muted-foreground">{t('builder.finalAlways')}</p>
    </div>
  );
}

function CompareVersions({ quote }: { quote: Quote }) {
  const { t, fmt } = useI18n();
  const n = quote.versions.length;
  const [a, setA] = useState(Math.max(1, n - 1));
  const [b, setB] = useState(n);
  useEffect(() => {
    setA(Math.max(1, n - 1));
    setB(n);
  }, [n, quote.id]);

  const rows = useMemo(() => {
    const va = quote.versions[a - 1];
    const vb = quote.versions[b - 1];
    if (!va || !vb) return [];
    const ta = computeTotals(va.lines, va.discountPercent, va.termYears);
    const tb = computeTotals(vb.lines, vb.discountPercent, vb.termYears);
    const out: { label: string; a: string; b: string; changed: boolean; strong?: boolean }[] = [];
    for (const item of priceList) {
      const la = va.lines.find((l) => l.priceItemId === item.id);
      const lb = vb.lines.find((l) => l.priceItemId === item.id);
      if (!la && !lb) continue;
      out.push({
        label: t(`service.${item.id}`),
        a: la ? `${fmt.number(la.quantity)} · ${fmt.money(la.quantity * item.unitPrice)}` : '—',
        b: lb ? `${fmt.number(lb.quantity)} · ${fmt.money(lb.quantity * item.unitPrice)}` : '—',
        changed: (la?.quantity ?? -1) !== (lb?.quantity ?? -1),
      });
    }
    const m = (label: string, x: string, y: string, strong = false) => out.push({ label, a: x, b: y, changed: x !== y, strong });
    m(t('totals.discount'), fmt.percent(va.discountPercent), fmt.percent(vb.discountPercent), true);
    m(t('totals.term'), fmt.years(va.termYears), fmt.years(vb.termYears));
    m(t('totals.annualList'), fmt.money(ta.annualList), fmt.money(tb.annualList));
    m(t('totals.annualSaving'), fmt.money(ta.annualSaving), fmt.money(tb.annualSaving));
    m(t('totals.annualNet'), fmt.money(ta.annualNet), fmt.money(tb.annualNet), true);
    m(t('totals.termNet'), fmt.money(ta.termNet), fmt.money(tb.termNet), true);
    m(t('quotes.col.status'), t(`status.${va.status}`), t(`status.${vb.status}`));
    return out;
  }, [a, b, quote, fmt, t]);

  const changed = rows.filter((r) => r.changed).length;

  return (
    <div className="rounded-lg border bg-card" data-testid="panel-compare">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-primary">
          <ArrowRightLeft className="h-3.5 w-3.5" />
          {t('drawer.compare')}
        </div>
        {n > 1 && (
          <div className="flex items-center gap-2">
            {[
              [a, setA, 'select-compare-a'],
              [b, setB, 'select-compare-b'],
            ].map(([val, set, id], idx) => (
              <div key={id as string} className="flex items-center gap-2">
                {idx === 1 && <span className="text-muted-foreground">→</span>}
                <Select value={String(val)} onValueChange={(x) => (set as (n: number) => void)(Number(x))}>
                  <SelectTrigger className="h-7 w-[72px] bg-background text-xs" data-testid={id as string}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {quote.versions.map((v) => (
                      <SelectItem key={v.version} value={String(v.version)}>
                        v{v.version}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
            <span className="rounded-full bg-accent/30 px-2 py-0.5 text-[10.5px] font-semibold text-accent-foreground">{t('drawer.changes', { n: changed })}</span>
          </div>
        )}
      </div>
      {n < 2 ? (
        <p className="px-4 py-3 text-[12px] text-muted-foreground">{t('drawer.compareNeedTwo')}</p>
      ) : (
        <table className="w-full text-[12px]">
          <thead>
            <tr className="border-b text-[10.5px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-1.5 text-left font-semibold">{t('drawer.compareService')}</th>
              <th className="px-3 py-1.5 text-right font-semibold">v{a}</th>
              <th className="px-4 py-1.5 text-right font-semibold">v{b}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className={cn('border-b border-border/50 last:border-0', r.changed && 'bg-accent/10')}>
                <td className={cn('px-4 py-1.5', r.strong && 'font-semibold text-primary')}>{r.label}</td>
                <td className={cn('tnum px-3 py-1.5 text-right', r.changed ? 'text-muted-foreground line-through decoration-muted-foreground/40' : 'text-muted-foreground')}>{r.a}</td>
                <td className={cn('tnum px-4 py-1.5 text-right', r.changed ? 'font-semibold text-primary' : 'text-muted-foreground')}>{r.b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function OutputTab({ quote, onClose }: { quote: Quote; onClose: () => void }) {
  const { t, fmt } = useI18n();
  const ws = useWorkspace();
  const [, navigate] = useLocation();
  const v = latestVersion(quote);
  const das = directorAuthState(v);
  const empty = !v.scopeSummary && !v.discountRationale;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">{t('drawer.outputOf', { n: v.version })}</div>
        <GuardedButton
          size="sm"
          check={roleCheck(ws.me, 'openPrintView')}
          onClick={() => {
            onClose();
            navigate(`/quotes/${quote.id}/print/${v.version}`);
          }}
          data-testid="button-open-print"
        >
          <Printer className="mr-1.5 h-3.5 w-3.5" />
          {t('drawer.openPrint')}
        </GuardedButton>
      </div>
      {empty ? (
        <EmptyState icon={<Sparkles className="h-5 w-5" />} title={t('drawer.noProposalText')} />
      ) : (
        <div className="space-y-3">
          {[
            [t('drawer.scopeSummary'), v.scopeSummary],
            [t('drawer.discountRationale'), v.discountRationale],
          ].map(([k, val]) => (
            <div key={k} className="rounded-lg border bg-card px-4 py-3">
              <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{k}</div>
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{val || '—'}</p>
            </div>
          ))}
          {v.ai && (
            <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Sparkles className="h-3 w-3" /> {t('drawer.aiNote', { model: v.ai.model })}
            </p>
          )}
        </div>
      )}
      <div className="rounded-lg border bg-card">
        <div className="border-b px-4 py-2 text-[13px] font-semibold text-primary">{t('drawer.approvalStatus')}</div>
        <div className="grid grid-cols-2 gap-4 px-4 py-3">
          <Field label={t('quotes.col.status')}>
            <StatusBadge status={v.status} />
          </Field>
          <Field label={t('drawer.decision')}>
            {v.decision
              ? t(v.decision.outcome === 'approved' ? 'drawer.approvedBy' : 'drawer.rejectedBy', { name: personById(v.decision.by).name, date: fmt.dateTime(v.decision.at) })
              : v.status === 'submitted'
                ? t('drawer.awaiting')
                : t('drawer.notSubmitted')}
          </Field>
          <Field label={t('drawer.directorAuth')}>
            {das === 'recorded' && v.directorAuth
              ? t('drawer.recordedBy', { name: personById(v.directorAuth.by).name, date: fmt.dateTime(v.directorAuth.at) })
              : das === 'pending'
                ? t('drawer.pending')
                : t('drawer.notRequired')}
          </Field>
          <Field label={t('drawer.cfoAuth')}>
            {v.cfoDiscountAuth
              ? t('drawer.cfoAuthValue', { name: personById(v.cfoDiscountAuth.by).name, p: fmt.percent(v.cfoDiscountAuth.percent), date: fmt.dateTime(v.cfoDiscountAuth.at) })
              : requiredAuthority(v.discountPercent) === 'cfo'
                ? t('drawer.pending')
                : t('drawer.notRequired')}
          </Field>
        </div>
      </div>
      {v.makerNotes && (
        <div className="rounded-lg border border-dashed px-4 py-3 text-[12.5px]">
          <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t('drawer.makerNotes')}</div>
          {v.makerNotes}
        </div>
      )}
    </div>
  );
}
