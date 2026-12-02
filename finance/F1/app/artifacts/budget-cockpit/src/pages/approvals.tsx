import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { CheckCircle2, ClipboardList, Eye, FilePen, Hourglass, Inbox, PenLine, X } from 'lucide-react';
import { MONTHS, type Commentary, type MonthId } from '@/data/seed';
import { useI18n } from '@/i18n';
import { useStore } from '@/lib/store';
import { canDecide } from '@/lib/permissions';
import { costCentreById, dueDateFor, flaggedItems, personById, type Row } from '@/lib/finance';
import { isOverdue } from '@/lib/today';
import { PageHeader } from '@/components/page-header';
import { KpiCard } from '@/components/kpi-card';
import { OverdueBadge, StatusBadge, type StatusLike } from '@/components/status-badge';
import { GuardedButton } from '@/components/guarded-button';
import { EmptyState } from '@/components/empty-state';
import { PersonChip } from '@/components/person-chip';
import { RejectDialog } from '@/components/reject-dialog';
import { CommentaryPanel } from '@/components/commentary-panel';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type StatusFilter = 'open' | 'all' | StatusLike;
interface Item { row: Row; month: MonthId; commentary?: Commentary; status: StatusLike }

export default function Approvals() {
  const { t, f } = useI18n();
  const { state, user, approve, reject } = useStore();
  const { toast } = useToast();
  const [month, setMonth] = useState<'all' | MonthId>('2026-10');
  const [status, setStatus] = useState<StatusFilter>('open');
  const [drawer, setDrawer] = useState<{ ccId: string; month: MonthId } | null>(null);
  const [rejecting, setRejecting] = useState<Item | null>(null);

  const all: Item[] = useMemo(
    () => flaggedItems(state.commentaries).map((i) => ({ ...i, status: i.commentary?.status ?? 'not_started' })),
    [state.commentaries],
  );
  const items = all
    .filter((i) => month === 'all' || i.month === month)
    .filter((i) => (status === 'all' ? true : status === 'open' ? i.status !== 'approved' : i.status === status))
    .sort((a, b) => (a.status === 'submitted' ? -1 : 0) - (b.status === 'submitted' ? -1 : 0) || b.month.localeCompare(a.month));

  const count = (s: StatusLike) => all.filter((i) => i.status === s).length;

  const doApprove = (i: Item) => {
    if (!i.commentary) return;
    approve(i.commentary.id);
    toast({ title: t('toast.approvedTitle'), description: t('toast.approvedDesc', { cc: i.row.cc.name, month: f.month(i.month) }) });
  };

  return (
    <div>
      <PageHeader eyebrow={t('approvals.eyebrow')} title={t('nav.approvals')} description={t('approvals.subtitle', { name: personById('thomas')!.name })} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard index={0} label={t('approvals.kpiAwaiting')} value={count('submitted')} icon={Hourglass} tone={count('submitted') ? 'accent' : 'default'} testId="kpi-awaiting" />
        <KpiCard index={1} label={t('approvals.kpiDrafts')} value={count('draft') + count('rejected')} icon={FilePen} />
        <KpiCard index={2} label={t('approvals.kpiNotStarted')} value={count('not_started')} icon={PenLine} tone={count('not_started') ? 'alert' : 'default'} />
        <KpiCard index={3} label={t('approvals.kpiApproved')} value={count('approved')} icon={CheckCircle2} tone="ok" />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-t-lg border border-b-0 bg-card px-3 py-2.5">
        <Select value={month} onValueChange={(v) => setMonth(v as 'all' | MonthId)}>
          <SelectTrigger className="h-8 w-[150px] text-[13px]" data-testid="select-approvals-month"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('approvals.allMonths')}</SelectItem>
            {MONTHS.map((m) => <SelectItem key={m} value={m}>{f.month(m)}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex flex-wrap gap-1">
          {(['open', 'submitted', 'draft', 'not_started', 'rejected', 'approved', 'all'] as StatusFilter[]).map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={cn('rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors', status === s ? 'border-primary bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:text-foreground')} data-testid={`filter-status-${s}`}>
              {s === 'open' ? t('approvals.open') : s === 'all' ? t('approvals.all') : t(`status.${s}`)}
            </button>
          ))}
        </div>
        <span className="ml-auto text-[12px] text-muted-foreground tabular-nums">{t('approvals.count', { n: items.length })}</span>
      </div>
      <div className="overflow-hidden rounded-b-lg border bg-card">
        {items.length === 0 ? (
          <div className="p-4">
            <EmptyState icon={Inbox} title={t('approvals.emptyTitle')} description={t('approvals.emptyDesc')} action={<Button size="sm" variant="outline" onClick={() => { setMonth('all'); setStatus('all'); }} data-testid="button-show-all">{t('approvals.showAll')}</Button>} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[13px]" data-testid="table-approvals">
              <thead className="border-b bg-muted/40 text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                <tr>
                  <th className="px-3 py-2.5 text-left font-medium">{t('cc.colStatus')}</th>
                  <th className="px-3 py-2.5 text-left font-medium">{t('cc.colName')}</th>
                  <th className="px-3 py-2.5 text-left font-medium">{t('common.month')}</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">{t('cc.colVarPct')}</th>
                  <th className="px-3 py-2.5 text-left font-medium">{t('commentary.author')}</th>
                  <th className="hidden px-3 py-2.5 text-left font-medium 2xl:table-cell">{t('commentary.approver')}</th>
                  <th className="px-3 py-2.5 text-left font-medium">{t('common.due')}</th>
                  <th className="px-3 py-2.5 text-right font-medium">{t('approvals.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((i, idx) => {
                  const c = i.commentary;
                  const due = c?.dueDate ?? dueDateFor(i.month);
                  const decide = c ? canDecide(user, c) : null;
                  return (
                    <motion.tr key={`${i.row.cc.id}-${i.month}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }} className={cn('border-b last:border-0 hover:bg-muted/40', i.status === 'submitted' && 'bg-[hsl(var(--accent)/0.07)]')} data-testid={`row-approval-${i.row.cc.id}-${i.month}`}>
                      <td className="px-3 py-2.5"><StatusBadge status={i.status} /></td>
                      <td className="px-3 py-2.5">
                        <button onClick={() => setDrawer({ ccId: i.row.cc.id, month: i.month })} className="text-left font-medium hover:text-primary hover:underline">{i.row.cc.name}</button>
                        {c && <div className="max-w-[190px] truncate text-[11.5px] text-muted-foreground">{c.text}</div>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{f.month(i.month)}</td>
                      <td className="px-3 py-2.5 text-right font-medium tabular-nums text-[hsl(var(--destructive))]">{f.pct(i.row.variancePct)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5"><PersonChip person={personById(c?.createdBy)} /></td>
                      <td className="hidden whitespace-nowrap px-3 py-2.5 2xl:table-cell"><PersonChip person={personById(c?.approverId ?? 'thomas')} /></td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-col items-start gap-1 whitespace-nowrap tabular-nums 2xl:flex-row 2xl:items-center 2xl:gap-1.5">
                          {f.date(due)} {i.status !== 'approved' && isOverdue(due) && <OverdueBadge />}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button variant="ghost" size="sm" className="h-7 min-h-7 px-2" onClick={() => setDrawer({ ccId: i.row.cc.id, month: i.month })} aria-label={t('approvals.view')} title={t('approvals.view')} data-testid={`button-view-${i.row.cc.id}-${i.month}`}>
                            <Eye /> <span className="hidden 2xl:inline">{t('approvals.view')}</span>
                          </Button>
                          {c?.status === 'submitted' && decide ? (
                            <>
                              <GuardedButton check={decide} variant="outline" size="sm" className="h-7 min-h-7 px-2 text-[hsl(var(--destructive))]" onClick={() => setRejecting(i)} data-testid={`button-reject-${i.row.cc.id}-${i.month}`}>
                                <X /> {t('common.reject')}
                              </GuardedButton>
                              <GuardedButton check={decide} size="sm" className="h-7 min-h-7 border-[hsl(var(--ok))] bg-[hsl(var(--ok))] px-2 text-primary-foreground" onClick={() => doApprove(i)} data-testid={`button-approve-${i.row.cc.id}-${i.month}`}>
                                <CheckCircle2 /> {t('common.approve')}
                              </GuardedButton>
                            </>
                          ) : !c || c.status === 'draft' || c.status === 'rejected' ? (
                            <Link href={`/cost-centres/${i.row.cc.id}?month=${i.month}&tab=commentary`} className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[12px] font-medium hover:bg-muted" data-testid={`link-open-${i.row.cc.id}-${i.month}`}>
                              <ClipboardList className="h-3.5 w-3.5" /> {t('approvals.openCommentary')}
                            </Link>
                          ) : null}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Sheet open={!!drawer} onOpenChange={(o) => !o && setDrawer(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-[600px]">
          {drawer && (
            <>
              <SheetHeader className="mb-4 text-left">
                <SheetTitle>{t('approvals.drawerTitle')} · {costCentreById(drawer.ccId)?.name} · {f.month(drawer.month)}</SheetTitle>
                <SheetDescription>
                  <Link href={`/cost-centres/${drawer.ccId}?month=${drawer.month}&tab=commentary`} className="text-primary hover:underline" data-testid="link-drawer-detail">{t('approvals.openDetail')}</Link>
                </SheetDescription>
              </SheetHeader>
              <CommentaryPanel ccId={drawer.ccId} month={drawer.month} compact />
            </>
          )}
        </SheetContent>
      </Sheet>

      <RejectDialog
        open={!!rejecting}
        onOpenChange={(o) => !o && setRejecting(null)}
        subject={rejecting ? `${rejecting.row.cc.name} · ${f.month(rejecting.month)}` : ''}
        onConfirm={(reason) => {
          if (rejecting?.commentary) {
            reject(rejecting.commentary.id, reason);
            toast({ title: t('toast.rejectedTitle'), description: t('toast.rejectedDesc', { cc: rejecting.row.cc.name }) });
          }
          setRejecting(null);
        }}
      />
    </div>
  );
}
