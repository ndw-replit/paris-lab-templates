import { useEffect, useRef, useState } from 'react';
import { AlertCircle, RotateCcw, Save, Sparkles } from 'lucide-react';
import { useDraftTalkTrack } from '@workspace/api-client-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Guard } from '@/components/common/guard';
import { Panel } from '@/components/common/panel';
import { PersonChip } from '@/components/common/person-chip';
import { branding } from '@/config/branding';
import type { Pack, Prospect } from '@/data/types';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { editBlocker } from '@/lib/pack-rules';
import { recordAiDraft, saveTalkTrack } from '@/store/actions';
import { versionById } from '@/store/selectors';
import { useAppState } from '@/store/store';

function errorMessage(err: unknown, fallback: string): string {
  const e = err as { data?: { error?: string } | null; message?: string } | null;
  return e?.data?.error || e?.message || fallback;
}

export function TalkTrackTab({ pack, prospect }: { pack: Pack; prospect: Prospect }) {
  const s = useAppState();
  const i18n = useI18n();
  const { t, lang, configTitle, versionLabel, stepTitle, stepCallout, fmtDateTime } = i18n;
  const { toast } = useToast();
  const [text, setText] = useState(pack.talkTrack);
  const [fromAi, setFromAi] = useState(false);
  const lastPack = useRef(pack.id);
  useEffect(() => {
    if (lastPack.current !== pack.id) {
      lastPack.current = pack.id;
      setText(pack.talkTrack);
      setFromAi(false);
    }
  }, [pack.id, pack.talkTrack]);

  const draft = useDraftTalkTrack();
  const fixed = versionById(s, pack.versionId);
  const blocker = editBlocker(pack, s.currentPerson, 'draftTalkTrack', i18n);
  const aiBlocker = blocker ?? (!fixed ? t('pack.missingVersion') : !fixed.config.steps.length ? t('tour.emptyBody') : null);
  const dirty = text !== pack.talkTrack;

  const runDraft = () => {
    if (!fixed) return;
    draft.mutate(
      {
        data: {
          language: lang,
          presentingCompany: branding.companyName,
          prospectName: prospect.name,
          region: prospect.region,
          priority: prospect.priority,
          moduleName: t(`module.${fixed.config.moduleId}.name`),
          configurationTitle: configTitle(fixed.config),
          configurationVersion: versionLabel(fixed),
          meetingDate: prospect.meetingDate,
          tourSteps: fixed.config.steps.map((st) => ({ title: stepTitle(st), callout: stepCallout(st) })),
        },
      },
      {
        onSuccess: (res) => {
          setText(res.talkTrack);
          setFromAi(true);
          recordAiDraft(pack.id);
          toast({ title: t('toast.aiDrafted'), description: t('toast.aiDraftedBody') });
        },
      },
    );
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Panel
        title={t('talk.title')}
        subtitle={pack.talkTrackSavedAt ? t('talk.savedAt', { date: fmtDateTime(pack.talkTrackSavedAt) }) : t('talk.notSaved')}
        actions={
          <Guard blocked={!!aiBlocker} reason={aiBlocker ?? undefined}>
            <Button size="sm" variant="outline" disabled={!!aiBlocker || draft.isPending} onClick={runDraft} data-testid="button-draft-talk-track" className="border-accent bg-[hsl(var(--accent-soft))] hover:bg-accent/40">
              <Sparkles className={`mr-1.5 h-3.5 w-3.5 ${draft.isPending ? 'animate-pulse' : ''}`} />
              {draft.isPending ? t('talk.drafting') : t('talk.draft')}
            </Button>
          </Guard>
        }
      >
        {draft.isError && (
          <div className="mb-3 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3" data-testid="error-ai-draft">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-semibold text-destructive">{t('talk.errorTitle')}</div>
              <div className="text-[12px] text-foreground/80">{errorMessage(draft.error, t('talk.errorFallback'))}</div>
            </div>
            <Button size="sm" variant="outline" onClick={runDraft} data-testid="button-retry-draft"><RotateCcw className="mr-1.5 h-3.5 w-3.5" />{t('common.retry')}</Button>
          </div>
        )}
        {draft.isPending ? (
          <div className="space-y-2.5 rounded-lg border border-border bg-card p-4" data-testid="loading-ai-draft">
            <div className="mb-3 flex items-center gap-2 text-[12px] text-muted-foreground"><Sparkles className="h-3.5 w-3.5 animate-pulse text-accent-foreground" />{t('talk.draftingBody', { prospect: prospect.name })}</div>
            {[92, 100, 84, 96, 70, 88, 60].map((w, i) => <Skeleton key={i} className="h-3" style={{ width: `${w}%` }} />)}
          </div>
        ) : (
          <Guard blocked={!!blocker} reason={blocker ?? undefined}>
            <div className="w-full">
              <Textarea value={text} disabled={!!blocker} onChange={(e) => setText(e.target.value)} rows={16} placeholder={t('talk.hint')} data-testid="input-talk-track" className="min-h-[320px] bg-card text-[13px] leading-relaxed" />
            </div>
          </Guard>
        )}
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-[11.5px] text-muted-foreground">
            {fromAi && dirty ? t('talk.aiUnsaved') : dirty ? t('talk.unsaved') : t('talk.words', { n: text.trim() ? text.trim().split(/\s+/).length : 0 })}
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" disabled={!dirty || !!blocker} onClick={() => { setText(pack.talkTrack); setFromAi(false); }} data-testid="button-discard-talk-track">{t('common.discard')}</Button>
            <Guard blocked={!!blocker} reason={blocker ?? undefined}>
              <Button size="sm" disabled={!!blocker || !dirty || !text.trim()} data-testid="button-save-talk-track"
                onClick={() => {
                  saveTalkTrack(pack.id, text);
                  setFromAi(false);
                  toast({ title: t('toast.talkTrackSaved'), description: prospect.name });
                }}
              >
                <Save className="mr-1.5 h-3.5 w-3.5" />{t('common.save')}
              </Button>
            </Guard>
          </div>
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title={t('talk.owner')}>
          <PersonChip id={pack.owner} />
        </Panel>
        <Panel title={t('talk.groundedIn')}>
          <div className="space-y-2 text-[12px]">
            <div className="rounded-md bg-[hsl(var(--accent-soft))] px-2.5 py-2 text-accent-foreground">{prospect.priority}</div>
            <div className="text-muted-foreground">{fixed ? `${t(`module.${fixed.config.moduleId}.name`)} · ${versionLabel(fixed)}` : t('pack.noVersion')}</div>
            <div className="text-muted-foreground">{t('talk.language', { lang: lang.toUpperCase() })}</div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
