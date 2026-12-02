import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { GButton } from '@/components/kit';
import { useT } from '@/i18n/use-t';
import { useWorkspace } from '@/lib/store';
import type { PersonId, ThemeId } from '@/lib/types';

export function CreateStoryDialog({
  open,
  onOpenChange,
  commentIds,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  commentIds: string[];
  onCreated?: (id: string, themeId: ThemeId | undefined) => void;
}) {
  const { data, person, actions } = useWorkspace();
  const { t, f } = useT();
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [owner, setOwner] = useState<PersonId>(person.id);
  const [criteria, setCriteria] = useState<string[]>(['']);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTitle('');
      setStory('');
      setOwner(person.id === 'paul' || person.id === 'sofia' ? 'camille' : person.id);
      setCriteria(['']);
      setError('');
    }
  }, [open, person.id]);

  const comments = data.comments.filter((c) => commentIds.includes(c.id));
  const counts = new Map<ThemeId, number>();
  comments.forEach((c) => counts.set(c.themeId, (counts.get(c.themeId) ?? 0) + 1));
  const theme = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

  const submit = () => {
    if (!title.trim() || !story.trim()) {
      setError(t.storyDialog.required);
      return;
    }
    const id = actions.createStory({ title, story, ownerId: owner, acceptanceCriteria: criteria, commentIds });
    if (id) {
      onOpenChange(false);
      onCreated?.(id, theme);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[620px]">
        <DialogHeader>
          <DialogTitle>{t.storyDialog.title}</DialogTitle>
          <DialogDescription>
            {f(t.storyDialog.subtitle, { count: comments.length, theme: theme ? t.themes[theme] : '—' })}
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[110px] space-y-1 overflow-y-auto rounded-md border border-border bg-muted/40 p-2">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-2 text-[12px]">
              <span className="font-mono text-[11px] text-muted-foreground">{c.id}</span>
              <span className="truncate text-foreground/80">{c.comment}</span>
            </div>
          ))}
        </div>
        <div className="grid gap-3">
          <div className="grid grid-cols-[1fr_200px] gap-3">
            <div className="grid gap-1.5">
              <Label className="text-xs">{t.storyDialog.storyTitle}</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.storyDialog.storyTitleHint} data-testid="input-story-title" />
            </div>
            <div className="grid gap-1.5">
              <Label className="text-xs">{t.storyDialog.owner}</Label>
              <Select value={owner} onValueChange={(v) => setOwner(v as PersonId)}>
                <SelectTrigger data-testid="select-story-owner"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {data.people.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs">{t.storyDialog.story}</Label>
            <Textarea rows={3} value={story} onChange={(e) => setStory(e.target.value)} placeholder={t.storyDialog.storyHint} data-testid="input-story-text" />
          </div>
          <div className="grid gap-1.5">
            <Label className="text-xs">{t.storyDialog.criteria}</Label>
            {criteria.map((c, i) => (
              <div key={i} className="flex gap-2">
                <span className="mt-2 w-4 text-right text-[11px] text-muted-foreground tnum">{i + 1}</span>
                <Input value={c} onChange={(e) => setCriteria(criteria.map((x, j) => (j === i ? e.target.value : x)))} placeholder={t.themeDrawer.newCriterion} data-testid={`input-criterion-${i}`} />
                <Button variant="ghost" size="icon" aria-label={t.common.remove} onClick={() => setCriteria(criteria.filter((_, j) => j !== i))} disabled={criteria.length === 1}>
                  <X />
                </Button>
              </div>
            ))}
            <Button variant="ghost" size="sm" className="w-fit" onClick={() => setCriteria([...criteria, ''])} data-testid="button-add-criterion">
              <Plus />
              {t.themeDrawer.addCriterion}
            </Button>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <GButton perm="story.create" onClick={submit} data-testid="button-create-story-confirm">{t.storyDialog.create}</GButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
