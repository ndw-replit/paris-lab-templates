import { useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { useDraftDocumentRequest } from '@workspace/api-client-react';
import { brand } from '@/config/brand';
import { useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import { emailOf, personName } from '@/data/seed';
import type { Gap } from '@/lib/types';
import { canEditPacket, canSubmit, sodBlock } from '@/lib/permissions';
import { gapColumn, isPassingNow } from '@/lib/rules';
import { diffDays } from '@/lib/dates';
import { ApprovalBadge, ColumnBadge, DueLabel, GatedButton, PersonChip, SelectNative, usePermText } from '@/components/common';
import { EvidenceCard, EvidenceForm } from '@/components/evidence';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Sparkles, Send, Save, Undo2, AlertCircle, History, Paperclip, ShieldAlert, Info, ArrowRight, RefreshCw, Lock } from 'lucide-react';

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="border-t border-border/70 pt-4">
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="eyebrow">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function PacketHistory({ gap }: { gap: Gap }) {
  const { tk, fmtDateTime } = useI18n();
  return (
    <ol className="relative space-y-3 border-l border-border pl-4" data-testid="list-packet-history">
      {[...gap.packet.history].reverse().map((h, i) => (
        <li key={i} className="relative text-xs rise" style={{ animationDelay: i * 30 + 'ms' }}>
          <span className={cn('absolute -left-[21px] top-1 size-2.5 rounded-full border-2 border-card', h.kind === 'approve' ? 'bg-ok' : h.kind === 'reject' ? 'bg-bad' : h.kind === 'submit' ? 'bg-brand-accent' : 'bg-primary/40')} />
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-medium">{tk('history.' + h.kind)}</span>
            <span className="text-muted-foreground">{personName(h.by)}</span>
            <span className="ml-auto tabular text-muted-foreground">{fmtDateTime(h.at)}</span>
          </div>
          {h.fields && h.fields.length > 0 && <div className="text-muted-foreground">{h.fields.map((f) => tk('field.' + f)).join(', ')}</div>}
          {h.note && <div className="mt-1 rounded bg-bad/5 px-2 py-1 text-bad">{h.note}</div>}
        </li>
      ))}
    </ol>
  );
}

export function PacketEditor({ gap }: { gap: Gap }) {
  const { t, tk, lang, fmtDate } = useI18n();
  const store = useStore();
  const permText = usePermText();
  const me = store.me;
  const sup = store.supplier(gap.supplierId)!;
  const p = gap.packet;
  const reviewDate = store.state.lastRun.reviewDate;
  const column = gapColumn(gap);
  const passing = isPassingNow(gap, store.summary);

  const [subject, setSubject] = useState(p.requestSubject);
  const [body, setBody] = useState(p.requestText);
  const [aiFilled, setAiFilled] = useState(false);
  const [showEvidence, setShowEvidence] = useState(false);
  const synced = useRef({ s: p.requestSubject, b: p.requestText });
  useEffect(() => {
    if (synced.current.s !== p.requestSubject || synced.current.b !== p.requestText) {
      synced.current = { s: p.requestSubject, b: p.requestText };
      setSubject(p.requestSubject);
      setBody(p.requestText);
    }
  }, [p.requestSubject, p.requestText]);
  const dirty = subject !== p.requestSubject || body !== p.requestText;

  const editPerm = canEditPacket(me, gap, 'edit_request');
  const aiPerm = canEditPacket(me, gap, 'ai_draft');
  const evPerm = canEditPacket(me, gap, 'attach_evidence');
  const ownerPerm = canEditPacket(me, gap, 'assign_owner');
  const duePerm = canEditPacket(me, gap, 'edit_due_date');
  const submitPerm = dirty ? { allowed: false, reasonKey: 'reason.saveFirst' as const } : canSubmit(me, gap);

  const draft = useDraftDocumentRequest();
  const errorMsg = draft.error ? ((draft.error as unknown as { data?: { error?: string } | null }).data?.error ?? draft.error.message) : null;
  const generate = () => {
    draft.mutate(
      {
        data: {
          supplierId: sup.id,
          supplierName: sup.name,
          rule: gap.rule,
          issue: gap.issue,
          expiryDate: gap.rule === 'insurance' ? sup.insuranceExpiry : null,
          dueDate: gap.dueDate,
          reviewDate,
          language: lang,
          companyName: brand.companyName,
          senderName: personName(me.id),
          senderTitle: tk('role.' + me.role),
          contactEmail: emailOf(me),
        },
      },
      {
        onSuccess: (d) => {
          setSubject(d.subject);
          setBody(d.body);
          setAiFilled(true);
          store.recordAiDraft(gap.id, d.model);
          toast.success(t('toast.aiDrafted'), { description: t('toast.aiDraftedBody') });
        },
      },
    );
  };

  const save = () => {
    const r = store.updatePacket(gap.id, { requestSubject: subject, requestText: body, aiDrafted: aiFilled });
    if (r === 'ok') {
      synced.current = { s: subject, b: body };
      toast.success(t('toast.saved'), { description: p.approvalStatus === 'approved' || p.approvalStatus === 'rejected' ? t('toast.backToDraft') : sup.name });
    }
    setAiFilled(false);
  };
  const discard = () => {
    setSubject(p.requestSubject);
    setBody(p.requestText);
    setAiFilled(false);
  };
  const submit = () => {
    if (store.submitPacket(gap.id)) toast.success(t('toast.submitted'), { description: t('toast.submittedBody', { name: sup.name }) });
  };
  const sod = sodBlock(me, gap);
  const daysSinceExpiry = gap.rule === 'insurance' && sup.insuranceExpiry < reviewDate ? diffDays(sup.insuranceExpiry, reviewDate) : 0;

  return (
    <div className="space-y-4" data-testid={'packet-editor-' + gap.id}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <ColumnBadge column={column} />
        <ApprovalBadge status={p.approvalStatus} />
        {passing && (
          <span className="inline-flex items-center gap-1 rounded-full bg-ok/10 px-2 py-0.5 text-[11px] font-medium text-ok" data-testid="status-passing-now">
            <RefreshCw className="size-3" />{t('gap.passingNow')}
          </span>
        )}
        <span className="id-mono ml-auto text-muted-foreground">{gap.id}</span>
      </div>

      {daysSinceExpiry > 0 && !gap.resolvedAt && (
        <div className="flex items-center gap-2 rounded-md bg-bad/8 px-3 py-2 text-xs text-bad" data-testid="text-days-since-expiry">
          <AlertCircle className="size-3.5" />
          {t('gap.expiredSince', { date: fmtDate(sup.insuranceExpiry), n: daysSinceExpiry })}
        </div>
      )}
      {p.approvalStatus === 'rejected' && p.rejectionReason && (
        <div className="rounded-md border border-bad/25 bg-bad/5 px-3 py-2 text-sm" data-testid="text-rejection-reason">
          <div className="text-xs font-semibold text-bad">{t('packet.rejectedBy', { name: personName(p.decidedBy) })}</div>
          <div className="mt-0.5">{p.rejectionReason}</div>
          <div className="mt-1 text-xs text-muted-foreground">{t('packet.rejectedHint')}</div>
        </div>
      )}
      {p.approvalStatus === 'approved' && !gap.resolvedAt && (
        <div className="flex items-start gap-2 rounded-md border border-brand-accent/60 bg-brand-accent/15 px-3 py-2 text-xs" data-testid="text-approved-open">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          {p.evidence ? t('packet.approvedInvalid') : t('packet.approvedNoEvidence')}
        </div>
      )}
      {gap.resolvedAt && (
        <div className="flex items-center gap-2 rounded-md border border-ok/30 bg-ok/8 px-3 py-2 text-xs text-ok" data-testid="text-resolved">
          <Lock className="size-3.5" />{t('packet.resolvedNote', { name: personName(p.decidedBy) })}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="text-xs font-medium">{t('field.owner')}</span>
          <Tooltip open={ownerPerm.allowed ? false : undefined}>
            <TooltipTrigger asChild>
              <span className="block">
                <SelectNative
                  className="w-full"
                  value={gap.ownerId}
                  disabled={!ownerPerm.allowed}
                  data-testid="select-owner"
                  onChange={(e) => {
                    if (store.updatePacket(gap.id, { ownerId: e.target.value }) === 'ok') toast.success(t('toast.ownerChanged', { name: personName(e.target.value) }));
                  }}
                >
                  <option value="amelie">Amelie Roux</option>
                  <option value="elise" disabled={gap.rule !== 'dpa'}>{'Elise Bernard' + (gap.rule !== 'dpa' ? ' — ' + t('packet.dpaOnlyOwner') : '')}</option>
                </SelectNative>
              </span>
            </TooltipTrigger>
            <TooltipContent>{permText(ownerPerm)}</TooltipContent>
          </Tooltip>
        </label>
        <label className="space-y-1">
          <span className="flex items-center justify-between text-xs font-medium">{t('field.dueDate')}<DueLabelInline due={gap.dueDate} done={!!gap.resolvedAt} /></span>
          <Tooltip open={duePerm.allowed ? false : undefined}>
            <TooltipTrigger asChild>
              <span className="block">
                <Input
                  type="date"
                  className="h-8"
                  value={gap.dueDate}
                  disabled={!duePerm.allowed}
                  data-testid="input-due-date"
                  onChange={(e) => {
                    if (e.target.value && store.updatePacket(gap.id, { dueDate: e.target.value }) === 'ok') toast.success(t('toast.dueChanged', { date: fmtDate(e.target.value) }));
                  }}
                />
              </span>
            </TooltipTrigger>
            <TooltipContent>{permText(duePerm)}</TooltipContent>
          </Tooltip>
        </label>
      </div>

      <Section
        title={t('packet.request')}
        aside={
          <GatedButton perm={aiPerm} size="sm" variant="outline" className="h-7 gap-1.5 border-primary/25 text-primary" onClick={generate} disabled={draft.isPending} data-testid="button-ai-draft">
            <Sparkles className={cn('size-3.5', draft.isPending && 'animate-pulse')} />
            {draft.isPending ? t('ai.drafting') : t('ai.draft')}
          </GatedButton>
        }
      >
        <div className={cn('relative space-y-2 transition-opacity', draft.isPending && 'opacity-60')}>
          {draft.isPending && (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-md bg-card/60 backdrop-blur-[1px]" data-testid="status-ai-pending">
              <div className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs shadow-sm">
                <span className="flex gap-0.5">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-primary" style={{ animationDelay: i * 120 + 'ms' }} />)}</span>
                {t('ai.inProgress', { name: sup.name })}
              </div>
            </div>
          )}
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} disabled={!editPerm.allowed} placeholder={t('packet.subjectHint')} className="h-8 font-medium" data-testid="input-request-subject" />
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} disabled={!editPerm.allowed} placeholder={t('packet.bodyHint')} className="min-h-[150px] text-[13px] leading-relaxed" data-testid="input-request-text" />
        </div>
        {errorMsg && !draft.isPending && (
          <div className="mt-2 flex items-center gap-2 rounded-md border border-bad/30 bg-bad/5 px-3 py-2 text-xs text-bad" data-testid="text-ai-error">
            <AlertCircle className="size-3.5 shrink-0" />
            <span className="flex-1">{t('ai.failed')}: {errorMsg}</span>
            <Button size="sm" variant="outline" className="h-6 text-xs" onClick={generate} data-testid="button-ai-retry">{t('common.retry')}</Button>
          </div>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {(aiFilled || (p.aiDrafted && !dirty)) && (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground" data-testid="text-ai-note">
              <Sparkles className="size-3 text-brand-accent-foreground" />{t('ai.note')}
            </span>
          )}
          {!editPerm.allowed && <span className="text-[11px] text-muted-foreground">{permText(editPerm)}</span>}
          <div className="ml-auto flex gap-2">
            {dirty && <Button size="sm" variant="ghost" onClick={discard} data-testid="button-discard"><Undo2 className="size-3.5" />{t('common.discard')}</Button>}
            <Button size="sm" variant={dirty ? 'default' : 'outline'} onClick={save} disabled={!dirty || !editPerm.allowed} data-testid="button-save-request"><Save className="size-3.5" />{t('common.save')}</Button>
          </div>
        </div>
      </Section>

      <Section
        title={t('packet.evidence')}
        aside={!p.evidence && !showEvidence ? (
          <GatedButton perm={evPerm} size="sm" variant="outline" className="h-7" onClick={() => setShowEvidence(true)} data-testid="button-open-evidence"><Paperclip className="size-3.5" />{t('evidence.attach')}</GatedButton>
        ) : p.evidence && !showEvidence && !gap.resolvedAt ? (
          <GatedButton perm={evPerm} size="sm" variant="ghost" className="h-7" onClick={() => setShowEvidence(true)} data-testid="button-replace-evidence">{t('evidence.replace')}</GatedButton>
        ) : null}
      >
        {p.evidence && <EvidenceCard ev={p.evidence} rule={gap.rule} reviewDate={reviewDate} />}
        {!p.evidence && !showEvidence && <p className="text-xs text-muted-foreground">{t('evidence.none', { doc: tk('doc.' + gap.rule) })}</p>}
        {showEvidence && (
          <div className="mt-2">
            <EvidenceForm
              defaultRule={gap.rule}
              reviewDate={reviewDate}
              disabled={!evPerm.allowed}
              onCancel={() => setShowEvidence(false)}
              onSubmit={(ev) => {
                if (store.updatePacket(gap.id, { evidence: ev }) === 'ok') {
                  toast.success(t('toast.evidenceAttached'), { description: sup.name + ' · ' + ev.reference });
                  setShowEvidence(false);
                }
              }}
            />
          </div>
        )}
      </Section>

      <Section title={t('packet.approval')}>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>{t('packet.createdBy')}: <PersonChip id={p.createdBy} /></span>
            <span>{t('packet.lastEditedBy')}: <PersonChip id={p.lastEditedBy} /></span>
          </div>
          {sod && p.approvalStatus === 'submitted' && (
            <div className="flex items-start gap-2 rounded-md border border-primary/20 bg-secondary/70 px-3 py-2 text-xs" data-testid="text-sod">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-primary" />
              {t(sod.kind === 'edited' ? 'reason.sodEdited' : 'reason.sodCreated', { name: sod.name })}
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-1">
            {p.approvalStatus === 'submitted' ? (
              <span className="text-xs text-muted-foreground">{t('packet.awaitingDirector')}</span>
            ) : (
              <span className="text-xs text-muted-foreground">{t('packet.submitHint')}</span>
            )}
            {p.approvalStatus === 'submitted' ? (
              <Link href={'/review?gap=' + gap.id} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium hover:bg-accent" data-testid="link-open-review">
                {t('packet.openReview')}<ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <GatedButton perm={submitPerm} size="sm" onClick={submit} data-testid="button-submit-packet"><Send className="size-3.5" />{t('packet.submit')}</GatedButton>
            )}
          </div>
        </div>
      </Section>

      <Section title={t('packet.history')} aside={<History className="size-3.5 text-muted-foreground" />}>
        <PacketHistory gap={gap} />
      </Section>
    </div>
  );
}

function DueLabelInline({ due, done }: { due: string; done: boolean }) {
  if (done) return null;
  return <span className="font-normal"><DueLabelCompact due={due} /></span>;
}
function DueLabelCompact({ due }: { due: string }) {
  return <span className="[&>span]:flex-row [&>span>span:first-child]:hidden"><DueLabel due={due} /></span>;
}
