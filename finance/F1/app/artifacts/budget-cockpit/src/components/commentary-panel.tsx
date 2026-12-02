import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, CheckCircle2, FileCheck2, History, Loader2, RotateCcw, Save, Scale, Send, ShieldAlert, Sparkles, X } from 'lucide-react';
import { useDraftCommentary } from '@workspace/api-client-react';
import type { CommentaryDraftInput } from '@workspace/api-client-react';
import { brand } from '@/config/brand';
import { MONTHS, TICKETS, type Commentary, type MonthId } from '@/data/seed';
import { useI18n } from '@/i18n';
import { useStore } from '@/lib/store';
import { canDecide, canEdit, sodReason } from '@/lib/permissions';
import { commentaryFor, costCentreById, dueDateFor, emailFor, personById, rowFor } from '@/lib/finance';
import { isOverdue } from '@/lib/today';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { GuardedButton } from '@/components/guarded-button';
import { OverdueBadge, StatusBadge } from '@/components/status-badge';
import { EmptyState } from '@/components/empty-state';
import { RejectDialog } from '@/components/reject-dialog';
import { PersonChip } from '@/components/person-chip';
import { cn } from '@/lib/utils';

export function CommentaryPanel({ ccId, month, compact = false }: { ccId: string; month: MonthId; compact?: boolean }) {
  const { t, f } = useI18n();
  const row = rowFor(ccId, month);
  if (!row) return null;
  if (!row.flagged) {
    return (
      <EmptyState
        icon={Scale}
        title={t('commentary.notRequiredTitle')}
        description={t('commentary.notRequiredDesc', { pct: f.pct(row.variancePct), month: f.monthLong(month) })}
      />
    );
  }
  return <CommentaryEditor key={`${ccId}-${month}`} ccId={ccId} month={month} compact={compact} />;
}

function errorMessage(err: unknown): string {
  const e = err as { message?: string; data?: { error?: string } | null } | null;
  return e?.data?.error || e?.message || '';
}

function CommentaryEditor({ ccId, month, compact }: { ccId: string; month: MonthId; compact: boolean }) {
  const { t, f, lang } = useI18n();
  const { toast } = useToast();
  const store = useStore();
  const { user } = store;
  const cc = costCentreById(ccId)!;
  const row = rowFor(ccId, month)!;
  const c: Commentary | undefined = commentaryFor(store.state.commentaries, ccId, month);

  const [text, setText] = useState(c?.text ?? '');
  const [ai, setAi] = useState(c?.aiAssisted ?? false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [justDecided, setJustDecided] = useState<null | 'approved' | 'submitted' | 'saved'>(null);

  useEffect(() => {
    setText(c?.text ?? '');
    setAi(c?.aiAssisted ?? false);
  }, [c?.id, c?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!justDecided) return;
    const id = setTimeout(() => setJustDecided(null), 1800);
    return () => clearTimeout(id);
  }, [justDecided]);

  const draft = useDraftCommentary();
  const editCheck = canEdit(user, cc, c);
  const aiCheck = canEdit(user, cc, c, 'commentary.ai');
  const submitCheck = canEdit(user, cc, c, 'commentary.submit');
  const decideCheck = c ? canDecide(user, c) : null;
  const sod = c && c.status === 'submitted' ? sodReason(user, c) : null;
  const status = c?.status ?? 'not_started';
  const dueDate = c?.dueDate ?? dueDateFor(month);
  const open = status !== 'approved';
  const dirty = text !== (c?.text ?? '');
  const empty = text.trim().length === 0;
  const owner = personById(cc.ownerId)!;

  const input = useMemo<CommentaryDraftInput>(() => {
    const email = emailFor(ccId);
    const from = email ? personById(email.fromId) : undefined;
    return {
      companyName: brand.companyName,
      costCentre: cc.name,
      month,
      budgetEurK: row.budget,
      actualEurK: row.actual,
      varianceEurK: row.varianceK,
      variancePct: row.variancePct,
      ownerName: owner.name,
      trend: MONTHS.filter((m) => m <= month).map((m) => {
        const r = rowFor(ccId, m)!;
        return { month: m, budgetEurK: r.budget, actualEurK: r.actual, variancePct: r.variancePct };
      }),
      ownerEmail: email && from ? { date: email.date, from: `${from.name} <${from.email}>`, subject: email.subject, body: email.body } : null,
      ticketTrend: cc.driver === 'tickets' ? TICKETS.filter((x) => x.month <= month).map((x) => ({ ...x })) : [],
      language: lang,
    };
  }, [ccId, month, lang, cc, row, owner]);

  const runAi = () => {
    draft.mutate(
      { data: input },
      {
        onSuccess: (res) => {
          setText(res.text);
          setAi(true);
          store.logAiDraft(ccId, month, res.model, res.text);
          toast({ title: t('toast.aiDraftTitle'), description: t('toast.aiDraftDesc') });
        },
      },
    );
  };

  const save = () => {
    store.saveDraft(ccId, month, text.trim(), ai);
    setJustDecided('saved');
    toast({ title: t('toast.savedTitle'), description: t('toast.savedDesc', { cc: cc.name }) });
  };
  const submit = () => {
    store.submit(ccId, month, text.trim(), ai);
    setJustDecided('submitted');
    toast({ title: t('toast.submittedTitle'), description: t('toast.submittedDesc', { cc: cc.name, name: personById(c?.approverId ?? 'thomas')!.name }) });
  };
  const approve = () => {
    if (!c) return;
    store.approve(c.id);
    setJustDecided('approved');
    toast({ title: t('toast.approvedTitle'), description: t('toast.approvedDesc', { cc: cc.name, month: f.month(month) }) });
  };

  const saveCheck = editCheck.ok && !dirty && c?.status !== 'rejected' ? { ok: false, reason: 'perm.nothingToSave' as const } : editCheck;
  const submitGuard = submitCheck.ok && empty ? { ok: false, reason: 'perm.emptyText' as const } : submitCheck;

  return (
    <div className={cn('grid gap-5', compact ? 'grid-cols-1' : 'lg:grid-cols-[minmax(0,1fr)_280px]')}>
      <div className="min-w-0 space-y-4">
        {/* status strip */}
        <div className="flex flex-wrap items-center gap-2">
          <AnimatePresence mode="popLayout">
            <motion.span key={status} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 24 }}>
              <StatusBadge status={status} />
            </motion.span>
          </AnimatePresence>
          {open && isOverdue(dueDate) && <OverdueBadge />}
          {ai && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[hsl(var(--accent)/0.7)] bg-[hsl(var(--accent)/0.15)] px-2 py-[1px] text-[11px] font-medium leading-5 text-accent-foreground" data-testid="badge-ai-assisted">
              <Sparkles className="h-3 w-3" /> {t('commentary.aiAssisted')}
            </span>
          )}
          <span className="ml-auto text-[12px] text-muted-foreground tabular-nums">
            {t('commentary.dueOn', { date: f.date(dueDate) })}
          </span>
        </div>

        {sod && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5 rounded-md border border-[hsl(var(--accent)/0.8)] bg-[hsl(var(--accent)/0.14)] px-3 py-2.5 text-[12.5px] leading-snug text-accent-foreground" data-testid="notice-sod">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <span className="font-semibold">{t('sod.title')}</span> {t(sod)}
            </div>
          </motion.div>
        )}

        {c?.status === 'rejected' && c.rejectionReason && (
          <div className="flex gap-2.5 rounded-md border border-[hsl(var(--destructive)/0.3)] bg-[hsl(var(--destructive)/0.06)] px-3 py-2.5 text-[12.5px] leading-snug" data-testid="notice-rejection">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(var(--destructive))]" />
            <div>
              <div className="font-semibold text-[hsl(var(--destructive))]">
                {t('commentary.rejectedBy', { name: personById(c.decidedBy)?.name ?? '', date: f.dateTime(c.decidedAt ?? c.updatedAt) })}
              </div>
              <div className="mt-0.5 text-foreground/80">“{c.rejectionReason}”</div>
            </div>
          </div>
        )}

        {/* editor */}
        <div className="relative">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            readOnly={!editCheck.ok || draft.isPending}
            rows={compact ? 7 : 6}
            placeholder={editCheck.ok ? t('commentary.hint', { cc: cc.name }) : t('commentary.readOnlyHint')}
            className={cn('resize-none bg-card text-[13.5px] leading-relaxed', !editCheck.ok && 'bg-muted/40 text-foreground/85', ai && 'border-[hsl(var(--accent)/0.9)]')}
            data-testid="input-commentary"
          />
          <AnimatePresence>
            {draft.isPending && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col justify-center gap-2 rounded-md border border-[hsl(var(--accent)/0.8)] bg-card/95 px-4" data-testid="ai-loading">
                <div className="flex items-center gap-2 text-[12.5px] font-medium text-foreground">
                  <Sparkles className="h-4 w-4 animate-pulse text-[hsl(var(--accent-foreground))]" />
                  {t('commentary.aiWorking')}
                </div>
                <div className="space-y-1.5">
                  {[92, 84, 66].map((w, i) => (
                    <div key={w} className="shimmer h-2.5 rounded-full" style={{ width: `${w}%`, animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
                <div className="text-[11.5px] text-muted-foreground">{t('commentary.aiSources')}</div>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {justDecided && (
              <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }} className="pointer-events-none absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-[hsl(var(--ok))] text-primary-foreground shadow-md">
                <Check className="h-4 w-4" strokeWidth={3} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="flex items-center justify-between text-[11.5px] text-muted-foreground tabular-nums">
          <span>{dirty ? t('commentary.unsaved') : c ? t('commentary.savedAt', { date: f.dateTime(c.updatedAt) }) : t('commentary.noRecord')}</span>
          <span>{t('commentary.chars', { n: text.length })}</span>
        </div>

        {draft.isError && (
          <div className="flex items-center gap-3 rounded-md border border-[hsl(var(--destructive)/0.3)] bg-[hsl(var(--destructive)/0.06)] px-3 py-2 text-[12.5px]" data-testid="ai-error">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[hsl(var(--destructive))]" />
            <span className="min-w-0 flex-1">
              <span className="font-medium">{t('commentary.aiFailed')}</span> {errorMessage(draft.error)}
            </span>
            <button onClick={runAi} className="inline-flex items-center gap-1 rounded px-2 py-1 font-medium text-primary hover:bg-secondary" data-testid="button-ai-retry">
              <RotateCcw className="h-3.5 w-3.5" /> {t('common.retry')}
            </button>
          </div>
        )}

        {/* actions */}
        <div className="flex flex-wrap items-center gap-2">
          <GuardedButton check={aiCheck} variant="outline" size="sm" onClick={runAi} disabled={draft.isPending} className="border-[hsl(var(--accent)/0.9)] bg-[hsl(var(--accent)/0.12)]" data-testid="button-draft-ai">
            {draft.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {draft.isPending ? t('commentary.aiDrafting') : t('commentary.draftAi')}
          </GuardedButton>
          <GuardedButton check={saveCheck} variant="outline" size="sm" onClick={save} disabled={draft.isPending} data-testid="button-save-draft">
            <Save /> {t('commentary.saveDraft')}
          </GuardedButton>
          <GuardedButton check={submitGuard} size="sm" onClick={submit} disabled={draft.isPending} data-testid="button-submit">
            <Send /> {t('commentary.submit')}
          </GuardedButton>
          {c && c.status === 'submitted' && decideCheck && (
            <div className="ml-auto flex items-center gap-2">
              <GuardedButton check={decideCheck} variant="outline" size="sm" onClick={() => setRejectOpen(true)} className="text-[hsl(var(--destructive))]" data-testid="button-reject">
                <X /> {t('common.reject')}
              </GuardedButton>
              <GuardedButton check={decideCheck} size="sm" onClick={approve} className="bg-[hsl(var(--ok))] text-primary-foreground border-[hsl(var(--ok))]" data-testid="button-approve">
                <CheckCircle2 /> {t('common.approve')}
              </GuardedButton>
            </div>
          )}
        </div>
      </div>

      {/* meta + history */}
      <aside className="space-y-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 rounded-md border bg-card/70 p-3 text-[12px]">
          <Meta label={t('commentary.owner')}><PersonChip person={owner} /></Meta>
          <Meta label={t('commentary.approver')}><PersonChip person={personById(c?.approverId ?? 'thomas')} /></Meta>
          <Meta label={t('commentary.author')}><PersonChip person={personById(c?.createdBy)} /></Meta>
          <Meta label={t('commentary.lastEditor')}><PersonChip person={personById(c?.lastEditedBy)} /></Meta>
          <Meta label={t('commentary.submitter')}><PersonChip person={personById(c?.submittedBy)} /></Meta>
          {c?.decidedBy && <Meta label={t('commentary.decidedBy')}><PersonChip person={personById(c.decidedBy)} /></Meta>}
          <Meta label={t('commentary.variance')}>
            <span className="font-medium tabular-nums text-[hsl(var(--destructive))]">{f.signedK(row.varianceK)} · {f.pct(row.variancePct)}</span>
          </Meta>
        </dl>
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <History className="h-3.5 w-3.5" /> {t('commentary.history')}
          </div>
          {!c || c.history.length === 0 ? (
            <div className="rounded-md border border-dashed px-3 py-4 text-center text-[12px] text-muted-foreground">{t('commentary.noHistory')}</div>
          ) : (
            <ol className="relative space-y-3 border-l border-border pl-4" data-testid="list-history">
              {[...c.history].reverse().map((v, i) => (
                <motion.li key={`${v.at}-${i}`} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="relative">
                  <span className={cn('absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-background', v.action === 'approve' ? 'bg-[hsl(var(--ok))]' : v.action === 'reject' ? 'bg-[hsl(var(--destructive))]' : v.action === 'submit' ? 'bg-accent' : 'bg-primary/50')} />
                  <div className="text-[12px] font-medium text-foreground">
                    {t(`version.${v.action}`)} · <span className="font-normal text-muted-foreground">{personById(v.by)?.name}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground tabular-nums">{f.dateTime(v.at)}</div>
                  {(v.action === 'create' || v.action === 'edit') && <p className="mt-1 line-clamp-3 text-[11.5px] leading-snug text-foreground/70">{v.text}</p>}
                  {v.note && <p className="mt-1 text-[11.5px] italic text-foreground/70">“{v.note}”</p>}
                </motion.li>
              ))}
            </ol>
          )}
        </div>
        {c?.status === 'approved' && (
          <div className="flex items-center gap-2 rounded-md border border-[hsl(var(--ok)/0.35)] bg-[hsl(var(--ok)/0.08)] px-3 py-2 text-[12px] text-[hsl(var(--ok))]">
            <FileCheck2 className="h-4 w-4" /> {t('commentary.closedOut', { date: f.date(c.decidedAt ?? c.updatedAt) })}
          </div>
        )}
      </aside>

      {c && (
        <RejectDialog
          open={rejectOpen}
          onOpenChange={setRejectOpen}
          subject={`${cc.name} · ${f.month(month)}`}
          onConfirm={(reason) => {
            store.reject(c.id, reason);
            setRejectOpen(false);
            toast({ title: t('toast.rejectedTitle'), description: t('toast.rejectedDesc', { cc: cc.name }) });
          }}
        />
      )}
    </div>
  );
}

function Meta({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-foreground">{children}</dd>
    </>
  );
}
