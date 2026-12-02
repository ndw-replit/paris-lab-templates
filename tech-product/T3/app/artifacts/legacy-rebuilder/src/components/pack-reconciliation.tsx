import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Send, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useDraftReconciliationNote } from '@workspace/api-client-react';
import type { ReconciliationJobInput, ReconciliationRateInput } from '@workspace/api-client-react';
import { brand } from '@/config/brand';
import { useStore } from '@/store/store';
import { useT } from '@/i18n/translations';
import { canEditSite, canSubmitPack } from '@/lib/permissions';
import { ROLE_LABEL_EN, current, jobRow, packJobs, rateSnapshot, sumTotals } from '@/lib/costing';
import type { Pack } from '@/lib/types';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { GuardedButton, Mono, StatusBadge } from '@/components/common';
import { cn } from '@/lib/utils';

/** Pack-level reconciliation: AI "Explain differences", editable note, and Submit cost pack. */
export function PackReconciliation({ pack, compact }: { pack: Pack; compact?: boolean }) {
  const store = useStore();
  const { state, me } = store;
  const { t, lang, eur, pct } = useT();
  const [note, setNote] = useState(pack.note);
  const [aiMeta, setAiMeta] = useState<{ model: string; at: string } | null>(null);
  const initFor = useRef<string | null>(null);
  useEffect(() => {
    if (initFor.current !== pack.id) {
      initFor.current = pack.id;
      setNote(pack.note);
      setAiMeta(null);
    }
  }, [pack.id, pack.note]);

  const mutation = useDraftReconciliationNote();
  const jobs = packJobs(state.jobs, pack);
  const rows = jobs.map((j) => jobRow(j, state.packs, state.tolerance));
  const totals = sumTotals(rows);
  const exceptions = rows.filter((r) => r.exception);
  const missing = exceptions.filter((r) => !r.job.explanation.trim());
  const edit = canEditSite(me, pack.site, pack.status);
  const submit = canSubmitPack(me, pack, state);
  const dirty = note !== pack.note;

  const runAi = () => {
    const rates: ReconciliationRateInput[] = rateSnapshot(state.rates, pack.site, pack.period).map((r) => ({
      role: ROLE_LABEL_EN[r.role], site: r.site === '*' ? 'All sites' : r.site, oldRateEur: r.oldRate, newRateEur: r.newRate, effectiveDate: r.effectiveDate, reason: r.reason, author: r.author,
    }));
    const jobInputs: ReconciliationJobInput[] = rows.map((r) => ({
      jobId: r.id, site: r.site, period: r.period, role: ROLE_LABEL_EN[r.role], hours: r.hours, rateEur: r.rate, labourEur: r.labour,
      partsEur: r.parts, travelEur: r.travel, totalEur: r.total, workbookTotalEur: r.workbook, differenceEur: r.diffEur,
      differencePct: Math.round(r.diffPct * 100) / 100, version: current(r.job).version, existingExplanation: r.job.explanation || null,
    }));
    mutation.mutate(
      {
        data: {
          language: lang, companyName: brand.companyName, site: pack.site, period: pack.period, tolerancePct: state.tolerance,
          isMonthToDate: pack.period === state.today.slice(0, 7), jobs: jobInputs, rates,
        },
      },
      {
        onSuccess: (draft) => {
          setNote(draft.note);
          setAiMeta({ model: draft.model, at: draft.generatedAt });
          store.recordAiDraft(pack.id, draft.note, draft.model);
          toast.success(t('toast.aiDrafted'), { description: t('toast.aiDraftedBody') });
        },
      },
    );
  };

  const errMsg = (() => {
    const e = mutation.error as { data?: { error?: string } | null; message?: string } | null;
    if (!e) return '';
    return e.data?.error || e.message || t('ai.errorGeneric');
  })();

  return (
    <div className="space-y-4" data-testid={`pack-recon-${pack.id}`}>
      {!compact && (
        <div className="grid grid-cols-4 gap-px overflow-hidden rounded-md border border-border bg-border text-center">
          {[
            [t('recon.appTotal'), eur(totals.total)],
            [t('recon.workbookTotal'), eur(totals.workbook)],
            [t('recon.difference'), eur(totals.total - totals.workbook)],
            [t('recon.exceptions'), String(exceptions.length)],
          ].map(([k, v]) => (
            <div key={k} className="bg-card px-2 py-2">
              <div className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{k}</div>
              <div className="num mt-0.5 text-[15px] font-semibold text-primary">{v}</div>
            </div>
          ))}
        </div>
      )}

      {exceptions.length > 0 && (
        <div className="rounded-md border border-border bg-card">
          <div className="border-b border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t('recon.exceptionsAt', { tol: pct(state.tolerance).replace('+', '') })}</div>
          {exceptions.map((r) => (
            <div key={r.id} className="flex items-start gap-3 border-b border-border/60 px-3 py-2 text-xs last:border-0">
              <Mono className="pt-0.5 text-primary">{r.id}</Mono>
              <span className="num pt-0.5 text-[hsl(9_60%_40%)]">{pct(r.diffPct)}</span>
              <span className={cn('flex-1', r.job.explanation ? 'text-foreground' : 'italic text-[hsl(9_60%_40%)]')}>{r.job.explanation || t('recon.noExplanation')}</span>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-md border border-[hsl(43_55%_75%)] bg-[linear-gradient(180deg,hsl(var(--accent-soft)/0.6),hsl(var(--card)))] p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[13px] font-semibold text-primary">{t('recon.packNote')}</div>
            <div className="text-[11px] text-muted-foreground">{t('recon.packNoteHint', { pack: pack.id })}</div>
          </div>
          <GuardedButton
            check={edit}
            size="sm"
            variant="outline"
            className="bg-card"
            onClick={runAi}
            disabled={mutation.isPending || jobs.length === 0}
            data-testid="button-explain-differences"
          >
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles className="text-[hsl(38_80%_42%)]" />}
            {mutation.isPending ? t('ai.running') : t('ai.button')}
          </GuardedButton>
        </div>

        {mutation.isPending ? (
          <div className="space-y-2 rounded-md border border-border bg-card p-3" data-testid="ai-loading">
            {[92, 80, 86, 60].map((w, i) => (
              <div key={i} className="h-3 animate-pulse rounded bg-muted" style={{ width: `${w}%` }} />
            ))}
            <div className="pt-1 text-[11px] text-muted-foreground">{t('ai.loading')}</div>
          </div>
        ) : (
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={!edit.ok}
            rows={compact ? 5 : 7}
            className="resize-y bg-card text-[13px] leading-relaxed"
            data-testid="textarea-pack-note"
          />
        )}

        {mutation.isError && (
          <div className="mt-2 flex items-start gap-2 rounded-md border border-[hsl(9_50%_78%)] bg-[hsl(9_70%_96%)] p-2.5 text-xs text-[hsl(9_60%_34%)]" data-testid="ai-error">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">
              <div className="font-semibold">{t('ai.errorTitle')}</div>
              <div>{errMsg}</div>
            </div>
            <Button size="sm" variant="outline" className="h-7 bg-card" onClick={runAi} data-testid="button-ai-retry">
              <RefreshCw className="h-3.5 w-3.5" />{t('common.retry')}
            </Button>
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-muted-foreground">
            {aiMeta ? t('ai.generatedBy', { model: aiMeta.model }) : dirty ? t('recon.unsaved') : pack.note ? t('recon.savedNote') : t('recon.noNote')}
          </div>
          <GuardedButton
            check={edit}
            size="sm"
            disabled={!dirty || !note.trim()}
            onClick={() => {
              store.savePackNote(pack.id, note.trim());
              setNote(note.trim());
              setAiMeta(null);
              toast.success(t('toast.noteSaved', { pack: pack.id }));
            }}
            data-testid="button-save-note"
          >
            {t('recon.saveNote')}
          </GuardedButton>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <StatusBadge status={pack.status} />
          <Mono className="text-muted-foreground">{pack.id}</Mono>
          {missing.length > 0 ? (
            <span className="flex items-center gap-1 text-[hsl(9_60%_40%)]"><AlertTriangle className="h-3.5 w-3.5" />{t('recon.missingCount', { n: missing.length })}</span>
          ) : (
            <span className="flex items-center gap-1 text-[hsl(var(--ok))]"><CheckCircle2 className="h-3.5 w-3.5" />{t('recon.allExplained')}</span>
          )}
        </div>
        <GuardedButton
          check={dirty && submit.ok ? { ok: false, reason: 'reason.unsavedNote' } : submit}
          size="sm"
          onClick={() => {
            store.submitPack(pack.id);
            toast.success(t('toast.submitted', { pack: pack.id }), { description: t('toast.submittedBody', { v: pack.snapshots.length + 1 }) });
          }}
          data-testid="button-submit-pack"
        >
          <Send />{t('action.submit')}
        </GuardedButton>
      </div>
    </div>
  );
}
