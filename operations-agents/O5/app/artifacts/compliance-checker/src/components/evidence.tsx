import { useState } from 'react';
import { useI18n } from '@/i18n/i18n';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { SelectNative } from '@/components/common';
import { evidenceValidity } from '@/lib/rules';
import type { Evidence, Rule } from '@/lib/types';
import { RULES } from '@/lib/types';
import { personName } from '@/data/seed';
import { cn } from '@/lib/utils';
import { CircleCheck, TriangleAlert, Paperclip } from 'lucide-react';

export function ValidityTag({ ev, rule, reviewDate }: { ev: Evidence | Omit<Evidence, 'addedBy' | 'addedAt'>; rule: Rule; reviewDate: string }) {
  const { tk } = useI18n();
  const v = evidenceValidity(ev as Evidence, rule, reviewDate);
  return (
    <span data-testid={'status-validity-' + v.key} className={cn('inline-flex items-center gap-1 text-[11px] font-medium', v.valid ? 'text-ok' : 'text-bad')}>
      {v.valid ? <CircleCheck className="size-3" /> : <TriangleAlert className="size-3" />}
      {tk('validity.' + v.key)}
    </span>
  );
}

export function EvidenceCard({ ev, rule, reviewDate }: { ev: Evidence; rule: Rule; reviewDate: string }) {
  const { t, tk, fmtDate, fmtDateTime } = useI18n();
  return (
    <div className="rounded-md border border-border bg-background/60 p-3" data-testid="card-evidence">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Paperclip className="size-3.5 text-muted-foreground" />
          {tk('doc.' + ev.documentType)}
        </div>
        <ValidityTag ev={ev} rule={rule} reviewDate={reviewDate} />
      </div>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
        <div><dt className="text-muted-foreground">{t('field.reference')}</dt><dd className="id-mono">{ev.reference}</dd></div>
        <div><dt className="text-muted-foreground">{t('field.effectiveDate')}</dt><dd className="tabular">{fmtDate(ev.effectiveDate)}</dd></div>
        <div><dt className="text-muted-foreground">{t('field.expiryDate')}</dt><dd className="tabular">{fmtDate(ev.expiryDate)}</dd></div>
      </dl>
      <div className="mt-2 text-[11px] text-muted-foreground">{t('evidence.addedBy', { name: personName(ev.addedBy), at: fmtDateTime(ev.addedAt) })}</div>
    </div>
  );
}

export function EvidenceForm({ defaultRule, lockRule, reviewDate, onSubmit, onCancel, disabled, submitLabel }: {
  defaultRule: Rule; lockRule?: boolean; reviewDate: string; disabled?: boolean; submitLabel?: string;
  onSubmit: (ev: Omit<Evidence, 'addedBy' | 'addedAt'>, rule: Rule) => void; onCancel?: () => void;
}) {
  const { t, tk } = useI18n();
  const [rule, setRule] = useState<Rule>(defaultRule);
  const [reference, setReference] = useState('');
  const [effectiveDate, setEffective] = useState(reviewDate);
  const [expiryDate, setExpiry] = useState('');
  const [err, setErr] = useState('');
  const submit = () => {
    if (!reference.trim() || !effectiveDate || !expiryDate) return setErr(t('evidence.required'));
    if (expiryDate < effectiveDate) return setErr(t('evidence.orderError'));
    setErr('');
    onSubmit({ documentType: rule, reference: reference.trim(), effectiveDate, expiryDate }, rule);
    setReference('');
    setExpiry('');
  };
  const draft = { documentType: rule, reference, effectiveDate, expiryDate };
  return (
    <div className="space-y-3 rounded-md border border-dashed border-primary/25 bg-secondary/40 p-3" data-testid="form-evidence">
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="text-xs font-medium">{t('field.documentType')}</span>
          <SelectNative className="w-full" value={rule} disabled={lockRule || disabled} onChange={(e) => setRule(e.target.value as Rule)} data-testid="select-evidence-type">
            {RULES.map((r) => <option key={r} value={r}>{tk('doc.' + r)}</option>)}
          </SelectNative>
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium">{t('field.reference')}</span>
          <Input className="h-8" value={reference} disabled={disabled} onChange={(e) => setReference(e.target.value)} placeholder={t('evidence.refHint')} data-testid="input-evidence-reference" />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium">{t('field.effectiveDate')}</span>
          <Input className="h-8" type="date" value={effectiveDate} disabled={disabled} onChange={(e) => setEffective(e.target.value)} data-testid="input-evidence-effective" />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium">{t('field.expiryDate')}</span>
          <Input className="h-8" type="date" value={expiryDate} disabled={disabled} onChange={(e) => setExpiry(e.target.value)} data-testid="input-evidence-expiry" />
        </label>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs">
          {err ? <span className="text-bad">{err}</span> : reference && expiryDate ? <ValidityTag ev={draft} rule={defaultRule} reviewDate={reviewDate} /> : <span className="text-muted-foreground">{t('evidence.validityHint')}</span>}
        </div>
        <div className="flex gap-2">
          {onCancel && <Button size="sm" variant="ghost" onClick={onCancel} data-testid="button-cancel-evidence">{t('common.cancel')}</Button>}
          <Button size="sm" onClick={submit} disabled={disabled} data-testid="button-attach-evidence">{submitLabel ?? t('evidence.attach')}</Button>
        </div>
      </div>
    </div>
  );
}
