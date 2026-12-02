import { useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, MessageSquareOff, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, GButton, Guarded, PersonAvatar, PriorityBadge, Pill, Satisfaction } from '@/components/kit';
import { CreateStoryDialog } from '@/components/create-story-dialog';
import { useT } from '@/i18n/use-t';
import { useCan, useWorkspace } from '@/lib/store';
import type { PersonId, Priority, ThemeId, UserStory } from '@/lib/types';
import { cn } from '@/lib/utils';

export const THEME_IDS: ThemeId[] = ['arrival', 'receipt', 'phone', 'photos', 'slots', 'history', 'invoices'];
const PRIORITIES: Priority[] = ['critical', 'high', 'medium', 'low'];

export function ThemeDrawer({
  themeId,
  tab,
  highlight,
  storyId,
  onClose,
}: {
  themeId: ThemeId | null;
  tab?: 'evidence' | 'story';
  highlight?: string | null;
  storyId?: string | null;
  onClose: () => void;
}) {
  const { data, actions } = useWorkspace();
  const { t, f, date } = useT();
  const canPrio = useCan('theme.prioritize');
  const canClassify = useCan('feedback.classify');
  const [activeTab, setActiveTab] = useState<string>(tab ?? 'evidence');
  const [createOpen, setCreateOpen] = useState(false);

  const [pickedStory, setPickedStory] = useState<string | null>(storyId ?? null);
  useEffect(() => {
    setActiveTab(tab ?? 'evidence');
    setPickedStory(storyId ?? null);
  }, [themeId, tab, storyId]);

  const theme = data.themes.find((x) => x.id === themeId);
  const comments = useMemo(
    () => data.comments.filter((c) => c.themeId === themeId).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })),
    [data.comments, themeId],
  );
  const themeStories = data.stories.filter((s) => s.themeId === themeId);
  const story = themeStories.find((s) => s.id === pickedStory) ?? themeStories[0];
  const backlog = data.backlog.find((b) => b.id === theme?.backlogItemId);

  return (
    <Sheet open={!!themeId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[640px]" data-testid="drawer-theme">
        {theme && (
          <>
            <SheetHeader className="space-y-0 border-b border-border px-5 pb-4 pt-5 text-left">
              <div className="eyebrow">{f(t.common.commentsCount, { count: comments.length })}</div>
              <SheetTitle className="text-lg">{t.themes[theme.id]}</SheetTitle>
              <SheetDescription asChild>
                <div className="mt-3 grid grid-cols-[1fr_auto] items-end gap-4">
                  <div className="min-w-0">
                    <div className="text-[11px] text-muted-foreground">{t.themeDrawer.backlogItem}</div>
                    {backlog ? (
                      <div className="mt-0.5 flex items-center gap-2 text-[12.5px] text-foreground">
                        <span className="font-mono text-[11px] text-primary">{backlog.id}</span>
                        <span className="truncate">{backlog.title}</span>
                        <Pill t={backlog.status === 'inProgress' ? 'navy' : backlog.status === 'done' ? 'green' : 'slate'}>{t.backlogStatus[backlog.status]}</Pill>
                      </div>
                    ) : (
                      <div className="mt-0.5 text-[12.5px] text-muted-foreground">{t.themeDrawer.noBacklog}</div>
                    )}
                  </div>
                  <div className="grid gap-1">
                    <Label className="text-[11px] text-muted-foreground">{t.themeDrawer.backlogPriority}</Label>
                    <Guarded reason={canPrio.allowed ? null : canPrio.reason}>
                      <Select value={theme.priority} onValueChange={(v) => actions.setThemePriority(theme.id, v as Priority)}>
                        <SelectTrigger className="h-8 w-[150px]" data-testid="select-theme-priority"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {PRIORITIES.map((p) => (
                            <SelectItem key={p} value={p}><PriorityBadge priority={p} /></SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Guarded>
                  </div>
                </div>
              </SheetDescription>
            </SheetHeader>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex min-h-0 flex-1 flex-col">
              <TabsList className="mx-5 mt-3 w-fit">
                <TabsTrigger value="evidence" data-testid="tab-evidence">{t.themeDrawer.evidence}</TabsTrigger>
                <TabsTrigger value="story" data-testid="tab-story">{t.themeDrawer.story}</TabsTrigger>
              </TabsList>
              <TabsContent value="evidence" className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
                {comments.length === 0 ? (
                  <EmptyState icon={MessageSquareOff} title={t.themeDrawer.noComments} hint={t.themeDrawer.noCommentsHint} />
                ) : (
                  <ul className="stagger space-y-2">
                    {comments.map((c) => (
                      <li
                        key={c.id}
                        data-testid={`evidence-${c.id}`}
                        className={cn('rounded-md border border-border bg-card p-3 transition-colors', highlight === c.id && 'border-accent bg-accent/10 ring-1 ring-accent')}
                      >
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                          <span className="font-mono font-medium text-primary">{c.id}</span>
                          <span>·</span>
                          <span>{t.siteType[c.siteType]}</span>
                          <span>·</span>
                          <span className="tnum">{f(t.themeDrawer.received, { date: date(c.receivedAt, 'short') })}</span>
                          <span className="ml-auto"><Satisfaction value={c.satisfaction} /></span>
                        </div>
                        <p className="mt-1.5 text-[13px] leading-snug text-foreground">“{c.comment}”</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground">{c.backlogItemId ?? t.common.unlinked}</span>
                          <Guarded reason={canClassify.allowed ? null : canClassify.reason}>
                            <Select value={c.themeId} onValueChange={(v) => actions.classifyComment(c.id, v as ThemeId)}>
                              <SelectTrigger className="h-7 w-[200px] text-xs" data-testid={`select-classify-${c.id}`}><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {THEME_IDS.map((id) => (
                                  <SelectItem key={id} value={id} className="text-xs">{t.themes[id]}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </Guarded>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
              <TabsContent value="story" className="min-h-0 flex-1 overflow-y-auto px-5 pb-6">
                {themeStories.length > 1 && (
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {themeStories.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setPickedStory(s.id)}
                        data-testid={`button-pick-story-${s.id}`}
                        className={cn('rounded-md border px-2 py-1 text-[11.5px] transition-colors', s.id === story?.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-primary/40')}
                      >
                        <span className="font-mono">{s.id}</span> · {s.title}
                      </button>
                    ))}
                  </div>
                )}
                {story ? (
                  <StoryEditor key={story.id + story.updatedAt} story={story} />
                ) : (
                  <EmptyState
                    icon={BookOpenCheck}
                    title={t.themeDrawer.noStory}
                    hint={t.themeDrawer.noStoryHint}
                    action={
                      <GButton perm="story.create" size="sm" disabled={comments.length === 0} onClick={() => setCreateOpen(true)} data-testid="button-create-story-theme">
                        <Plus />
                        {t.themeDrawer.createStory}
                      </GButton>
                    }
                  />
                )}
              </TabsContent>
            </Tabs>
            <CreateStoryDialog open={createOpen} onOpenChange={setCreateOpen} commentIds={comments.map((c) => c.id)} />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function StoryEditor({ story }: { story: UserStory }) {
  const { data, actions } = useWorkspace();
  const { t, f, date } = useT();
  const can = useCan('story.edit');
  const reason = can.allowed ? null : can.reason;
  const [title, setTitle] = useState(story.title);
  const [text, setText] = useState(story.story);
  const [criteria, setCriteria] = useState(story.acceptanceCriteria);
  const dirty = title !== story.title || text !== story.story || criteria.join('\u0001') !== story.acceptanceCriteria.join('\u0001');
  const updater = data.people.find((p) => p.id === story.updatedBy);

  return (
    <div className="space-y-4 rise">
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-muted/40 px-3 py-2 text-[12px]">
        <span className="font-mono font-medium text-primary">{story.id}</span>
        <span className="text-muted-foreground">{f(t.themeDrawer.linkedComments, { count: story.commentIds.length })}</span>
        <span className="text-muted-foreground">· {story.backlogItemId ?? t.common.unlinked}</span>
        <span className="ml-auto flex items-center gap-1.5 text-muted-foreground">
          <PersonAvatar person={updater} size="xs" />
          {t.common.updated} {date(story.updatedAt, 'dateTime')}
        </span>
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs">{t.common.owner}</Label>
        <Guarded reason={reason}>
          <Select value={story.ownerId} onValueChange={(v) => actions.updateStory(story.id, { ownerId: v as PersonId })}>
            <SelectTrigger className="w-[260px]" data-testid="select-story-owner-edit"><SelectValue /></SelectTrigger>
            <SelectContent>
              {data.people.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name} · {t.roles[p.role]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Guarded>
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs">{t.themeDrawer.title}</Label>
        <Guarded reason={reason} className="w-full">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} data-testid="input-story-title-edit" />
        </Guarded>
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs">{t.themeDrawer.storyText}</Label>
        <Guarded reason={reason} className="w-full">
          <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} data-testid="input-story-text-edit" />
        </Guarded>
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs">{t.themeDrawer.criteria}</Label>
        {criteria.map((c, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="mt-2.5 w-4 text-right text-[11px] text-muted-foreground tnum">{i + 1}</span>
            <Guarded reason={reason} className="w-full">
              <Textarea rows={2} className="min-h-[52px] text-[13px]" value={c} onChange={(e) => setCriteria(criteria.map((x, j) => (j === i ? e.target.value : x)))} data-testid={`input-ac-${i}`} />
            </Guarded>
            <Guarded reason={reason}>
              <Button variant="ghost" size="icon" aria-label={t.common.remove} onClick={() => setCriteria(criteria.filter((_, j) => j !== i))} data-testid={`button-remove-ac-${i}`}>
                <X />
              </Button>
            </Guarded>
          </div>
        ))}
        <Guarded reason={reason}>
          <Button variant="ghost" size="sm" className="w-fit" onClick={() => setCriteria([...criteria, ''])} data-testid="button-add-ac">
            <Plus />
            {t.themeDrawer.addCriterion}
          </Button>
        </Guarded>
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
        {dirty && <span className="mr-auto text-[11.5px] text-[hsl(36_70%_35%)]">{t.brief.unsaved}</span>}
        <Button variant="outline" size="sm" disabled={!dirty} onClick={() => { setTitle(story.title); setText(story.story); setCriteria(story.acceptanceCriteria); }}>
          {t.common.cancel}
        </Button>
        <GButton
          perm="story.edit"
          size="sm"
          disabled={!dirty}
          onClick={() => actions.updateStory(story.id, { title: title.trim(), story: text.trim(), acceptanceCriteria: criteria.map((x) => x.trim()).filter(Boolean) })}
          data-testid="button-save-story"
        >
          {t.themeDrawer.saveStory}
        </GButton>
      </div>
    </div>
  );
}
