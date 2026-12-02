import { useEffect, useMemo, useState } from 'react';
import { useSearch } from 'wouter';
import { CalendarClock, CheckCircle2, ChevronRight, Inbox, LibraryBig, Lock, XCircle } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { sodBlock } from '@/lib/workflow';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { Article, ChangeRequest, ItemStatus } from '@/store/types';
import { EmptyState, KV, Note, PageHeader, Panel, Ref, SodBanner, SortHead, StatusBadge, compare, useSort, type SortDir } from '@/components/common';
import { DecisionButtons, ItemStatusBadge, RecordHistory } from '@/components/governance';

type Row = { kind: 'article'; item: Article } | { kind: 'change_request'; item: ChangeRequest };
type SortKey = 'type' | 'ref' | 'author' | 'window' | 'status' | 'submitted';

export default function ReviewQueue() {
  const { t, window: win, dateTime } = useI18n();
  const { state } = useStore();
  const search = useSearch();
  const [type, setType] = useState<'all' | 'article' | 'change_request'>('all');
  const [status, setStatus] = useState<'all' | ItemStatus>('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'submitted', dir: 'desc' });
  const onSort = useSort(sort, setSort);
  const [openRef, setOpenRef] = useState<string | null>(null);

  useEffect(() => {
    const o = new URLSearchParams(search).get('open');
    if (o) setOpenRef(o);
  }, [search]);

  const all: Row[] = useMemo(
    () => [
      ...state.articles.filter((a) => a.status !== 'draft').map((item) => ({ kind: 'article' as const, item })),
      ...state.changeRequests.filter((c) => c.status !== 'draft').map((item) => ({ kind: 'change_request' as const, item })),
    ],
    [state.articles, state.changeRequests],
  );

  const keyOf = (r: Row, k: SortKey): string => {
    switch (k) {
      case 'type': return r.kind;
      case 'ref': return r.item.ref;
      case 'author': return r.item.createdBy;
      case 'window': return r.kind === 'change_request' ? r.item.requestedWindow.date + r.item.requestedWindow.start : '';
      case 'status': return r.item.status;
      case 'submitted': return r.item.submittedAt ?? '';
    }
  };

  const rows = all
    .filter((r) => (type === 'all' || r.kind === type) && (status === 'all' || r.item.status === status))
    .sort((a, b) => compare(keyOf(a, sort.key), keyOf(b, sort.key), sort.dir));

  const counts = {
    submitted: all.filter((r) => r.item.status === 'submitted').length,
    approved: all.filter((r) => r.item.status === 'approved').length,
    rejected: all.filter((r) => r.item.status === 'rejected').length,
  };
  const open = all.find((r) => r.item.ref === openRef) ?? null;

  return (
    <div className="space-y-5">
      <PageHeader title={t.review.title} subtitle={t.review.subtitle} />

      <div className="rise rise-1 grid grid-cols-3 gap-3">
        {(['submitted', 'approved', 'rejected'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(status === s ? 'all' : s)}
            data-testid={`card-status-${s}`}
            className={cn('flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all hover:-translate-y-0.5', status === s ? 'border-primary bg-primary text-primary-foreground' : 'border-card-border bg-card hover:border-primary/30')}
          >
            <div>
              <div className={cn('text-[11px] font-semibold uppercase tracking-[0.08em]', status === s ? 'text-accent' : 'text-muted-foreground')}>{s === 'submitted' ? t.review.pending : t.status[s]}</div>
              <div className="mt-1 text-2xl font-semibold tabular">{counts[s]}</div>
            </div>
            {s === 'submitted' ? <Inbox className="h-5 w-5 opacity-50" /> : s === 'approved' ? <CheckCircle2 className="h-5 w-5 opacity-50" /> : <XCircle className="h-5 w-5 opacity-50" />}
          </button>
        ))}
      </div>

      <Panel className="rise rise-2" bodyClassName="p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
            <SelectTrigger className="h-9 w-[220px]" data-testid="select-type-filter"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.review.colType}: {t.common.all}</SelectItem>
              <SelectItem value="article">{t.review.typeArticle}</SelectItem>
              <SelectItem value="change_request">{t.review.typeRequest}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
            <SelectTrigger className="h-9 w-[180px]" data-testid="select-review-status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.status}: {t.common.all}</SelectItem>
              {(['submitted', 'approved', 'rejected'] as const).map((s) => <SelectItem key={s} value={s}>{t.status[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          {(type !== 'all' || status !== 'all') && (
            <Button variant="ghost" size="sm" onClick={() => { setType('all'); setStatus('all'); }}>{t.common.clearFilters}</Button>
          )}
          <span className="ml-auto text-xs text-muted-foreground">{fmt(t.common.rows, { count: rows.length })}</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={Inbox} title={t.review.emptyTitle} body={t.review.emptyBody} />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left">
                <th className="px-4 py-2.5"><SortHead label={t.review.colType} k="type" sort={sort} onSort={onSort} /></th>
                <th className="px-3 py-2.5"><SortHead label={t.common.reference} k="ref" sort={sort} onSort={onSort} /></th>
                <th className="px-3 py-2.5"><SortHead label={t.common.author} k="author" sort={sort} onSort={onSort} /></th>
                <th className="px-3 py-2.5"><SortHead label={t.review.colWindow} k="window" sort={sort} onSort={onSort} /></th>
                <th className="px-3 py-2.5"><SortHead label={t.common.status} k="status" sort={sort} onSort={onSort} /></th>
                <th className="px-3 py-2.5"><SortHead label={t.review.colSubmitted} k="submitted" sort={sort} onSort={onSort} /></th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.item.ref} onClick={() => setOpenRef(r.item.ref)} className="group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-secondary/40" data-testid={`row-review-${r.item.ref}`}>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-2 text-[13px]">
                      {r.kind === 'article' ? <LibraryBig className="h-4 w-4 text-muted-foreground" /> : <CalendarClock className="h-4 w-4 text-muted-foreground" />}
                      {r.kind === 'article' ? t.review.typeArticle : t.review.typeRequest}
                    </span>
                  </td>
                  <td className="px-3 py-3"><Ref>{r.item.ref}</Ref></td>
                  <td className="px-3 py-3 text-muted-foreground">{r.item.createdBy}</td>
                  <td className="px-3 py-3 tabular">{r.kind === 'change_request' ? win(r.item.requestedWindow) : ''}</td>
                  <td className="px-3 py-3"><ItemStatusBadge status={r.item.status} /></td>
                  <td className="px-3 py-3 tabular text-muted-foreground">{r.item.submittedAt ? dateTime(r.item.submittedAt) : ''}</td>
                  <td className="pr-3"><ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpenRef(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-[600px]">
          {open && <ReviewDetail row={open} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function ReviewDetail({ row }: { row: Row }) {
  const { t, window: win, dateTime } = useI18n();
  const { state, person } = useStore();
  const item = row.item;
  const sod = item.status === 'submitted' ? sodBlock(item, person) : null;
  const history = state.audit.filter((e) => e.recordType === row.kind && e.recordRef === item.ref);
  const booking = row.kind === 'change_request' ? state.bookings.find((b) => b.ref === row.item.bookingRef) : undefined;

  return (
    <div className="flex min-h-full flex-col">
      <SheetHeader className="space-y-2 border-b border-border bg-card px-6 py-5 text-left">
        <div className="flex items-center gap-2">
          <Ref>{item.ref}</Ref>
          <ItemStatusBadge status={item.status} />
          <StatusBadge tone="neutral">{row.kind === 'article' ? t.review.typeArticle : t.review.typeRequest}</StatusBadge>
        </div>
        <SheetTitle className="text-xl font-semibold tracking-tight text-primary">
          {row.kind === 'article' ? row.item.question : `${row.item.bookingRef} → ${win(row.item.requestedWindow)}`}
        </SheetTitle>
        <SheetDescription asChild>
          <dl className="grid grid-cols-3 gap-3 pt-1">
            <KV label={t.common.createdBy}>{item.createdBy}</KV>
            <KV label={t.common.lastEditedBy}>{item.lastEditedBy}</KV>
            <KV label={t.common.submitted}>{item.submittedAt ? dateTime(item.submittedAt) : '—'}</KV>
          </dl>
        </SheetDescription>
        <div className="flex gap-2 pt-2">
          <DecisionButtons kind={row.kind} item={item} />
        </div>
      </SheetHeader>

      <div className="space-y-3 px-6 pt-4">
        {sod && <SodBanner kind={sod} />}
        {item.status === 'approved' && row.kind === 'article' && <Note icon={CheckCircle2} tone="info">{t.help.approvedNote}</Note>}
        {item.status === 'approved' && row.kind === 'change_request' && <Note icon={CheckCircle2} tone="info">{t.review.vcrApprovedNote}</Note>}
        {item.status === 'rejected' && <Note icon={XCircle} tone="warn">{fmt(t.help.rejectedNote, { reason: item.rejectReason ?? '' })}</Note>}
        {item.decidedBy && item.decidedAt && (
          <p className="text-xs text-muted-foreground">{t.common.decidedBy}: {item.decidedBy} · {dateTime(item.decidedAt)}</p>
        )}
      </div>

      <Tabs defaultValue="details" className="flex-1 px-6 pb-6 pt-4">
        <TabsList>
          <TabsTrigger value="details">{t.review.details}</TabsTrigger>
          <TabsTrigger value="history">{t.help.tabHistory}</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-4 space-y-4">
          {row.kind === 'article' ? (
            <>
              <dl className="grid grid-cols-2 gap-3">
                <KV label={t.fields.topic}>{t.topics[row.item.topic]}</KV>
                <KV label={t.common.author}>{row.item.author}</KV>
              </dl>
              <div>
                <div className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t.review.articleBody}</div>
                <div className="whitespace-pre-wrap rounded-lg border border-border bg-card p-4 text-sm leading-relaxed">{row.item.body || <span className="text-muted-foreground">{t.review.emptyBody2}</span>}</div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground"><Lock className="h-3 w-3" />{t.desk.currentWindow}</div>
                  <div className="mt-1 text-sm font-semibold tabular" data-testid="text-source-window">{booking ? win(booking.window) : win(row.item.currentWindow)}</div>
                </div>
                <div className="rounded-lg border border-primary/25 bg-secondary p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t.desk.requested}</div>
                  <div className="mt-1 text-sm font-semibold tabular text-primary">{win(row.item.requestedWindow)}</div>
                </div>
              </div>
              {booking && (
                <Note icon={Lock}>
                  {fmt(t.review.bookingStill, { booking: booking.ref, window: win(booking.window) })} {t.desk.sourceUnchanged}
                </Note>
              )}
              <dl className="grid grid-cols-2 gap-3">
                <KV label={t.desk.booking}>{row.item.bookingRef}</KV>
                <KV label={t.common.customer}>{booking?.customer ?? '—'}</KV>
                <KV label={t.common.technician}>{booking?.technician ?? '—'}</KV>
                <KV label={t.fields.note}>{row.item.note || '—'}</KV>
              </dl>
              <p className="text-[11px] text-muted-foreground">{t.desk.preferenceNote}</p>
            </>
          )}
        </TabsContent>
        <TabsContent value="history" className="mt-4">
          <RecordHistory entries={history} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
