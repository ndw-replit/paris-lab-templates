import { useEffect, useState } from 'react';
import { AlertTriangle, FileText, Pencil, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { GuardedButton } from '@/components/guarded-button';
import { PaymentLabel, ReasonBadge } from '@/components/status-badge';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';
import { useActionFeedback } from '@/hooks/use-action-feedback';
import { splitInvoiceKey } from '@/domain/auditFormat';
import type { ExtractedField, ExtractedValues } from '@/domain/types';
import type { InvoiceRow } from '@/domain/selectors';
import { EvidencePanel } from './evidence-panel';

const FIELDS: { field: ExtractedField; key: TranslationKey }[] = [
  { field: 'supplier', key: 'field.supplier' },
  { field: 'poNumber', key: 'field.poNumber' },
  { field: 'amount', key: 'field.amount' },
  { field: 'invoiceDate', key: 'field.invoiceDate' },
  { field: 'description', key: 'field.description' },
];

type Draft = { supplier: string; poNumber: string; amount: string; invoiceDate: string; description: string };
const toDraft = (v: ExtractedValues): Draft => ({ supplier: v.supplier, poNumber: v.poNumber ?? '', amount: String(v.amount), invoiceDate: v.invoiceDate, description: v.description });

export function useReasonText(row: InvoiceRow): string {
  const { t, fmt } = useI18n();
  const { tolerancePct } = useWorkspace();
  const r = row.match.reason;
  if (!r) return t('reason.none');
  if (r === 'duplicate') {
    const d = row.match.duplicateOfKey ? splitInvoiceKey(row.match.duplicateOfKey).receivedDate : '';
    return t('reasonDesc.duplicate', { date: d ? fmt.date(d) : t('common.notAvailable') });
  }
  if (r === 'over_tolerance') return t('reasonDesc.over_tolerance', { tolerance: tolerancePct });
  return t(`reasonDesc.${r}` as TranslationKey);
}

export function InvoiceTab({ row }: { row: InvoiceRow }) {
  const { t, fmt } = useI18n();
  const { can, updateInvoiceFields, peopleById } = useWorkspace();
  const feedback = useActionFeedback();
  const inv = row.invoice;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(toDraft(inv.current));
  const reasonText = useReasonText(row);
  useEffect(() => {
    setEditing(false);
    setDraft(toDraft(inv.current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inv.key]);

  const show = (f: ExtractedField, v: ExtractedValues): string => {
    const x = v[f];
    if (x === null || x === '') return t('common.notAvailable');
    if (f === 'amount') return fmt.money(Number(x));
    if (f === 'invoiceDate') return fmt.date(String(x));
    return String(x);
  };

  const save = () => {
    const patch: Partial<ExtractedValues> = {};
    if (draft.supplier !== inv.current.supplier) patch.supplier = draft.supplier;
    if ((draft.poNumber || null) !== inv.current.poNumber) patch.poNumber = draft.poNumber || null;
    if (Number(draft.amount) !== inv.current.amount) patch.amount = Number(draft.amount);
    if (draft.invoiceDate !== inv.current.invoiceDate) patch.invoiceDate = draft.invoiceDate;
    if (draft.description !== inv.current.description) patch.description = draft.description;
    const r = feedback(updateInvoiceFields(inv.key, patch));
    if (r.ok) setEditing(false);
  };

  return (
    <div className="space-y-5">
      {row.match.flagged && (
        <div className="rounded-lg border border-accent/60 bg-accent/10 p-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[hsl(var(--warn))]" />
            <span className="text-[12px] font-semibold">{t('drawer.exception')}</span>
            <ReasonBadge reason={row.match.reason} />
            {row.match.exposureEur > 0 && <span className="tnum ml-auto text-[12px] font-semibold">{t('field.exposure')} {fmt.money(row.match.exposureEur)}</span>}
          </div>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-foreground/80">{reasonText}</p>
          {!row.match.latestFinding && (
            <p className="mt-1.5 flex gap-1.5 text-[12px] text-muted-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />{t('match.stillFlagged')}</p>
          )}
        </div>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">{t('drawer.extracted')}</h3>
          {!editing ? (
            <GuardedButton check={can.editFields()} size="sm" variant="outline" className="h-7 gap-1.5" onClick={() => setEditing(true)} data-testid="button-edit-fields">
              <Pencil className="h-3 w-3" /> {t('common.edit')}
            </GuardedButton>
          ) : (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" className="h-7" onClick={() => { setEditing(false); setDraft(toDraft(inv.current)); }}>{t('common.cancel')}</Button>
              <Button size="sm" className="h-7" onClick={save} data-testid="button-save-fields">{t('common.save')}</Button>
            </div>
          )}
        </div>
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="grid grid-cols-[120px_1fr_1fr] bg-muted/60 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
            <span />
            <span>{t('common.current')}</span>
            <span>{t('common.received')}</span>
          </div>
          {FIELDS.map(({ field, key }) => {
            const changed = inv.current[field] !== inv.received[field];
            return (
              <div key={field} className="grid grid-cols-[120px_1fr_1fr] items-start gap-2 border-t border-border/70 px-3 py-2 text-[12.5px]">
                <span className="pt-0.5 text-muted-foreground">{t(key)}</span>
                <div className="min-w-0">
                  {editing ? (
                    field === 'description' ? (
                      <Textarea rows={2} className="text-[12.5px]" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} data-testid="input-description" />
                    ) : (
                      <Input
                        className="h-7 text-[12.5px]"
                        type={field === 'amount' ? 'number' : field === 'invoiceDate' ? 'date' : 'text'}
                        step={field === 'amount' ? '0.01' : undefined}
                        value={draft[field]}
                        onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
                        data-testid={`input-${field}`}
                      />
                    )
                  ) : (
                    <span className="tnum flex flex-wrap items-center gap-1.5 font-medium">
                      {show(field, inv.current)}
                      {changed && <span className="rounded bg-accent/40 px-1 text-[10px] font-semibold uppercase tracking-wide text-accent-foreground">{t('common.edited')}</span>}
                    </span>
                  )}
                </div>
                <span className={'tnum min-w-0 ' + (changed ? 'text-muted-foreground line-through decoration-muted-foreground/40' : 'text-muted-foreground')}>{show(field, inv.received)}</span>
              </div>
            );
          })}
        </div>
        {inv.lastEditedBy && inv.lastEditedAt && (
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {t('common.edited')} {t('common.by', { name: peopleById[inv.lastEditedBy].name })} · {fmt.dateTime(inv.lastEditedAt)}
          </p>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">{t('drawer.details')}</h3>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-lg border border-border p-3 text-[12.5px]">
          <div><dt className="text-[11px] text-muted-foreground">{t('field.document')}</dt><dd className="mt-0.5 flex items-center gap-1.5 font-medium"><FileText className="h-3.5 w-3.5 text-muted-foreground" />{inv.documentName}</dd></div>
          <div><dt className="text-[11px] text-muted-foreground">{t('field.site')}</dt><dd className="mt-0.5 font-medium">{inv.site}</dd></div>
          <div><dt className="text-[11px] text-muted-foreground">{t('field.owner')}</dt><dd className="mt-0.5 font-medium">{row.owner.name}</dd></div>
          <div><dt className="text-[11px] text-muted-foreground">{t('field.receivedDate')}</dt><dd className="tnum mt-0.5 font-medium">{fmt.date(inv.receivedDate)}</dd></div>
          <div><dt className="text-[11px] text-muted-foreground">{t('field.linkedPo')}</dt><dd className="mt-0.5 font-medium">{inv.linkedPo ?? t('common.notAvailable')}</dd></div>
          <div><dt className="text-[11px] text-muted-foreground">{t('field.paymentDecision')}</dt><dd className="mt-0.5"><PaymentLabel decision={row.paymentDecision} /></dd></div>
        </dl>
        <p className="mt-1.5 text-[11px] text-muted-foreground">{t('payment.note')}</p>
      </section>

      <EvidencePanel invoiceKey={inv.key} />
    </div>
  );
}
