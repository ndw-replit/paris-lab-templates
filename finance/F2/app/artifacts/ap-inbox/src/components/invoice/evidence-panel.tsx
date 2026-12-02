import { useState } from 'react';
import { FileText, Mail, MessageSquare, Phone, Plus, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GuardedButton } from '@/components/guarded-button';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';
import { useActionFeedback } from '@/hooks/use-action-feedback';
import { evidenceFor } from '@/domain/selectors';
import type { EvidenceKind } from '@/domain/types';

const KINDS: EvidenceKind[] = ['note', 'email', 'document', 'call'];
const ICON = { note: MessageSquare, email: Mail, document: FileText, call: Phone };

export function EvidencePanel({ invoiceKey, readOnly = false }: { invoiceKey: string; readOnly?: boolean }) {
  const { t, fmt } = useI18n();
  const { data, can, addEvidence, peopleById } = useWorkspace();
  const feedback = useActionFeedback();
  const items = evidenceFor(data, invoiceKey);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<EvidenceKind>('note');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');

  const submit = () => {
    const r = feedback(addEvidence(invoiceKey, { kind, title, note }));
    if (r.ok) {
      setOpen(false);
      setTitle('');
      setNote('');
    }
  };

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">
          <Paperclip className="h-3.5 w-3.5" /> {t('field.evidence')} <span className="tnum font-normal">({items.length})</span>
        </h3>
        {!readOnly && !open && (
          <GuardedButton check={can.addEvidence()} size="sm" variant="outline" className="h-7 gap-1" onClick={() => setOpen(true)} data-testid="button-add-evidence">
            <Plus className="h-3 w-3" /> {t('evidence.add')}
          </GuardedButton>
        )}
      </div>
      {open && (
        <div className="pop mb-3 space-y-2 rounded-lg border border-primary/20 bg-card p-3">
          <div className="grid grid-cols-[130px_1fr] gap-2">
            <Select value={kind} onValueChange={(v) => setKind(v as EvidenceKind)}>
              <SelectTrigger className="h-8 text-xs" data-testid="select-evidence-kind" aria-label={t('field.kind')}><SelectValue /></SelectTrigger>
              <SelectContent>
                {KINDS.map((k) => <SelectItem key={k} value={k} className="text-xs">{t(`evidence.kind.${k}` as TranslationKey)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input className="h-8 text-xs" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('evidence.titleHint')} aria-label={t('field.title')} data-testid="input-evidence-title" />
          </div>
          <Textarea rows={2} className="text-xs" value={note} onChange={(e) => setNote(e.target.value)} aria-label={t('field.note')} placeholder={t('field.note')} data-testid="input-evidence-note" />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" className="h-7" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
            <Button size="sm" className="h-7" disabled={!title.trim()} onClick={submit} data-testid="button-save-evidence">{t('common.save')}</Button>
          </div>
        </div>
      )}
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-[12px] text-muted-foreground">{t('evidence.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((e) => {
            const Icon = ICON[e.kind];
            return (
              <li key={e.id} className="flex gap-2.5 rounded-lg border border-border bg-card p-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted"><Icon className="h-3.5 w-3.5 text-primary" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-[12.5px] font-medium">{e.title}</p>
                    <span className="shrink-0 text-[10.5px] text-muted-foreground">{t(`evidence.kind.${e.kind}` as TranslationKey)}</span>
                  </div>
                  {e.note && <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">{e.note}</p>}
                  <p className="mt-1 text-[10.5px] text-muted-foreground">{peopleById[e.addedBy].name} · {fmt.dateTime(e.addedAt)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
