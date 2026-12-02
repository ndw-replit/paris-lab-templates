import { useMemo } from 'react';
import { useLocation, useSearch, Link } from 'wouter';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import { PageHeader, ApprovalBadge, DueLabel, PersonChip, EmptyState } from '@/components/common';
import { PacketEditor } from '@/components/packet-editor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { gapColumn, isPassingNow } from '@/lib/rules';
import type { Column, Gap } from '@/lib/types';
import { daysLate } from '@/lib/dates';
import { cn } from '@/lib/utils';
import { Inbox, FileCheck2, CircleDashed, CheckCheck, Paperclip, ExternalLink, RefreshCw } from 'lucide-react';

const COLS: { id: Column; icon: typeof Inbox; tone: string }[] = [
  { id: 'open', icon: CircleDashed, tone: 'bg-bad' },
  { id: 'evidence_received', icon: Paperclip, tone: 'bg-brand-accent' },
  { id: 'resolved', icon: CheckCheck, tone: 'bg-ok' },
];

function GapCard({ gap, onOpen, i, active }: { gap: Gap; onOpen: () => void; i: number; active: boolean }) {
  const { t, tk } = useI18n();
  const store = useStore();
  const sup = store.supplier(gap.supplierId)!;
  const late = daysLate(gap.dueDate);
  const passing = isPassingNow(gap, store.summary);
  return (
    <button
      onClick={onOpen}
      data-testid={'card-gap-' + gap.id}
      className={cn(
        'group w-full rounded-md border bg-card p-3 text-left shadow-[0_1px_0_hsl(var(--border))] transition-all duration-200 hover:-translate-y-px hover:border-primary/30 hover:shadow-md rise',
        active ? 'border-primary/50 ring-2 ring-primary/10' : 'border-card-border',
        late > 0 && !gap.resolvedAt && 'border-l-[3px] border-l-bad',
      )}
      style={{ animationDelay: i * 45 + 'ms' }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{sup.name}</div>
          <div className="id-mono text-muted-foreground">{sup.id} · {gap.id}</div>
        </div>
        <ApprovalBadge status={gap.packet.approvalStatus} />
      </div>
      <div className="mt-2.5 text-[13px] text-foreground/85">{tk('gapTitle.' + gap.rule + '.' + gap.issue)}</div>
      {passing && <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-ok"><RefreshCw className="size-3" />{t('gap.passingNow')}</div>}
      {gap.packet.approvalStatus === 'rejected' && gap.packet.rejectionReason && <div className="mt-1.5 line-clamp-2 rounded bg-bad/5 px-2 py-1 text-[11px] text-bad">{gap.packet.rejectionReason}</div>}
      <div className="mt-3 flex items-end justify-between border-t border-border/60 pt-2">
        <PersonChip id={gap.ownerId} />
        <DueLabel due={gap.dueDate} done={!!gap.resolvedAt} />
      </div>
    </button>
  );
}

export default function Remediation() {
  const { t, tk } = useI18n();
  const store = useStore();
  const search = useSearch();
  const [, navigate] = useLocation();
  const gapId = new URLSearchParams(search).get('gap');
  const columns = useMemo(() => {
    const m: Record<Column, Gap[]> = { open: [], evidence_received: [], resolved: [] };
    for (const g of store.state.gaps) m[gapColumn(g)].push(g);
    for (const k of Object.keys(m) as Column[]) m[k].sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id));
    return m;
  }, [store.state.gaps]);
  const selected = gapId ? store.state.gaps.find((g) => g.id === gapId) : undefined;
  const sup = selected ? store.supplier(selected.supplierId) : undefined;
  const late = store.state.gaps.filter((g) => !g.resolvedAt && daysLate(g.dueDate) > 0).length;

  return (
    <div>
      <PageHeader
        title={t('board.title')}
        subtitle={t('board.subtitle', { open: columns.open.length + columns.evidence_received.length, late })}
      />
      <p className="-mt-3 mb-4 text-xs text-muted-foreground">{t('board.derivedNote')}</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {COLS.map((c) => (
          <div key={c.id} className="flex min-h-[420px] flex-col rounded-lg border border-border/70 bg-muted/40" data-testid={'column-' + c.id}>
            <div className="flex items-center gap-2 px-3 py-2.5">
              <span className={cn('size-2 rounded-full', c.tone)} />
              <span className="text-[13px] font-semibold">{tk('column.' + c.id)}</span>
              <span className="rounded bg-card px-1.5 text-[11px] font-semibold tabular text-muted-foreground">{columns[c.id].length}</span>
            </div>
            <div className="flex-1 space-y-2 px-2 pb-2">
              {columns[c.id].map((g, i) => <GapCard key={g.id} gap={g} i={i} active={g.id === gapId} onOpen={() => navigate('/remediation?gap=' + g.id)} />)}
              {columns[c.id].length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border px-4 py-10 text-center">
                  <c.icon className="mb-2 size-5 text-muted-foreground/60" />
                  <div className="text-xs font-medium text-muted-foreground">{tk('board.empty.' + c.id)}</div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      {store.state.gaps.length === 0 && <EmptyState icon={<FileCheck2 />} title={t('board.noneTitle')} body={t('board.noneBody')} />}

      <Sheet open={!!selected} onOpenChange={(o) => !o && navigate('/remediation')}>
        <SheetContent side="right" className="w-full overflow-y-auto bg-card sm:max-w-[600px]" data-testid="panel-gap-detail">
          {selected && sup && (
            <>
              <SheetHeader className="mb-4 space-y-1 text-left">
                <div className="eyebrow">{tk('gapTitle.' + selected.rule + '.' + selected.issue)}</div>
                <SheetTitle className="text-lg">{sup.name}</SheetTitle>
                <SheetDescription asChild>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="id-mono">{sup.id}</span>
                    <Link href={'/suppliers?supplier=' + sup.id} className="inline-flex items-center gap-1 text-primary hover:underline" data-testid="link-open-supplier">{t('board.openSupplier')}<ExternalLink className="size-3" /></Link>
                  </div>
                </SheetDescription>
              </SheetHeader>
              <PacketEditor gap={selected} />
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
