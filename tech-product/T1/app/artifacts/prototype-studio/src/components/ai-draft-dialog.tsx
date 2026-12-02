import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw, Sparkles } from 'lucide-react';
import { useDraftProductBrief, type BriefDraft } from '@workspace/api-client-react';
import { brand } from '@/config/brand';
import { PRODUCT_IDEA } from '@/data/seed';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { GButton } from '@/components/kit';
import { THEME_IDS } from '@/components/theme-drawer';
import { useT } from '@/i18n/use-t';
import { useCan, useWorkspace, type BriefPatch } from '@/lib/store';
import type { BriefStoryEntry, ThemeId } from '@/lib/types';

export interface AiContext {
  themeIds: ThemeId[];
  pilotSiteIds: string[];
  durationWeeks: number;
  successMeasure: string;
}

interface EditableDraft {
  goal: string;
  problem: string;
  scope: string;
  outOfScope: string;
  stories: { title: string; story: string; criteria: string }[];
  durationWeeks: number;
  successMeasure: string;
  risks: string;
  model: string;
}

const toEditable = (d: BriefDraft): EditableDraft => ({
  goal: d.goal,
  problem: d.problem,
  scope: d.scope,
  outOfScope: d.outOfScope,
  stories: d.stories.slice(0, 3).map((s) => ({ title: s.title, story: s.story, criteria: s.acceptanceCriteria.join('\n') })),
  durationWeeks: d.durationWeeks,
  successMeasure: d.successMeasure,
  risks: d.risks.join('\n'),
  model: d.model,
});

export function AiDraftDialog({
  open,
  onOpenChange,
  context,
  onApply,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  context: AiContext;
  onApply: (patch: BriefPatch) => boolean;
}) {
  const { data, lang } = useWorkspace();
  const { t, f } = useT();
  const canScope = useCan('brief.pilotScope');
  const mutation = useDraftProductBrief();
  const [themes, setThemes] = useState<ThemeId[]>([]);
  const [storyIds, setStoryIds] = useState<string[]>([]);
  const [draft, setDraft] = useState<EditableDraft | null>(null);
  const [usedStoryIds, setUsedStoryIds] = useState<string[]>([]);

  const counts = useMemo(() => {
    const m = new Map<ThemeId, number>();
    data.comments.forEach((c) => m.set(c.themeId, (m.get(c.themeId) ?? 0) + 1));
    return m;
  }, [data.comments]);
  const ranked = useMemo(() => [...THEME_IDS].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0)), [counts]);

  useEffect(() => {
    if (!open) return;
    const initial = context.themeIds.length ? context.themeIds : ranked.slice(0, 3);
    setThemes(initial);
    setStoryIds(data.stories.filter((s) => initial.includes(s.themeId)).map((s) => s.id));
    setDraft(null);
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const toggleTheme = (id: ThemeId, on: boolean) => {
    const next = on ? [...themes, id] : themes.filter((x) => x !== id);
    setThemes(next);
    setStoryIds(data.stories.filter((s) => next.includes(s.themeId)).map((s) => s.id));
  };

  const selectedComments = data.comments.filter((c) => themes.includes(c.themeId));

  const generate = () => {
    const stories = data.stories.filter((s) => storyIds.includes(s.id));
    setUsedStoryIds(stories.map((s) => s.id));
    mutation.mutate(
      {
        data: {
          language: lang,
          companyName: brand.companyName,
          productName: brand.pilotProductName,
          productIdea: PRODUCT_IDEA,
          themes: themes.map((id) => {
            const cs = data.comments.filter((c) => c.themeId === id);
            return { name: t.themes[id], commentCount: cs.length, comments: cs.map((c) => c.comment) };
          }),
          stories: stories.map((s) => ({ id: s.id, title: s.title, story: s.story, acceptanceCriteria: s.acceptanceCriteria })),
          pilotSites: context.pilotSiteIds
            .map((id) => data.buildings.find((b) => b.id === id))
            .filter((b): b is NonNullable<typeof b> => !!b)
            .map((b) => `${b.name} (${b.region})`),
          durationWeeks: context.durationWeeks,
          successMeasure: context.successMeasure,
        },
      },
      { onSuccess: (res) => setDraft(toEditable(res)) },
    );
  };

  const errorMessage = (() => {
    const e = mutation.error as { data?: { error?: string } | null; message?: string } | null;
    if (!e) return '';
    return e.data?.error || e.message || '';
  })();

  const apply = () => {
    if (!draft) return;
    const stories: BriefStoryEntry[] = draft.stories.slice(0, 3).map((s, i) => ({
      storyId: usedStoryIds[i] ?? null,
      title: s.title.trim(),
      story: s.story.trim(),
      acceptanceCriteria: s.criteria.split('\n').map((x) => x.trim()).filter(Boolean),
    }));
    const patch: BriefPatch = {
      goal: draft.goal.trim(),
      problem: draft.problem.trim(),
      scope: draft.scope.trim(),
      outOfScope: draft.outOfScope.trim(),
      stories,
      themeIds: themes,
      successMeasure: draft.successMeasure.trim(),
      risks: draft.risks.split('\n').map((x) => x.trim()).filter(Boolean),
    };
    if (canScope.allowed && draft.durationWeeks > 0) patch.durationWeeks = Math.round(draft.durationWeeks);
    if (onApply(patch)) onOpenChange(false);
  };

  const set = <K extends keyof EditableDraft>(k: K, v: EditableDraft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <Dialog open={open} onOpenChange={(o) => !mutation.isPending && onOpenChange(o)}>
      <DialogContent className="flex max-h-[88dvh] max-w-[760px] flex-col gap-0 p-0">
        <DialogHeader className="border-b border-border px-6 pb-4 pt-5">
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-[hsl(40_75%_45%)]" />
            {draft ? t.ai.review : t.ai.title}
          </DialogTitle>
          <DialogDescription>{f(t.ai.subtitle, { language: t.ai.language })}</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {mutation.isPending && (
            <div className="space-y-4 py-2" data-testid="ai-progress">
              <div className="flex items-center gap-3">
                <span className="relative flex size-8 items-center justify-center rounded-full bg-accent/30">
                  <Sparkles className="size-4 animate-pulse text-primary" />
                </span>
                <div>
                  <div className="text-[13.5px] font-semibold">{t.ai.generating}</div>
                  <div className="text-[12px] text-muted-foreground">{f(t.ai.generatingSteps, { comments: selectedComments.length, themes: themes.length })}</div>
                </div>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full w-1/3 animate-[progress_1.6s_ease-in-out_infinite] rounded-full bg-primary" style={{ animationName: 'aiprogress' }} />
              </div>
              <style>{'@keyframes aiprogress{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}'}</style>
              <div className="space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-4 w-2/5" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
          )}

          {mutation.isError && !mutation.isPending && (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4" data-testid="ai-error">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold text-destructive">
                <AlertTriangle className="size-4" />
                {t.ai.failed}
              </div>
              <p className="mt-1 text-[12.5px] text-foreground/80">{errorMessage}</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={generate} data-testid="button-ai-retry">
                <RefreshCw />
                {t.common.retry}
              </Button>
            </div>
          )}

          {!mutation.isPending && !draft && !mutation.isError && (
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <div className="eyebrow mb-2">{t.ai.themes}</div>
                <div className="space-y-1">
                  {ranked.map((id) => (
                    <label key={id} className="row-hover flex cursor-pointer items-center gap-2.5 rounded px-2 py-1.5 text-[13px]">
                      <Checkbox checked={themes.includes(id)} onCheckedChange={(v) => toggleTheme(id, !!v)} data-testid={`checkbox-ai-theme-${id}`} />
                      <span className="flex-1">{t.themes[id]}</span>
                      <span className="text-[11.5px] text-muted-foreground tnum">{counts.get(id) ?? 0}</span>
                    </label>
                  ))}
                </div>
                {themes.length === 0 && <p className="mt-2 text-[11.5px] text-destructive">{t.ai.noThemes}</p>}
              </div>
              <div>
                <div className="eyebrow mb-2">{t.ai.stories}</div>
                {data.stories.filter((s) => themes.includes(s.themeId)).length === 0 ? (
                  <p className="text-[12px] text-muted-foreground">{t.ai.noStoriesAvailable}</p>
                ) : (
                  <div className="space-y-1">
                    {data.stories
                      .filter((s) => themes.includes(s.themeId))
                      .map((s) => (
                        <label key={s.id} className="row-hover flex cursor-pointer items-start gap-2.5 rounded px-2 py-1.5 text-[13px]">
                          <Checkbox className="mt-0.5" checked={storyIds.includes(s.id)} onCheckedChange={(v) => setStoryIds(v ? [...storyIds, s.id] : storyIds.filter((x) => x !== s.id))} data-testid={`checkbox-ai-story-${s.id}`} />
                          <span className="min-w-0">
                            <span className="font-mono text-[11px] text-primary">{s.id}</span> {s.title}
                            <span className="block text-[11px] text-muted-foreground">{t.themes[s.themeId]}</span>
                          </span>
                        </label>
                      ))}
                  </div>
                )}
                <p className="mt-3 text-[11.5px] text-muted-foreground">{t.ai.sitesNote}</p>
              </div>
            </div>
          )}

          {draft && !mutation.isPending && (
            <div className="grid gap-3 rise" data-testid="ai-review">
              <div className="text-[11px] text-muted-foreground">{f(t.ai.model, { model: draft.model })}</div>
              {(['goal', 'problem', 'scope', 'outOfScope'] as const).map((k) => (
                <div key={k} className="grid gap-1">
                  <Label className="text-xs">{t.fields[k]}</Label>
                  <Textarea rows={k === 'goal' ? 2 : 3} value={draft[k]} onChange={(e) => set(k, e.target.value)} data-testid={`input-ai-${k}`} />
                </div>
              ))}
              <div className="grid gap-2">
                <Label className="text-xs">{t.brief.topStories}</Label>
                {draft.stories.map((s, i) => (
                  <div key={i} className="grid gap-1.5 rounded-md border border-border bg-muted/30 p-3">
                    <Input value={s.title} onChange={(e) => set('stories', draft.stories.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} className="font-medium" data-testid={`input-ai-story-title-${i}`} />
                    <Textarea rows={2} value={s.story} onChange={(e) => set('stories', draft.stories.map((x, j) => (j === i ? { ...x, story: e.target.value } : x)))} />
                    <Label className="text-[11px] text-muted-foreground">{t.ai.criteria}</Label>
                    <Textarea rows={3} value={s.criteria} onChange={(e) => set('stories', draft.stories.map((x, j) => (j === i ? { ...x, criteria: e.target.value } : x)))} />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-[140px_1fr] gap-3">
                <div className="grid gap-1">
                  <Label className="text-xs">{t.fields.durationWeeks}</Label>
                  <Input type="number" min={1} max={26} disabled={!canScope.allowed} value={draft.durationWeeks} onChange={(e) => set('durationWeeks', Number(e.target.value))} />
                </div>
                <div className="grid gap-1">
                  <Label className="text-xs">{t.fields.successMeasure}</Label>
                  <Textarea rows={2} value={draft.successMeasure} onChange={(e) => set('successMeasure', e.target.value)} />
                </div>
              </div>
              <div className="grid gap-1">
                <Label className="text-xs">{t.fields.risks}</Label>
                <Textarea rows={3} value={draft.risks} onChange={(e) => set('risks', e.target.value)} placeholder={t.ai.risksHint} />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-border px-6 py-3">
          <Button variant="outline" disabled={mutation.isPending} onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          {draft && !mutation.isPending ? (
            <>
              <Button variant="outline" onClick={generate} data-testid="button-ai-regenerate"><RefreshCw />{t.common.retry}</Button>
              <GButton perm="brief.aiDraft" onClick={apply} data-testid="button-ai-apply">{t.ai.apply}</GButton>
            </>
          ) : (
            <GButton perm="brief.aiDraft" disabled={themes.length === 0 || mutation.isPending} onClick={generate} data-testid="button-ai-generate">
              <Sparkles />
              {t.ai.generate}
            </GButton>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
