import { useMemo } from 'react';
import { useLocation, useSearch } from 'wouter';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import { PageHeader, ApprovalBadge, DueLabel, EmptyState, PersonChip } from '@/components/common';
import { ValidityTag } from '@/components/evidence';
import { DecisionPanel } from '@/components/decision';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { ApprovalStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Inbox } from 'lucide-react';

const FILTERS: (ApprovalStatus | 'all')[] = ['submitted', 'draft', 'approved', 'rejected', 'all'];

export default function Review() {
  const { t, tk } = useI18n();
  const store = useStore();
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = new URLSearchParams(search);
  const gapId = params.get('gap');
  const status = (params.get('status') ?? 'submitted') as ApprovalStatus | 'all';
  const reviewDate = store.state.lastRun.reviewDate;
  const setParams = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(search);
    for (const [k, v] of Object.entries(patch)) (v === null ? p.delete(k) : p.set(k, v));
    const s = p.toString();
    navigate('/review' + (s ? '?' + s : ''), { replace: true });
  };
  const rows = useMemo(
    () => store.state.gaps.filter((g) => status === 'all' || g.packet.approvalStatus === status).sort((a, b) => (b.packet.submittedAt ?? '').localeCompare(a.packet.submittedAt ?? '') || a.id.localeCompare(b.id)),
    [store.state.gaps, status],
  );
  const counts = Object.fromEntries(FILTERS.map((f) => [f, f === 'all' ? store.state.gaps.length : store.state.gaps.filter((g) => g.packet.approvalStatus === f).length]));
  const selected = gapId ? store.state.gaps.find((g) => g.id === gapId) : undefined;
  const sup = selected ? store.supplier(selected.supplierId) : undefined;

  return (
    <div>
      <PageHeader title={t('review.title')} subtitle={t('review.subtitle')} />
      <div className="mb-3 flex flex-wrap gap-1 rounded-lg border border-card-border bg-card p-1" role="tablist">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setParams({ status: f === 'submitted' ? null : f })} data-testid={'filter-status-' + f}
            className={cn('flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition', status === f ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground')}>
            {f === 'all' ? t('common.all') : tk('approval.' + f)}
            <span className={cn('rounded px-1 tabular', status === f ? 'bg-primary-foreground/20' : 'bg-muted')}>{counts[f]}</span>
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-lg border border-card-border bg-card">
        {rows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="bg-muted/50">
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2.5 font-medium">{t('field.supplier')}</th>
                  <th className="px-3 py-2.5 font-medium">{t('field.gap')}</th>
                  <th className="px-3 py-2.5 font-medium">{t('field.requestText')}</th>
                  <th className="px-3 py-2.5 font-medium">{t('field.evidence')}</th>
                  <th className="px-3 py-2.5 font-medium">{t('field.dueDate')}</th>
                  <th className="px-3 py-2.5 font-medium">{t('field.author')}</th>
                  <th className="px-3 py-2.5 font-medium">{t('field.approvalStatus')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((g, i) => {
                  const s = store.supplier(g.supplierId)!;
                  return (
                    <tr key={g.id} onClick={() => setParams({ gap: g.id })} className="row-hover cursor-pointer border-b border-border/60 align-top last:border-0 rise" style={{ animationDelay: i * 30 + 'ms' }} data-testid={'row-review-' + g.id}>
                      <td className="px-3 py-2.5"><div className="font-medium">{s.name}</div><div className="id-mono text-muted-foreground">{s.id}</div></td>
                      <td className="px-3 py-2.5 text-xs">{tk('gapTitle.' + g.rule + '.' + g.issue)}</td>
                      <td className="max-w-[280px] px-3 py-2.5 text-xs">
                        {g.packet.requestText ? (<><div className="truncate font-medium">{g.packet.requestSubject}</div><div className="line-clamp-2 text-muted-foreground">{g.packet.requestText}</div></>) : <span className="text-muted-foreground">{t('review.noRequest')}</span>}
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        {g.packet.evidence ? (<><div className="id-mono">{g.packet.evidence.reference}</div><ValidityTag ev={g.packet.evidence} rule={g.rule} reviewDate={reviewDate} /></>) : <span className="text-muted-foreground">{t('review.noEvidence')}</span>}
                      </td>
                      <td className="px-3 py-2.5"><DueLabel due={g.dueDate} done={!!g.resolvedAt} /></td>
                      <td className="px-3 py-2.5"><PersonChip id={g.packet.lastEditedBy} /></td>
                      <td className="px-3 py-2.5"><ApprovalBadge status={g.packet.approvalStatus} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={<Inbox />} title={status === 'submitted' ? t('review.emptyTitle') : t('review.emptyOther')} body={status === 'submitted' ? t('review.emptyBody') : undefined} />
        )}
      </div>
      <Sheet open={!!selected} onOpenChange={(o) => !o && setParams({ gap: null })}>
        <SheetContent side="right" className="w-full overflow-y-auto bg-card sm:max-w-[680px]" data-testid="panel-review-detail">
          {selected && sup && (
            <>
              <SheetHeader className="mb-4 space-y-1 text-left">
                <div className="eyebrow">{t('review.compare')}</div>
                <SheetTitle className="text-lg">{sup.name}</SheetTitle>
                <SheetDescription><span className="id-mono">{sup.id} · {selected.id}</span></SheetDescription>
              </SheetHeader>
              <DecisionPanel gap={selected} />
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
