import { useState, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Sparkles } from 'lucide-react';
import { useDraftCloseCommunication } from '@workspace/api-client-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Guarded } from '@/components/kit';
import type { Task } from '@/data/seed';
import { buildDraftInput } from '@/lib/draft';
import { can } from '@/lib/permissions';
import { useStore, type CommFields } from '@/state/store';
import { toast } from 'sonner';

interface Props {
  kind: 'reminder' | 'status_note';
  initial: CommFields;
  editable: boolean;
  task?: Task;
  commId?: string;
  footer: (values: CommFields, aiUsed: boolean) => ReactNode;
}

export function CommEditor({ kind, initial, editable, task, commId, footer }: Props) {
  const { t, lang, me, state, actions } = useStore();
  const [v, setV] = useState<CommFields>(initial);
  const [aiUsed, setAiUsed] = useState(false);
  const ai = useDraftCloseCommunication();
  const comm = commId ? state.comms.find((c) => c.id === commId) : undefined;
  const aiCheck = can(me, comm ? 'comm.ai' : 'comm.ai', comm);

  const run = () => {
    const input = buildDraftInput({ kind, lang, me, t, tasks: state.tasks, task, recipientName: v.recipientName });
    ai.mutate(
      { data: input },
      {
        onSuccess: (d) => {
          setV((p) => ({ ...p, subject: d.subject, body: d.body }));
          setAiUsed(true);
          actions.logAiDraft(commId ?? task?.id ?? 'COM-new', commId);
          toast.success(t('toast.aiDrafted'), { description: t('toast.aiDraftedSub') });
        },
      },
    );
  };

  const err = ai.error as unknown as { data?: { error?: string } | null; message?: string } | null;
  const errMsg = err ? err.data?.error || err.message || t('ai.errorGeneric') : '';
  const set = (k: keyof CommFields) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }));
  const fieldCls = 'h-8 text-[13px] bg-card';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="space-y-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t('field.recipient')}</span>
          <Input className={fieldCls} value={v.recipientName} onChange={set('recipientName')} disabled={!editable} data-testid="input-recipient-name" />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t('field.email')}</span>
          <Input className={`${fieldCls} font-mono text-[12px]`} value={v.recipientEmail} onChange={set('recipientEmail')} disabled={!editable} data-testid="input-recipient-email" />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t('field.subject')}</span>
        <Input className={fieldCls} value={v.subject} onChange={set('subject')} disabled={!editable} data-testid="input-subject" />
      </label>
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t('field.body')}</span>
          <Guarded
            check={editable ? aiCheck : { allowed: false, reasonKey: aiCheck.reasonKey ?? 'reason.notEditable' }}
            size="sm"
            variant="outline"
            className="h-7 gap-1.5 border-accent/70 bg-accent/15 text-[12px] text-primary hover:bg-accent/30"
            onClick={run}
            disabled={ai.isPending}
            data-testid="button-draft-ai"
          >
            <Sparkles className={`h-3.5 w-3.5 ${ai.isPending ? 'animate-pulse' : ''}`} />
            {ai.isPending ? t('ai.drafting') : t('ai.draft')}
          </Guarded>
        </div>
        <div className="relative">
          <Textarea
            className="min-h-[220px] resize-y bg-card text-[13px] leading-relaxed"
            value={v.body}
            onChange={set('body')}
            disabled={!editable || ai.isPending}
            data-testid="input-body"
          />
          {ai.isPending && (
            <div className="absolute inset-0 space-y-2 rounded-md bg-card/90 p-3">
              {[92, 78, 85, 60, 88, 40].map((w, i) => (
                <div key={i} className="shimmer h-3 rounded bg-muted" style={{ width: `${w}%` }} />
              ))}
            </div>
          )}
        </div>
        {ai.isError && (
          <div className="flex items-start justify-between gap-3 rounded-md border border-st-late/30 bg-st-late/5 p-2.5 text-[12px] text-st-late rise" data-testid="text-ai-error">
            <div className="flex gap-2">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                <b>{t('ai.failed')}</b> {errMsg}
              </span>
            </div>
            <Button size="sm" variant="outline" className="h-7 gap-1 text-[12px]" onClick={run} data-testid="button-ai-retry">
              <RotateCcw className="h-3 w-3" />
              {t('ai.retry')}
            </Button>
          </div>
        )}
        {aiUsed && !ai.isError && (
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Sparkles className="h-3 w-3 text-[hsl(38_60%_45%)]" />
            {t('ai.reviewHint')}
          </p>
        )}
      </div>
      {footer(v, aiUsed)}
    </div>
  );
}
