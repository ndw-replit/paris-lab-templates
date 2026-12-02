import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { HandoffReason } from '@/store/types';

const REASONS: HandoffReason[] = ['new_fault', 'contract_question', 'complaint', 'invoice_dispute'];

export interface HandoffPrefill {
  reason: HandoffReason;
  reference: string;
}

export function HandoffDialog({ prefill, onClose, onSent }: { prefill: HandoffPrefill | null; onClose: () => void; onSent: (ref: string) => void }) {
  const { t } = useI18n();
  const { sendHandoff } = useStore();
  const { toast } = useToast();
  const [reason, setReason] = useState<HandoffReason>('new_fault');
  const [reference, setReference] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (prefill) {
      setReason(prefill.reason);
      setReference(prefill.reference);
      setMessage('');
    }
  }, [prefill]);

  const valid = reference.trim() && message.trim();

  return (
    <Dialog open={!!prefill} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t.desk.handoffTitle}</DialogTitle>
          <DialogDescription>{t.desk.handoffBody}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>{t.fields.reason}</Label>
            <Select value={reason} onValueChange={(v) => setReason(v as HandoffReason)}>
              <SelectTrigger data-testid="select-handoff-reason"><SelectValue /></SelectTrigger>
              <SelectContent>
                {REASONS.map((r) => (
                  <SelectItem key={r} value={r}>{t.reasons[r]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ho-ref">{t.fields.reference}</Label>
            <Input id="ho-ref" value={reference} onChange={(e) => setReference(e.target.value)} className="font-mono text-xs" data-testid="input-handoff-reference" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ho-msg">{t.desk.message}</Label>
          <Textarea id="ho-msg" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t.desk.messageHint} data-testid="input-handoff-message" />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>{t.common.cancel}</Button>
          <Button
            disabled={!valid}
            data-testid="button-send-handoff"
            onClick={() => {
              const ref = sendHandoff(reason, reference.trim(), message.trim());
              if (ref) {
                toast({ title: fmt(t.desk.handoffSent, { ref }), description: `${t.reasons[reason]} · ${reference.trim()}` });
                onSent(ref);
              }
            }}
          >
            <Send className="mr-1.5 h-3.5 w-3.5" />
            {t.desk.send}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
