import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { CheckCircle2, ClipboardCheck, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { AuthorityBadge, EmptyState, GuardedButton, PageHeader, PersonChip, StatusBadge } from '@/components/kit';
import { DecisionDialog, type DecisionTarget } from '@/components/decision-dialogs';
import { personById } from '@/data/seed';
import type { Band, VersionStatus } from '@/data/types';
import { useI18n } from '@/i18n';
import { toRows } from '@/lib/derive';
import { canDecide, canDirectorAuth, directorAuthState, isMakerOf } from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

type StatusFilter = 'actionable' | 'all' | VersionStatus;

export default function ApprovalsPage() {
  const { t, fmt } = useI18n();
  const ws = useWorkspace();
  const [, navigate] = useLocation();
  const [band, setBand] = useState<Band | 'all'>('all');
  const [status, setStatus] = useState<StatusFilter>('actionable');
  const [decision, setDecision] = useState<DecisionTarget | null>(null);
  const me = ws.me;

  const queue = useMemo(
    () => toRows(ws.state.quotes).filter((r) => r.v.status !== 'draft' || r.authority === 'director'),
    [ws.state.quotes],
  );
  const isActionable = (r: (typeof queue)[number]) => r.v.status === 'submitted' || (r.v.status === 'draft' && r.authority === 'director' && !r.v.directorAuth);

  const rows = queue
    .filter((r) => (band === 'all' || r.band === band) && (status === 'all' ? true : status === 'actionable' ? isActionable(r) : r.v.status === status))
    .sort((a, b) => Number(isActionable(b)) - Number(isActionable(a)) || a.updatedAt.localeCompare(b.updatedAt));

  const pending = queue.filter((r) => r.v.status === 'submitted').length;
  const needAuth = queue.filter((r) => r.v.status === 'draft' && r.authority === 'director' && !r.v.directorAuth).length;
  const needCfo = queue.filter((r) => r.v.status === 'submitted' && r.authority === 'cfo').length;
  const decided = queue.reduce(
    (s, r) => s + r.quote.versions.filter((v) => v.decision && v.decision.at.startsWith('2026-11')).length,
    0,
  );

  const relevantForMe = me.role !== 'audit';
  const sodRows = relevantForMe ? rows.filter((r) => isActionable(r) && isMakerOf(me, r.v)) : [];

  const stats = [
    { label: t('approvals.statPending'), n: pending, tone: 'accent' },
    { label: t('approvals.statAuth'), n: needAuth, tone: 'primary' },
    { label: t('approvals.statCfo'), n: needCfo, tone: 'primary' },
    { label: t('approvals.statDecided'), n: decided, tone: 'muted' },
  ];

  return (
    <div>
      <PageHeader title={t('approvals.title')} subtitle={t('approvals.subtitle')} />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className={cn('rounded-lg border bg-card px-4 py-3', s.tone === 'accent' && s.n > 0 && 'border-accent')}>
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{s.label}</div>
            <div className="tnum mt-1 text-[22px] font-semibold text-primary">{s.n}</div>
          </motion.div>
        ))}
      </div>

      {sodRows.length > 0 && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mb-3 flex items-start gap-2.5 rounded-md border border-accent bg-[hsl(var(--accent-soft))] px-3 py-2.5 text-[12.5px] text-accent-foreground" data-testid="banner-sod">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {t('approvals.sodBanner', { n: sodRows.length })}
        </motion.div>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
          <SelectTrigger className="h-9 w-[190px] bg-card text-[12.5px]" data-testid="select-approval-status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="actionable">{t('approvals.filter.actionable')}</SelectItem>
            <SelectItem value="all">{t('quotes.allStatuses')}</SelectItem>
            {(['draft', 'submitted', 'approved', 'rejected'] as const).map((s) => <SelectItem key={s} value={s}>{t(`status.${s}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={band} onValueChange={(v) => setBand(v as Band | 'all')}>
          <SelectTrigger className="h-9 w-[170px] bg-card text-[12.5px]" data-testid="select-approval-band"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('band.all')}</SelectItem>
            {(['low', 'mid', 'high'] as const).map((b) => <SelectItem key={b} value={b}>{t(`band.${b}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="tnum ml-auto text-[12px] text-muted-foreground">{t('quotes.count', { n: rows.length })}</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-card-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-[12.5px]">
            <thead className="border-b bg-secondary/40 text-[10.5px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-semibold">{t('approvals.col.quote')}</th>
                <th className="px-3 py-2 text-left font-semibold">{t('approvals.col.version')}</th>
                <th className="px-3 py-2 text-right font-semibold">{t('approvals.col.discount')}</th>
                <th className="px-3 py-2 text-right font-semibold">{t('approvals.col.net')}</th>
                <th className="px-3 py-2 text-left font-semibold">{t('approvals.col.authority')}</th>
                <th className="px-3 py-2 text-left font-semibold">{t('approvals.col.directorAuth')}</th>
                <th className="px-3 py-2 text-left font-semibold">{t('approvals.col.submitter')}</th>
                <th className="px-3 py-2 text-left font-semibold">{t('approvals.col.status')}</th>
                <th className="px-3 py-2 text-right font-semibold">{t('approvals.col.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const das = directorAuthState(r.v);
                const mine = relevantForMe && isMakerOf(me, r.v) && isActionable(r);
                return (
                  <motion.tr
                    key={r.quote.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.03, 0.3) }}
                    className={cn('border-b border-border/60 last:border-0 hover:bg-muted/40', isActionable(r) && 'bg-[hsl(var(--accent-soft))]/30')}
                    data-testid={`row-approval-${r.quote.id}`}
                  >
                    <td className="px-3 py-2.5">
                      <button className="text-left" onClick={() => navigate(`/quotes?open=${r.quote.id}&tab=versions`)} data-testid={`link-approval-${r.quote.id}`}>
                        <div className="tnum font-semibold text-primary hover:underline">{r.quote.id}</div>
                        <div className="text-[11.5px] text-muted-foreground">{r.customer?.name}</div>
                      </button>
                    </td>
                    <td className="tnum px-3 py-2.5 text-muted-foreground">v{r.v.version}</td>
                    <td className="tnum px-3 py-2.5 text-right font-semibold">{fmt.percent(r.v.discountPercent)}</td>
                    <td className="tnum px-3 py-2.5 text-right">{fmt.money(r.totals.annualNet)}</td>
                    <td className="px-3 py-2.5"><AuthorityBadge authority={r.authority} /></td>
                    <td className="px-3 py-2.5 text-[12px]">
                      {das === 'recorded' && r.v.directorAuth ? (
                        <span className="inline-flex items-center gap-1 text-[hsl(var(--success))]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {t('drawer.recordedBy', { name: personById(r.v.directorAuth.by).name, date: fmt.dateShort(r.v.directorAuth.at) })}
                        </span>
                      ) : das === 'pending' ? (
                        <span className="font-medium text-[hsl(var(--warning))]">{t('drawer.pending')}</span>
                      ) : (
                        <span className="text-muted-foreground">{t('drawer.notRequired')}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {r.v.submitted ? (
                        <div>
                          <PersonChip id={r.v.submitted.by} />
                          <div className="tnum pl-[26px] text-[11px] text-muted-foreground">{fmt.dateShort(r.v.submitted.at)}</div>
                        </div>
                      ) : (
                        <span className="text-[12px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={r.v.status} />
                        {mine && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <ShieldAlert className="h-3.5 w-3.5 text-accent-foreground" data-testid={`icon-sod-${r.quote.id}`} />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs text-xs">{t('approvals.sodRow')}</TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1.5">
                        {r.v.status === 'draft' && r.authority === 'director' && (
                          <GuardedButton size="sm" variant="outline" check={canDirectorAuth(me, r.v)} onClick={() => setDecision({ kind: 'director', quoteId: r.quote.id })} data-testid={`button-authorise-${r.quote.id}`}>
                            <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                            {t('approvals.authorise')}
                          </GuardedButton>
                        )}
                        {r.v.status === 'submitted' && (
                          <>
                            <GuardedButton size="sm" check={canDecide(me, r.v, 'approveQuote')} onClick={() => setDecision({ kind: 'approve', quoteId: r.quote.id })} data-testid={`button-approve-${r.quote.id}`}>
                              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                              {t('approvals.approve')}
                            </GuardedButton>
                            <GuardedButton size="sm" variant="outline" check={canDecide(me, r.v, 'rejectQuote')} onClick={() => setDecision({ kind: 'reject', quoteId: r.quote.id })} data-testid={`button-reject-${r.quote.id}`}>
                              <XCircle className="mr-1 h-3.5 w-3.5" />
                              {t('approvals.reject')}
                            </GuardedButton>
                          </>
                        )}
                        {(r.v.status === 'approved' || r.v.status === 'rejected') && r.v.decision && (
                          <span className="tnum text-[11.5px] text-muted-foreground">
                            {personById(r.v.decision.by).name} · {fmt.dateShort(r.v.decision.at)}
                          </span>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <EmptyState icon={<ClipboardCheck className="h-5 w-5" />} title={t('approvals.emptyTitle')} body={t('approvals.emptyBody')} />}
      </div>
      <p className="mt-3 text-[11.5px] text-muted-foreground">{t('builder.finalAlways')} {t('perm.sodNote')}</p>

      <DecisionDialog target={decision} onClose={() => setDecision(null)} />
    </div>
  );
}
