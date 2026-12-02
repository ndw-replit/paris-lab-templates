import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { FilterX, Plus, Search, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EmptyState, GButton, PageHeader, PriorityBadge, Satisfaction, SortHead, useSort, type SortDir } from '@/components/kit';
import { THEME_IDS, ThemeDrawer } from '@/components/theme-drawer';
import { CreateStoryDialog } from '@/components/create-story-dialog';
import { useT } from '@/i18n/use-t';
import { useWorkspace } from '@/lib/store';
import type { SiteType, ThemeId } from '@/lib/types';
import { cn } from '@/lib/utils';

type SortKey = 'id' | 'comment' | 'satisfaction' | 'theme' | 'backlog';
const num = (id: string) => parseInt(id.replace(/\D/g, ''), 10);

export default function FeedbackPage() {
  const { data } = useWorkspace();
  const { t, f } = useT();
  const search = useSearch();
  const [, navigate] = useLocation();
  const [site, setSite] = useState<'all' | SiteType>('all');
  const [sat, setSat] = useState<string>('all');
  const [link, setLink] = useState<'all' | 'linked' | 'unlinked'>('all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'id', dir: 'asc' });
  const onSort = useSort(sort, setSort);
  const [selected, setSelected] = useState<string[]>([]);
  const [drawer, setDrawer] = useState<{ theme: ThemeId; tab: 'evidence' | 'story'; highlight?: string; storyId?: string } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(search);
    const commentId = p.get('comment');
    const storyId = p.get('story');
    const themeId = p.get('theme') as ThemeId | null;
    if (commentId) {
      const c = data.comments.find((x) => x.id === commentId);
      if (c) setDrawer({ theme: c.themeId, tab: 'evidence', highlight: c.id });
    } else if (storyId) {
      const s = data.stories.find((x) => x.id === storyId);
      if (s) setDrawer({ theme: s.themeId, tab: 'story', storyId: s.id });
    } else if (themeId && THEME_IDS.includes(themeId)) {
      setDrawer({ theme: themeId, tab: 'evidence' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const closeDrawer = () => {
    setDrawer(null);
    if (search) navigate('/feedback', { replace: true });
  };

  const themeStats = useMemo(() => {
    return THEME_IDS.map((id) => {
      const cs = data.comments.filter((c) => c.themeId === id);
      const avg = cs.length ? cs.reduce((n, c) => n + c.satisfaction, 0) / cs.length : 0;
      return { id, count: cs.length, avg, theme: data.themes.find((x) => x.id === id)!, story: data.stories.find((s) => s.themeId === id) };
    }).sort((a, b) => b.count - a.count || THEME_IDS.indexOf(a.id) - THEME_IDS.indexOf(b.id));
  }, [data.comments, data.themes, data.stories]);
  const maxCount = Math.max(1, ...themeStats.map((x) => x.count));

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = data.comments.filter(
      (c) =>
        (site === 'all' || c.siteType === site) &&
        (sat === 'all' || c.satisfaction === Number(sat)) &&
        (link === 'all' || (link === 'linked' ? !!c.backlogItemId : !c.backlogItemId)) &&
        (!needle || c.comment.toLowerCase().includes(needle) || c.id.toLowerCase().includes(needle)),
    );
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      let r = 0;
      if (sort.key === 'id') r = num(a.id) - num(b.id);
      else if (sort.key === 'comment') r = a.comment.localeCompare(b.comment);
      else if (sort.key === 'satisfaction') r = a.satisfaction - b.satisfaction;
      else if (sort.key === 'theme') r = t.themes[a.themeId].localeCompare(t.themes[b.themeId]);
      else r = (a.backlogItemId ?? 'ZZZ').localeCompare(b.backlogItemId ?? 'ZZZ');
      return r * dir || num(a.id) - num(b.id);
    });
  }, [data.comments, site, sat, link, q, sort, t]);

  const filtersActive = site !== 'all' || sat !== 'all' || link !== 'all' || q !== '';
  const allChecked = rows.length > 0 && rows.every((r) => selected.includes(r.id));

  return (
    <div>
      <PageHeader
        title={t.feedback.title}
        subtitle={t.feedback.subtitle}
        actions={
          <GButton perm="story.create" disabled={selected.length === 0} onClick={() => setCreateOpen(true)} data-testid="button-create-story-selected">
            <Plus />
            {t.feedback.createStory}
            {selected.length > 0 && <span className="rounded bg-accent px-1.5 text-[11px] font-semibold text-accent-foreground tnum">{selected.length}</span>}
          </GButton>
        }
      />

      <div className="eyebrow mb-2">{t.feedback.themeCards}</div>
      <div className="stagger grid grid-cols-2 gap-2.5 lg:grid-cols-4 2xl:grid-cols-7">
        {themeStats.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setDrawer({ theme: s.id, tab: 'evidence' })}
            data-testid={`card-theme-${s.id}`}
            className="panel group relative overflow-hidden px-3 py-2.5 text-left transition-all hover:-translate-y-px hover:border-primary/25 hover:shadow-[0_6px_18px_-10px_hsl(var(--primary)/0.35)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-semibold text-muted-foreground tnum">#{i + 1}</span>
              <PriorityBadge priority={s.theme.priority} />
            </div>
            <div className="mt-1.5 truncate text-[13px] font-semibold">{t.themes[s.id]}</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl font-semibold tnum">{s.count}</span>
              <span className="text-[11px] text-muted-foreground">{s.count ? f(t.feedback.avgSatisfaction, { score: s.avg.toFixed(1) }) : ''}</span>
            </div>
            <div className="mt-1.5 h-1 rounded-full bg-muted">
              <div className={cn('h-1 rounded-full transition-all duration-500', i < 3 ? 'bg-primary' : 'bg-primary/40')} style={{ width: `${(s.count / maxCount) * 100}%` }} />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10.5px] text-muted-foreground">
              <span className="font-mono">{s.theme.backlogItemId ?? t.common.unlinked}</span>
              <span>{s.story ? f(t.feedback.storyId, { id: s.story.id }) : t.feedback.noStory}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="panel mt-4 rise">
        <div className="flex flex-wrap items-center gap-2 border-b border-border/70 px-3 py-2.5">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.feedback.search} className="h-8 w-[220px] pl-7 text-xs" data-testid="input-filter-comments" />
          </div>
          <Select value={site} onValueChange={(v) => setSite(v as 'all' | SiteType)}>
            <SelectTrigger className="h-8 w-[150px] text-xs" data-testid="filter-site"><span className="text-muted-foreground">{t.common.siteType}:</span><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.all}</SelectItem>
              {(['office', 'station', 'hospital', 'school'] as const).map((s) => <SelectItem key={s} value={s}>{t.siteType[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sat} onValueChange={setSat}>
            <SelectTrigger className="h-8 w-[150px] text-xs" data-testid="filter-satisfaction"><span className="text-muted-foreground">{t.feedback.satisfaction}:</span><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.all}</SelectItem>
              {[1, 2, 3, 4, 5].map((n) => <SelectItem key={n} value={String(n)}>{n} / 5</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={link} onValueChange={(v) => setLink(v as typeof link)}>
            <SelectTrigger className="h-8 w-[160px] text-xs" data-testid="filter-link"><span className="text-muted-foreground">{t.feedback.link}:</span><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.all}</SelectItem>
              <SelectItem value="linked">{t.common.linked}</SelectItem>
              <SelectItem value="unlinked">{t.common.unlinked}</SelectItem>
            </SelectContent>
          </Select>
          {filtersActive && (
            <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => { setSite('all'); setSat('all'); setLink('all'); setQ(''); }} data-testid="button-clear-filters">
              <FilterX />
              {t.common.clearFilters}
            </Button>
          )}
          <span className="ml-auto text-[11.5px] text-muted-foreground tnum" data-testid="text-row-count">
            {f(t.common.showing, { shown: rows.length, total: data.comments.length })}
          </span>
        </div>
        {selected.length === 0 && <div className="border-b border-border/70 bg-muted/30 px-4 py-1.5 text-[11.5px] text-muted-foreground">{t.feedback.selectHint}</div>}
        {rows.length === 0 ? (
          <EmptyState icon={SearchX} title={t.feedback.noResults} hint={t.feedback.noResultsHint} action={<Button size="sm" variant="outline" onClick={() => { setSite('all'); setSat('all'); setLink('all'); setQ(''); }}>{t.common.clearFilters}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]" data-testid="table-comments">
              <thead>
                <tr className="border-b border-border/70 bg-muted/30 text-left">
                  <th className="w-9 px-3 py-2">
                    <Checkbox
                      checked={allChecked}
                      onCheckedChange={(v) => setSelected(v ? Array.from(new Set([...selected, ...rows.map((r) => r.id)])) : selected.filter((id) => !rows.some((r) => r.id === id)))}
                      aria-label="all"
                      data-testid="checkbox-all"
                    />
                  </th>
                  <th className="w-16 px-2 py-2"><SortHead label={t.common.id} k="id" sort={sort} onSort={onSort} /></th>
                  <th className="px-2 py-2"><SortHead label={t.feedback.colComment} k="comment" sort={sort} onSort={onSort} /></th>
                  <th className="w-24 px-2 py-2"><SortHead label={t.feedback.colSatisfaction} k="satisfaction" sort={sort} onSort={onSort} /></th>
                  <th className="w-44 px-2 py-2"><SortHead label={t.feedback.colTheme} k="theme" sort={sort} onSort={onSort} /></th>
                  <th className="w-28 px-2 py-2"><SortHead label={t.feedback.colBacklog} k="backlog" sort={sort} onSort={onSort} /></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const checked = selected.includes(c.id);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setDrawer({ theme: c.themeId, tab: 'evidence', highlight: c.id })}
                      className={cn('row-hover cursor-pointer border-b border-border/50 last:border-0', checked && 'bg-accent/10')}
                      data-testid={`row-comment-${c.id}`}
                    >
                      <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                        <Checkbox checked={checked} onCheckedChange={(v) => setSelected(v ? [...selected, c.id] : selected.filter((x) => x !== c.id))} data-testid={`checkbox-${c.id}`} />
                      </td>
                      <td className="px-2 py-2 font-mono text-[11.5px] text-primary">{c.id}</td>
                      <td className="px-2 py-2">
                        <div className="line-clamp-1">{c.comment}</div>
                        <div className="text-[11px] text-muted-foreground">{t.siteType[c.siteType]}</div>
                      </td>
                      <td className="px-2 py-2"><Satisfaction value={c.satisfaction} /></td>
                      <td className="px-2 py-2">{t.themes[c.themeId]}</td>
                      <td className="px-2 py-2 font-mono text-[11.5px]">{c.backlogItemId ?? <span className="font-sans text-muted-foreground">{t.common.unlinked}</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ThemeDrawer themeId={drawer?.theme ?? null} tab={drawer?.tab} highlight={drawer?.highlight} storyId={drawer?.storyId} onClose={closeDrawer} />
      <CreateStoryDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        commentIds={selected}
        onCreated={(id, themeId) => {
          setSelected([]);
          if (themeId) setDrawer({ theme: themeId, tab: 'story', storyId: id });
        }}
      />
    </div>
  );
}
