import { Link, useParams } from 'wouter';
import { ArrowLeft, CheckCircle2, FileDown, ShieldAlert } from 'lucide-react';
import { GuardedButton } from '@/components/kit';
import { brand, brandEmail } from '@/config/brand';
import { customerById, personById } from '@/data/seed';
import { useI18n } from '@/i18n';
import { computeTotals, requiredAuthority } from '@/lib/pricing';
import { canExportPdf } from '@/lib/workflow';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

export default function PrintPage() {
  const { t, fmt } = useI18n();
  const ws = useWorkspace();
  const params = useParams<{ quoteId: string; version: string }>();
  const quote = ws.state.quotes.find((q) => q.id === params.quoteId);
  const v = quote?.versions.find((x) => x.version === Number(params.version));

  if (!quote || !v) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-muted">
        <p className="text-sm text-muted-foreground">{t('print.notFound')}</p>
        <Link href="/quotes" className="text-sm font-medium text-primary hover:underline">{t('builder.backToQuotes')}</Link>
      </div>
    );
  }

  const customer = customerById(quote.customerId);
  const totals = computeTotals(v.lines, v.discountPercent, v.termYears);
  const approved = v.status === 'approved';
  const owner = personById(quote.ownerId);
  const exportCheck = canExportPdf(ws.me, v);

  return (
    <div className="print-root min-h-[100dvh] bg-[hsl(var(--muted))] py-6">
      <div className="no-print mx-auto mb-4 flex w-[210mm] max-w-[96vw] items-center justify-between gap-3">
        <Link href={`/quotes?open=${quote.id}&tab=output`} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:underline" data-testid="link-print-back">
          <ArrowLeft className="h-4 w-4" />
          {t('print.back')}
        </Link>
        <GuardedButton check={exportCheck} onClick={() => window.print()} tooltipSide="bottom" data-testid="button-export-pdf">
          <FileDown className="mr-1.5 h-4 w-4" />
          {t('print.export')}
        </GuardedButton>
      </div>

      <div
        className={cn(
          'no-print mx-auto mb-3 flex w-[210mm] max-w-[96vw] items-center gap-2 rounded-md border px-3 py-2 text-[12.5px]',
          approved ? 'border-[hsl(var(--success)/0.3)] bg-[hsl(var(--success)/0.08)] text-[hsl(var(--success))]' : 'border-destructive/30 bg-destructive/5 text-destructive',
        )}
        data-testid="banner-print-status"
      >
        {approved ? <CheckCircle2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
        {approved ? t('print.bannerOk') : t('print.bannerNot', { n: v.version, status: t(`status.${v.status}`) })}
      </div>

      <article className="print-sheet relative mx-auto min-h-[297mm] w-[210mm] max-w-[96vw] overflow-hidden bg-card px-[16mm] py-[14mm] text-[11.5px] leading-relaxed text-foreground shadow-[0_20px_50px_-25px_hsl(var(--primary)/0.45)]">
        {!approved && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
            <span className="whitespace-nowrap text-[34px] font-bold uppercase tracking-[0.12em] text-destructive/[0.13]" style={{ transform: 'rotate(-32deg)' }} data-testid="watermark-not-approved">
              {t('print.watermark')}
            </span>
          </div>
        )}

        <header className="flex items-start justify-between border-b-2 border-primary pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-md bg-primary text-[15px] font-bold text-primary-foreground">{brand.logoInitials}</span>
            <div>
              <div className="text-[16px] font-semibold text-primary">{brand.companyName}</div>
              <div className="text-[10.5px] text-muted-foreground">Lyon · Grenoble · Annecy · Saint-Etienne</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[18px] font-semibold tracking-tight text-primary">{t('print.title')}</div>
            <div className="mt-1 h-[3px] w-12 bg-accent ml-auto" />
          </div>
        </header>

        {!approved && (
          <div className="mt-3 rounded border border-destructive/40 bg-destructive/5 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-destructive">
            {t('print.watermark')} — {t(`status.${v.status}`)}
          </div>
        )}

        <section className="mt-4 grid grid-cols-4 gap-4">
          <div className="col-span-2">
            <div className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t('print.preparedFor')}</div>
            <div className="mt-0.5 text-[14px] font-semibold text-primary">{customer?.name}</div>
            <div className="text-muted-foreground">{customer?.city}</div>
          </div>
          <div>
            <div className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t('print.reference')}</div>
            <div className="tnum mt-0.5 font-semibold">{quote.id} · v{v.version}</div>
          </div>
          <div>
            <div className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t('print.issued')}</div>
            <div className="tnum mt-0.5 font-semibold">{fmt.date(v.decision?.at ?? brand.appToday)}</div>
          </div>
        </section>

        <section className="mt-5">
          <h3 className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-primary">{t('print.scope')}</h3>
          <p className="whitespace-pre-wrap">{v.scopeSummary || <span className="italic text-muted-foreground">{t('print.noText')}</span>}</p>
        </section>

        <section className="mt-5">
          <h3 className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-primary">{t('print.pricing')}</h3>
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-primary/40 text-[9.5px] uppercase tracking-wider text-muted-foreground">
                <th className="py-1.5 text-left font-semibold">{t('builder.col.service')}</th>
                <th className="py-1.5 text-left font-semibold">{t('builder.col.unit')}</th>
                <th className="py-1.5 text-right font-semibold">{t('builder.col.qty')}</th>
                <th className="py-1.5 text-right font-semibold">{t('builder.col.unitPrice')}</th>
                <th className="py-1.5 text-right font-semibold">{t('builder.col.total')}</th>
              </tr>
            </thead>
            <tbody>
              {totals.lines.map((l) => (
                <tr key={l.priceItemId} className="border-b border-border">
                  <td className="py-1.5 font-medium">{t(`service.${l.priceItemId}`)}</td>
                  <td className="py-1.5 text-muted-foreground">{t(`unit.${l.unitCode}`)}</td>
                  <td className="tnum py-1.5 text-right">{fmt.number(l.quantity)}</td>
                  <td className="tnum py-1.5 text-right">{fmt.money(l.unitPrice)}</td>
                  <td className="tnum py-1.5 text-right font-medium">{fmt.money(l.annualTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 flex justify-end">
            <dl className="tnum w-[78mm] space-y-1">
              <div className="flex justify-between"><dt className="text-muted-foreground">{t('totals.annualList')}</dt><dd>{fmt.money(totals.annualList)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">{t('totals.discount')} ({fmt.percent(v.discountPercent)})</dt><dd>− {fmt.money(totals.annualSaving)}</dd></div>
              <div className="flex justify-between border-t border-primary/30 pt-1 font-semibold text-primary"><dt>{t('totals.annualNet')}</dt><dd>{fmt.money(totals.annualNet)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">{t('totals.term')}</dt><dd>{fmt.years(v.termYears)}</dd></div>
              <div className="flex justify-between rounded bg-accent px-2 py-1 font-bold text-accent-foreground"><dt>{t('totals.termNet')}</dt><dd>{fmt.money(totals.termNet)}</dd></div>
            </dl>
          </div>
          <p className="mt-1.5 text-right text-[9.5px] text-muted-foreground">{t('print.noTax')}</p>
        </section>

        <section className="mt-5">
          <h3 className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-primary">{t('print.rationale')}</h3>
          <p className="whitespace-pre-wrap">{v.discountRationale || <span className="italic text-muted-foreground">{t('print.noText')}</span>}</p>
        </section>

        <section className={cn('mt-5 rounded border px-4 py-3', approved ? 'border-[hsl(var(--success)/0.4)]' : 'border-destructive/40')}>
          <h3 className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-primary">{t('print.approval')}</h3>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1">
            <div>
              <span className="text-muted-foreground">{t('print.status')}: </span>
              <span className={cn('font-semibold', approved ? 'text-[hsl(var(--success))]' : 'text-destructive')}>{t(`status.${v.status}`)}</span>
            </div>
            <div>
              <span className="text-muted-foreground">{t('totals.authority')}: </span>
              <span className="font-semibold">{t(`authority.${requiredAuthority(v.discountPercent)}`)}</span>
            </div>
            <div className="col-span-2">
              {v.decision?.outcome === 'approved'
                ? t('print.approvedBy', { name: personById(v.decision.by).name, role: t(`role.${personById(v.decision.by).role}`), date: fmt.dateTime(v.decision.at) })
                : t('print.awaiting')}
            </div>
            <div className="col-span-2 text-muted-foreground">
              {t('print.directorLine', {
                value: v.directorAuth ? `${personById(v.directorAuth.by).name} · ${fmt.dateTime(v.directorAuth.at)}` : requiredAuthority(v.discountPercent) === 'director' ? t('drawer.pending') : t('drawer.notRequired'),
              })}
            </div>
            <div className="col-span-2 text-muted-foreground">
              {t('print.cfoLine', {
                value: v.cfoDiscountAuth
                  ? `${personById(v.cfoDiscountAuth.by).name} · ${fmt.percent(v.cfoDiscountAuth.percent)} · ${fmt.dateTime(v.cfoDiscountAuth.at)}`
                  : requiredAuthority(v.discountPercent) === 'cfo' ? t('drawer.pending') : t('drawer.notRequired'),
              })}
            </div>
          </div>
        </section>

        <footer className="absolute inset-x-[16mm] bottom-[10mm] flex justify-between border-t pt-2 text-[9.5px] text-muted-foreground">
          <span>{t('print.footer', { company: brand.companyName })}</span>
          <span>{t('print.preparedBy')}: {owner.name} · {brandEmail(owner.emailLocal)}</span>
        </footer>
      </article>
    </div>
  );
}
