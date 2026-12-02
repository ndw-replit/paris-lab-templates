import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X, Send, ShieldAlert, PlayCircle, FileCheck2, Paperclip, Mail, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useT } from '@/i18n/translations';
import { useWorkspace } from '@/store/workspace';
import { sodReason } from '@/lib/permissions';
import { ExecBadge, PermButton } from '@/components/common';
import { personName, type Contract, type ExecStatus, type Obligation } from '@/data/seed';
import { cn } from '@/lib/utils';

function useLabel(o: Obligation) {
  const { contracts } = useWorkspace();
  const c = contracts.find((x) => x.id === o.contractId);
  return `${c?.counterparty ?? ''} · ${o.clauseRef}`;
}

export function SodNotice({ o }: { o: Obligation }) {
  const { role } = useWorkspace();
  const { t } = useT();
  const r = sodReason(role, o);
  if (!r) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-3 rounded-md border border-[hsl(var(--warn)/0.35)] bg-[hsl(var(--warn-soft))] p-3 text-[12.5px] text-foreground"
      data-testid="notice-sod"
    >
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--warn))]" />
      <div>
        <div className="font-semibold">{t('sod.title')}</div>
        <div className="mt-0.5 text-foreground/80">{t(r === 'edited' ? 'sod.edited' : 'sod.created')}</div>
      </div>
    </motion.div>
  );
}

export function ApprovalActions({ o, showSubmit = true }: { o: Obligation; showSubmit?: boolean }) {
  const ws = useWorkspace();
  const { t } = useT();
  const { toast } = useToast();
  const label = useLabel(o);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState(false);

  const doReject = () => {
    if (!reason.trim()) {
      setErr(true);
      return;
    }
    ws.reject(o.id, reason.trim());
    setRejectOpen(false);
    setReason('');
    toast({ title: t('reject.toast'), description: label });
  };

  return (
    <div className="space-y-3">
      <SodNotice o={o} />
      <div className="flex flex-wrap gap-2">
        {showSubmit && (
          <PermButton
            action="submit"
            record={o}
            size="sm"
            onClick={() => {
              ws.submit(o.id);
              toast({ title: t('drawer.submitted'), description: t('drawer.submittedBody') });
            }}
            data-testid="button-submit"
          >
            <Send className="h-3.5 w-3.5" />
            {t('drawer.submit')}
          </PermButton>
        )}
        <PermButton
          action="approve"
          record={o}
          size="sm"
          className="bg-[hsl(var(--ok))] text-white border-[hsl(var(--ok))]"
          onClick={() => {
            ws.approve(o.id);
            toast({ title: t('approve.toast'), description: t('approve.toastBody', { label }) });
          }}
          data-testid="button-approve"
        >
          <Check className="h-3.5 w-3.5" />
          {t('approve.button')}
        </PermButton>
        <PermButton action="reject" record={o} size="sm" variant="outline" className="text-[hsl(var(--danger))]" onClick={() => { setErr(false); setRejectOpen(true); }} data-testid="button-reject">
          <X className="h-3.5 w-3.5" />
          {t('reject.button')}
        </PermButton>
      </div>
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('reject.title')}</DialogTitle>
            <DialogDescription>{t('reject.desc')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="reject-reason">{t('reject.reason')}</Label>
            <Textarea id="reject-reason" rows={4} value={reason} onChange={(e) => { setReason(e.target.value); setErr(false); }} placeholder={t('reject.reasonHint')} data-testid="input-reject-reason" />
            {err && <p className="text-xs text-[hsl(var(--danger))]" data-testid="error-reject-reason">{t('reject.required')}</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejectOpen(false)} data-testid="button-cancel-reject">{t('common.cancel')}</Button>
            <Button className="bg-[hsl(var(--danger))] text-white border-[hsl(var(--danger))]" onClick={doReject} data-testid="button-confirm-reject">{t('reject.button')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ExecutionDialog({ o, open, onOpenChange }: { o: Obligation; open: boolean; onOpenChange: (v: boolean) => void }) {
  const ws = useWorkspace();
  const { t } = useT();
  const { toast } = useToast();
  const label = useLabel(o);
  const [status, setStatus] = useState<ExecStatus>(o.execution === 'open' ? 'in_progress' : o.execution === 'in_progress' ? 'done' : 'done');
  const [note, setNote] = useState('');
  const [file, setFile] = useState('');
  const [err, setErr] = useState(false);

  const save = () => {
    if (status === 'done' && !note.trim()) {
      setErr(true);
      return;
    }
    ws.setExecution(o.id, status, status === 'done' ? { note: note.trim(), file: file.trim() || undefined } : undefined);
    onOpenChange(false);
    setNote('');
    setFile('');
    toast({ title: t('exec.toast'), description: t('exec.toastBody', { label, status: t(`exec.${status}`) }) });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('exec.title')}</DialogTitle>
          <DialogDescription>{label} · {t('exec.desc')}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-2">
          {(['open', 'in_progress', 'done'] as ExecStatus[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setStatus(s); setErr(false); }}
              className={cn('flex flex-col items-start gap-2 rounded-md border p-2.5 text-left transition-all', status === s ? 'border-primary bg-secondary shadow-sm' : 'border-border hover:border-primary/40')}
              data-testid={`option-exec-${s}`}
            >
              <ExecBadge status={s} />
            </button>
          ))}
        </div>
        {status === 'done' && (
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="exec-note">{t('exec.note')}</Label>
              <Textarea id="exec-note" rows={3} value={note} onChange={(e) => { setNote(e.target.value); setErr(false); }} placeholder={t('exec.noteHint')} data-testid="input-evidence-note" />
              {err && <p className="text-xs text-[hsl(var(--danger))]">{t('exec.noteRequired')}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exec-file">{t('field.evidenceFile')}</Label>
              <div className="relative">
                <Paperclip className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input id="exec-file" className="pl-8" value={file} onChange={(e) => setFile(e.target.value)} placeholder={t('exec.fileHint')} data-testid="input-evidence-file" />
              </div>
            </div>
          </motion.div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button onClick={save} data-testid="button-save-execution">{t('common.save')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ExecutionPanel({ o }: { o: Obligation }) {
  const { t, dateTime } = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {o.status === 'approved' ? <ExecBadge status={o.execution} /> : <span className="text-[12.5px] text-muted-foreground">{t('drawer.executionLocked')}</span>}
        </div>
        <PermButton action="updateExecution" record={o} size="sm" variant="outline" onClick={() => setOpen(true)} data-testid="button-update-execution">
          {o.execution === 'open' ? <PlayCircle className="h-3.5 w-3.5" /> : <FileCheck2 className="h-3.5 w-3.5" />}
          {t('exec.update')}
        </PermButton>
      </div>
      {o.evidenceProgress && (
        <div className="rounded-md border border-dashed p-3" data-testid="evidence-progress">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-medium">{t('drawer.stationsEvidenced', { done: o.evidenceProgress.done, total: o.evidenceProgress.total })}</span>
          </div>
          <div className="mt-2 grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${o.evidenceProgress.total}, minmax(0, 1fr))` }}>
            {Array.from({ length: o.evidenceProgress.total }).map((_, i) => (
              <span key={i} className={cn('h-2 rounded-sm', i < o.evidenceProgress!.done ? 'bg-[hsl(var(--ok))]' : 'bg-muted')} />
            ))}
          </div>
          {o.evidenceProgress.done === 0 && <div className="mt-2 text-[11.5px] text-muted-foreground">{t('drawer.noStationEvidence')}</div>}
        </div>
      )}
      {o.evidence && (
        <div className="rounded-md border bg-[hsl(var(--ok-soft))]/50 p-3 text-[12.5px]" data-testid="evidence-block">
          <div className="text-foreground">{o.evidence.note}</div>
          {o.evidence.file && (
            <div className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11.5px] text-muted-foreground">
              <Paperclip className="h-3 w-3" />
              {o.evidence.file}
            </div>
          )}
          <div className="mt-1 text-[11px] text-muted-foreground">{t('exec.evidenceBy', { name: personName(o.evidence.by), date: dateTime(o.evidence.at) })}</div>
        </div>
      )}
      {open && <ExecutionDialog o={o} open={open} onOpenChange={setOpen} />}
    </div>
  );
}

export function RenewalNoticeCard({ contract, compact }: { contract: Contract; compact?: boolean }) {
  const ws = useWorkspace();
  const { t, dateTime } = useT();
  const { toast } = useToast();
  const n = contract.renewalNotice;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(n?.text ?? '');
  if (!n) return null;
  const save = () => {
    ws.updateRenewalNotice(contract.id, text);
    setEditing(false);
    toast({ title: t('notice.saved'), description: t('notice.savedBody') });
  };
  return (
    <div className="overflow-hidden rounded-lg border bg-card" data-testid="card-renewal-notice">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-primary" />
          <span className="text-[13px] font-semibold">{t('notice.title')}</span>
          <span className="rounded-full border border-dashed border-primary/40 px-2 py-[2px] text-[10.5px] font-semibold uppercase tracking-wide text-primary" data-testid="status-notice">
            {t('notice.status')}
          </span>
        </div>
        {!editing ? (
          <PermButton action="editRenewalNotice" size="sm" variant="outline" onClick={() => { setText(n.text); setEditing(true); }} data-testid="button-edit-notice">
            <PenLine className="h-3.5 w-3.5" />
            {t('common.edit')}
          </PermButton>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)} data-testid="button-cancel-notice">{t('common.cancel')}</Button>
            <Button size="sm" onClick={save} data-testid="button-save-notice">{t('common.save')}</Button>
          </div>
        )}
      </div>
      <div className="px-4 pt-2.5 text-[11.5px] text-muted-foreground">
        {t('notice.attached', { ref: n.clauseRef, contract: contract.counterparty })} · {t('notice.lastEdit', { name: personName(n.updatedBy), date: dateTime(n.updatedAt) })}
      </div>
      <div className="p-4 pt-2">
        {editing ? (
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={compact ? 10 : 16} className="font-mono text-[12px] leading-relaxed" data-testid="input-notice-text" />
        ) : (
          <pre className={cn('whitespace-pre-wrap rounded-md border border-dashed bg-background/60 p-4 font-serif text-[13px] leading-relaxed text-foreground/90', compact && 'max-h-64 overflow-auto scrollbar-thin')} data-testid="text-notice">
            {n.text}
          </pre>
        )}
        <p className="mt-2 text-[11.5px] font-medium text-[hsl(var(--warn))]">{t('notice.disclaimer')}</p>
      </div>
    </div>
  );
}
