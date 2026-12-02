import { useState } from 'react';
import { Check, History, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import { decisionBlock } from '@/lib/workflow';
import type { AuditEntry, ItemStatus } from '@/store/types';
import { EmptyState, GatedButton, StatusBadge } from './common';

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  const { t } = useI18n();
  return <StatusBadge tone={status} testId={`status-${status}`}>{t.status[status]}</StatusBadge>;
}

interface Decidable {
  ref: string;
  status: ItemStatus;
  createdBy: string;
  lastEditedBy: string;
}

/** Approve / reject controls with segregation-of-duties and role checks. */
export function DecisionButtons({ kind, item, size = 'sm' }: { kind: 'article' | 'change_request'; item: Decidable; size?: 'sm' | 'default' }) {
  const { t } = useI18n();
  const { person, decide } = useStore();
  const { toast } = useToast();
  const [rejectOpen, setRejectOpen] = useState(false);
  const block = decisionBlock(item, person);
  const reason =
    block === 'role' ? fmt(t.denied.role, { role: t.roles[person.role] }) : block === 'notSubmitted' ? t.denied.notSubmitted : block ? t.denied[block] : null;

  return (
    <>
      <GatedButton
        size={size}
        reason={reason}
        data-testid={`button-approve-${item.ref}`}
        onClick={() => {
          if (decide(kind, item.ref, 'approve')) toast({ title: fmt(t.review.approved, { ref: item.ref }) });
        }}
      >
        <Check className="mr-1.5 h-3.5 w-3.5" />
        {t.review.approve}
      </GatedButton>
      <GatedButton size={size} variant="outline" reason={reason} data-testid={`button-reject-${item.ref}`} onClick={() => setRejectOpen(true)}>
        <X className="mr-1.5 h-3.5 w-3.5" />
        {t.review.reject}
      </GatedButton>
      <RejectDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        refLabel={item.ref}
        onConfirm={(r) => {
          if (decide(kind, item.ref, 'reject', r)) {
            toast({ title: fmt(t.review.rejected, { ref: item.ref }), description: r });
            setRejectOpen(false);
          }
        }}
      />
    </>
  );
}

export function RejectDialog({ open, onOpenChange, refLabel, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; refLabel: string; onConfirm: (reason: string) => void }) {
  const { t } = useI18n();
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const invalid = !reason.trim();
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) {
          setReason('');
          setTouched(false);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{fmt(t.review.rejectTitle, { ref: refLabel })}</DialogTitle>
          <DialogDescription>{t.review.rejectBody}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="reject-reason">{t.review.rejectReason}</Label>
          <Textarea
            id="reject-reason"
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder={t.review.rejectReasonHint}
            data-testid="input-reject-reason"
          />
          {touched && invalid && <p className="text-xs text-destructive">{t.review.reasonRequired}</p>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
          <Button
            variant="destructive"
            data-testid="button-confirm-reject"
            onClick={() => {
              setTouched(true);
              if (!invalid) onConfirm(reason.trim());
            }}
          >
            {t.review.reject}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Compact read-only audit timeline for one record. */
export function RecordHistory({ entries }: { entries: AuditEntry[] }) {
  const { t, dateTime, value } = useI18n();
  if (!entries.length) return <EmptyState icon={History} title={t.help.historyEmpty} compact />;
  return (
    <ol className="relative space-y-4 border-l border-border pl-5">
      {entries.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary ring-1 ring-primary/30" />
          <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="font-medium text-foreground">{t.actions[e.action]}</span>
            <span className="text-muted-foreground">
              {e.person} · {t.roles[e.role]}
            </span>
          </div>
          <div className="text-xs tabular text-muted-foreground">{dateTime(e.ts)}</div>
          {e.changes.length > 0 && (
            <ul className="mt-1.5 space-y-1">
              {e.changes.map((c, i) => (
                <li key={i} className="text-xs">
                  <span className="text-muted-foreground">{(t.fields as Record<string, string>)[c.field] ?? c.field}: </span>
                  {c.before != null && <span className="text-muted-foreground line-through decoration-muted-foreground/50">{truncate(value(c, 'before'))}</span>}
                  {c.before != null && <span className="mx-1 text-muted-foreground">→</span>}
                  <span className="text-foreground">{truncate(value(c, 'after'))}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}

export const truncate = (s: string, n = 90) => (s.length > n ? `${s.slice(0, n)}…` : s);
