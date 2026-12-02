import { useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Inbox, Quote, ArrowRight } from 'lucide-react';
import { useT } from '@/i18n/translations';
import { useWorkspace } from '@/store/workspace';
import { personName, type ApprovalStatus } from '@/data/seed';
import { ApprovalDisplay, EmptyState, PageHeader, PersonChip, ReminderCell, RiskBadge, ScheduleCell, usePageTitle } from '@/components/common';
import { ApprovalActions, RenewalNoticeCard } from '@/components/workflow';
import { cn } from '@/lib/utils';

type F = 'submitted' | 'all' | ApprovalStatus;

export default function ReviewPage() {
  usePageTitle('nav.review');
  const ws = useWorkspace();
  const { t, tv } = useT();
  const [filter, setFilter] = useState<F>('submitted');
  const [selId, setSelId] = useState<string | null>(null);

  const rows = useMemo(() => ws.obligations.filter((o) => filter === 'all' || o.status === filter), [ws.obligations, filter]);
  const sel = rows.find((o) => o.id === selId) ?? rows[0];
  const c = sel ? ws.contracts.find((x) => x.id === sel.contractId) : undefined;
  const clause = c?.clauses.find((x) => x.ref === sel?.clauseRef);
  const noticeContract = ws.contracts.find((x) => x.renewalNotice);
  const counts = (s: F) => (s === 'all' ? ws.obligations.length : ws.obligations.filter((o) => o.status === s).length);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow={t('nav.review')} title={t('review.heading')} sub={t('review.sub')} />
      <div className="flex flex-wrap gap-1.5">
        {(['submitted', 'draft', 'approved', 'rejected', 'all'] as F[]).map((f) => (
          <button key={f} onClick={() => { setFilter(f); setSelId(null); }} className={cn('flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors', filter === f ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40')} data-testid={`filter-review-${f}`}>
            {f === 'all' ? t('common.all') : t(`status.${f}`)}
            <span className={cn('rounded-full px-1.5 text-[10.5px] num', filter === f ? 'bg-primary-foreground/20' : 'bg-muted')}>{counts(f)}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
          {rows.length === 0 ? (
            <EmptyState icon={Inbox} title={t('review.empty')} sub={t('review.emptySub')} />
          ) : (
            <table className="w-full text-[12.5px]" data-testid="table-review">
              <thead className="border-b bg-muted/40 text-[11px] font-semibold text-muted-foreground">
                <tr>
                  <th className="px-3 py-2.5 text-left">{t('field.clause')}</th>
                  <th className="hidden px-3 py-2.5 text-left 2xl:table-cell">{t('field.owner')}</th>
                  <th className="px-3 py-2.5 text-left">{t('field.dueOrRecurrence')}</th>
                  <th className="px-3 py-2.5 text-left">{t('field.status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((o) => (
                  <tr key={o.id} onClick={() => setSelId(o.id)} className={cn('row-hover cursor-pointer align-top', sel?.id === o.id && 'bg-secondary/70 shadow-[inset_3px_0_0_hsl(var(--accent))]')} data-testid={`row-review-${o.id}`}>
                    <td className="px-3 py-2.5">
                      <div className="flex items-baseline gap-1.5"><span className="shrink-0 font-mono text-[11.5px] font-semibold text-primary">{o.clauseRef}</span><span className="font-medium">{o.title}</span></div>
                      <div className="text-[11px] text-muted-foreground">{ws.contracts.find((x) => x.id === o.contractId)?.counterparty}</div>
                      <div className="text-[11px] text-muted-foreground">{t('field.author')}: {personName(o.createdBy)}</div>
                      <div className="mt-1 2xl:hidden"><PersonChip id={o.ownerId} /></div>
                    </td>
                    <td className="hidden px-3 py-2.5 2xl:table-cell"><PersonChip id={o.ownerId} /></td>
                    <td className="min-w-[120px] px-3 py-2.5"><ScheduleCell o={o} compact /></td>
                    <td className="whitespace-nowrap px-3 py-2.5"><ApprovalDisplay o={o} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="rounded-xl border bg-card shadow-sm" data-testid="panel-compare">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="text-[13px] font-semibold">{t('review.compare')}</h2>
            {sel && <ApprovalDisplay o={sel} />}
          </div>
          {!sel || !c ? (
            <EmptyState icon={Quote} title={t('review.selectHint')} />
          ) : (
            <motion.div key={sel.id} initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }} className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
                <div className="order-2 2xl:order-1">
                  <div className="eyebrow mb-2">{t('review.record')}</div>
                  <dl className="space-y-2.5 text-[12.5px]">
                    <Row k={t('field.task')} v={<span className="font-medium">{sel.task}</span>} />
                    <Row k={t('field.owner')} v={<PersonChip id={sel.ownerId} />} />
                    <Row k={t('field.scheduleType')} v={t(`sched.${sel.scheduleType}`)} />
                    <Row k={t('field.dueOrRecurrence')} v={<ScheduleCell o={sel} />} />
                    <Row k={t('field.reminderDate')} v={<ReminderCell o={sel} />} />
                    <Row k={t('field.penalty')} v={sel.penalty ?? t('common.notStated')} />
                    <Row k={t('field.risk')} v={<RiskBadge risk={sel.risk} />} />
                    <Row k={t('field.createdBy')} v={personName(sel.createdBy)} />
                    <Row k={t('field.lastEditedBy')} v={personName(sel.lastEditedBy)} />
                  </dl>
                </div>
                <div className="order-1 2xl:order-2">
                  <div className="eyebrow mb-2">{t('review.sourceClause')}</div>
                  <figure className="rounded-lg border-l-[3px] border-accent bg-background p-4" data-testid="text-compare-clause">
                    <p className="font-serif text-[14px] leading-relaxed">
                      <span className="mr-1 font-sans text-[12.5px] font-semibold text-primary">{clause?.ref} {clause?.heading}:</span>
                      {clause?.text}
                    </p>
                    <figcaption className="mt-3 text-[11px] text-muted-foreground">{c.counterparty}</figcaption>
                  </figure>
                  {sel.recurrence && <p className="mt-2 text-[11.5px] text-muted-foreground">{t('field.recurrence')}: {tv(sel.recurrence)}</p>}
                  <button onClick={() => ws.openObligation(sel.id, 'review')} className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline" data-testid="button-open-record">
                    {t('common.open')} <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
              {sel.status === 'rejected' && sel.rejectionReason && (
                <div className="rounded-md bg-[hsl(var(--danger-soft))] p-2.5 text-[12.5px] text-[hsl(var(--danger))]">{t('drawer.rejectedBecause', { reason: sel.rejectionReason })}</div>
              )}
              <div className="border-t pt-4">
                <ApprovalActions o={sel} showSubmit={false} />
              </div>
            </motion.div>
          )}
        </section>
      </div>

      {noticeContract && <RenewalNoticeCard contract={noticeContract} />}
    </div>
  );
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2">
      <dt className="text-muted-foreground">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
