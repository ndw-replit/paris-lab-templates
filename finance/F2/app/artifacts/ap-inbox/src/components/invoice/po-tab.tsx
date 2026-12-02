import { useState } from 'react';
import { Link2, Link2Off } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GuardedButton } from '@/components/guarded-button';
import { EmptyState } from '@/components/empty-state';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import { useWorkspace } from '@/state/workspace';
import { useActionFeedback } from '@/hooks/use-action-feedback';
import { candidatePurchaseOrders, type InvoiceRow } from '@/domain/selectors';

export function ToleranceBand({ pct, tolerance }: { pct: number | null; tolerance: number }) {
  const { t, fmt } = useI18n();
  const max = Math.max(tolerance * 4, (pct ?? 0) + 3);
  const min = -tolerance * 2;
  const pos = (v: number) => `${((Math.min(Math.max(v, min), max) - min) / (max - min)) * 100}%`;
  const outside = pct !== null && pct > tolerance;
  return (
    <div>
      <div className="relative h-2.5 rounded-full bg-[hsl(var(--danger-soft))]">
        <div className="absolute inset-y-0 left-0 rounded-l-full bg-[hsl(var(--success-soft))]" style={{ width: pos(tolerance) }} />
        <div className="absolute inset-y-[-3px] w-px bg-foreground/30" style={{ left: pos(0) }} />
        <div className="absolute inset-y-[-3px] w-px border-l border-dashed border-[hsl(var(--success))]" style={{ left: pos(tolerance) }} />
        {pct !== null && (
          <div className={cn('absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card shadow', outside ? 'bg-destructive' : 'bg-[hsl(var(--success))]')} style={{ left: pos(pct) }} />
        )}
      </div>
      <div className="mt-1.5 flex justify-between text-[10.5px] text-muted-foreground">
        <span>{t('po.band', { pct: fmt.pct(tolerance, false) })}</span>
        {pct !== null && <span className={cn('font-semibold', outside ? 'text-destructive' : 'text-[hsl(var(--success))]')}>{outside ? t('po.outside') : t('po.within')}</span>}
      </div>
    </div>
  );
}

export function PoComparison({ row }: { row: InvoiceRow }) {
  const { t, fmt } = useI18n();
  const { tolerancePct } = useWorkspace();
  const inv = row.invoice;
  const po = row.purchaseOrder;
  const na = t('common.notAvailable');
  const lines: [string, string, string, boolean?][] = [
    [t('field.poNumber'), inv.linkedPo ?? inv.current.poNumber ?? na, po?.poNumber ?? na],
    [t('field.supplier'), inv.current.supplier, po?.supplier ?? na, !!po && po.supplier !== inv.current.supplier],
    [t('field.amount'), fmt.money(inv.current.amount), po ? fmt.money(po.amount) : na, !!po && po.amount !== inv.current.amount],
    [t('field.invoiceDate') + ' / ' + t('field.poDate'), fmt.date(inv.current.invoiceDate), po ? fmt.date(po.poDate) : na],
    [t('field.costCentre'), na, po?.costCentre ?? na],
  ];
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-lg border border-border">
        <div className="grid grid-cols-[1fr_1fr_1fr] bg-muted/60 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
          <span />
          <span>{t('po.invoice')}</span>
          <span>{t('po.po')}</span>
        </div>
        {lines.map(([label, a, b, diff]) => (
          <div key={label} className="grid grid-cols-[1fr_1fr_1fr] gap-2 border-t border-border/70 px-3 py-2 text-[12.5px]">
            <span className="text-muted-foreground">{label}</span>
            <span className={cn('tnum font-medium', diff && 'text-destructive')}>{a}</span>
            <span className="tnum font-medium">{b}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-[11px] text-muted-foreground">{t('field.variance')}</p>
          <p className={cn('tnum mt-0.5 text-lg font-semibold', (row.match.varianceEur ?? 0) > 0 && (row.match.variancePct ?? 0) > tolerancePct && 'text-destructive')}>
            {row.match.varianceEur === null ? na : (row.match.varianceEur > 0 ? '+' : '') + fmt.money(row.match.varianceEur)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="text-[11px] text-muted-foreground">{t('field.variancePct')}</p>
          <p className={cn('tnum mt-0.5 text-lg font-semibold', (row.match.variancePct ?? 0) > tolerancePct && 'text-destructive')}>
            {row.match.variancePct === null ? na : fmt.pct(row.match.variancePct)}
          </p>
        </div>
      </div>
      {po ? <ToleranceBand pct={row.match.variancePct} tolerance={tolerancePct} /> : <p className="text-[12px] text-muted-foreground">{t('po.none')}</p>}
    </div>
  );
}

export function PoTab({ row }: { row: InvoiceRow }) {
  const { t, fmt } = useI18n();
  const { data, can, linkPo } = useWorkspace();
  const feedback = useActionFeedback();
  const [choice, setChoice] = useState('');
  const candidates = candidatePurchaseOrders(data, row.invoice);
  const check = can.linkPo(row.invoice.key);

  return (
    <div className="space-y-5">
      <PoComparison row={row} />
      <section className="rounded-lg border border-border bg-muted/30 p-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[12px] font-semibold">{t('po.linkTitle')}</h3>
          {row.invoice.linkedPo && (
            <GuardedButton check={check} size="sm" variant="ghost" className="h-7 gap-1 text-xs" onClick={() => feedback(linkPo(row.invoice.key, null))} data-testid="button-unlink-po">
              <Link2Off className="h-3 w-3" /> {t('po.unlink')} {row.invoice.linkedPo}
            </GuardedButton>
          )}
        </div>
        {candidates.length === 0 ? (
          <EmptyState icon={Link2} title={t('po.noCandidates')} className="py-4" />
        ) : (
          <div className="flex gap-2">
            <Select value={choice} onValueChange={setChoice} disabled={!check.allowed}>
              <SelectTrigger className="h-8 flex-1 bg-card text-xs" data-testid="select-link-po"><SelectValue placeholder={t('po.choose')} /></SelectTrigger>
              <SelectContent>
                {candidates.map((p) => (
                  <SelectItem key={p.poNumber} value={p.poNumber} className="text-xs">
                    {p.poNumber} · {fmt.money(p.amount)} · {p.costCentre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <GuardedButton
              check={check}
              size="sm"
              className="h-8 gap-1"
              disabled={!choice || choice === row.invoice.linkedPo}
              onClick={() => { const r = feedback(linkPo(row.invoice.key, choice)); if (r.ok) setChoice(''); }}
              data-testid="button-link-po"
            >
              <Link2 className="h-3.5 w-3.5" /> {t('po.link')}
            </GuardedButton>
          </div>
        )}
      </section>
    </div>
  );
}
