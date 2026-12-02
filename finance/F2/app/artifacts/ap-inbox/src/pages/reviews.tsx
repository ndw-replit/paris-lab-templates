import { useEffect } from 'react';
import { Link } from 'wouter';
import { ClipboardCheck, ExternalLink, Paperclip, Mail, Scale, CalendarX2 } from 'lucide-react';
import { PageHeader, Panel } from '@/components/page-header';
import { PeriodSelect } from '@/components/period-select';
import { EmptyState } from '@/components/empty-state';
import { ReasonBadge, ReviewStatusBadge } from '@/components/status-badge';
import { ResolutionPanel } from '@/components/resolution/resolution-panel';
import { EvidencePanel } from '@/components/invoice/evidence-panel';
import { MailList } from '@/components/invoice/mail-tab';
import { PoComparison } from '@/components/invoice/po-tab';
import { useReasonText } from '@/components/invoice/invoice-tab';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';
import { useQueryParams } from '@/hooks/use-query-params';
import type { InvoiceRow } from '@/domain/selectors';

function Detail({ row }: { row: InvoiceRow }) {
  const { t, fmt } = useI18n();
  const reasonText = useReasonText(row);
  return (
    <div key={row.invoice.key} className="rise space-y-4">
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3 p-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[17px] font-semibold tracking-tight">{row.invoice.invoiceNumber}</h2>
              <ReviewStatusBadge status={row.reviewStatus} />
            </div>
            <p className="mt-0.5 text-[12px] text-muted-foreground">{row.invoice.current.supplier} · {t('field.receivedDate')} {fmt.date(row.invoice.receivedDate)} · {row.invoice.site}</p>
            <div className="mt-2 flex items-center gap-2"><ReasonBadge reason={row.match.reason} /><span className="text-[12px] text-foreground/80">{reasonText}</span></div>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-muted-foreground">{t('field.exposure')}</p>
            <p className="tnum text-[22px] font-semibold leading-tight">{fmt.money(row.match.exposureEur)}</p>
            <Link href={`/inbox?invoice=${encodeURIComponent(row.invoice.key)}`} className="mt-1 inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline" data-testid="link-open-inbox">
              {t('review.openInInbox')} <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </Panel>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="space-y-4">
          <Panel title={<span className="flex items-center gap-1.5"><Scale className="h-3.5 w-3.5" />{t('review.comparison')}</span>}>
            <div className="p-4"><PoComparison row={row} /></div>
          </Panel>
          <Panel title={<span className="flex items-center gap-1.5"><Paperclip className="h-3.5 w-3.5" />{t('field.evidence')}</span>}>
            <div className="p-4"><EvidencePanel invoiceKey={row.invoice.key} /></div>
          </Panel>
          <Panel title={<span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{t('drawer.tab.mail')}</span>}>
            <div className="p-4"><MailList invoiceKey={row.invoice.key} compact /></div>
          </Panel>
        </div>
        <Panel title={t('drawer.tab.resolution')}>
          <div className="p-4"><ResolutionPanel invoiceKey={row.invoice.key} /></div>
        </Panel>
      </div>
    </div>
  );
}

export default function Reviews() {
  const { t, fmt } = useI18n();
  const { queue, peopleById, periods, periodId, getRow } = useWorkspace();
  const { params, setParams } = useQueryParams();
  const selectedKey = params.get('invoice');
  const selected = selectedKey ? getRow(selectedKey) : undefined;
  const periodLabel = t(periods.find((p) => p.id === periodId)?.labelKey ?? 'period.label');

  useEffect(() => {
    if (!selectedKey && queue.length > 0) setParams({ invoice: queue[0].invoice.key });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey, queue.length]);

  return (
    <div>
      <PageHeader title={t('nav.reviews')} subtitle={t('review.subtitle', { count: queue.length, period: periodLabel })} actions={<PeriodSelect />} />
      {queue.length === 0 && !selected ? (
        <Panel><EmptyState icon={periods.length && queue.length === 0 ? CalendarX2 : ClipboardCheck} title={t('review.empty')} /></Panel>
      ) : (
        <div className="space-y-4">
          <Panel className="rise rise-1">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-[12.5px]">
                <thead className="bg-muted/50 text-left text-[11px] text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">{t('field.invoiceNumber')}</th>
                    <th className="px-3 py-2 font-medium">{t('field.exceptionReason')}</th>
                    <th className="px-3 py-2 text-right font-medium">{t('field.exposure')}</th>
                    <th className="px-3 py-2 font-medium">{t('field.action')}</th>
                    <th className="px-3 py-2 font-medium">{t('field.author')}</th>
                    <th className="px-3 py-2 font-medium">{t('field.status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((r) => {
                    const active = r.invoice.key === selectedKey;
                    return (
                      <tr key={r.invoice.key} onClick={() => setParams({ invoice: r.invoice.key })} className={cn('cursor-pointer border-t border-border/60 transition-colors hover:bg-accent/10', active && 'bg-accent/20 shadow-[inset_3px_0_0_hsl(var(--primary))]')} data-testid={`row-review-${r.invoice.key}`}>
                        <td className="px-3 py-2"><span className="font-semibold">{r.invoice.invoiceNumber}</span> <span className="tnum text-muted-foreground">· {fmt.date(r.invoice.receivedDate)}</span><span className="block text-[11.5px] text-muted-foreground">{r.invoice.current.supplier}</span></td>
                        <td className="px-3 py-2"><ReasonBadge reason={r.match.reason} /></td>
                        <td className="tnum px-3 py-2 text-right font-semibold">{fmt.money(r.match.exposureEur)}</td>
                        <td className="px-3 py-2">{r.resolution ? t(`action.${r.resolution.action}` as TranslationKey) : <span className="text-muted-foreground">{t('common.notAvailable')}</span>}</td>
                        <td className="px-3 py-2 text-muted-foreground">{r.resolution ? peopleById[r.resolution.createdBy].name : t('common.notAvailable')}</td>
                        <td className="px-3 py-2"><ReviewStatusBadge status={r.reviewStatus} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
          {selected ? (
            selected.match.flagged ? <Detail row={selected} /> : <Panel><div className="p-4"><ResolutionPanel invoiceKey={selected.invoice.key} /></div></Panel>
          ) : (
            <Panel><EmptyState icon={ClipboardCheck} title={t('review.select')} /></Panel>
          )}
        </div>
      )}
    </div>
  );
}
