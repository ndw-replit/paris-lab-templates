import { useEffect, useMemo, useState } from 'react';
import { useSearch } from 'wouter';
import { BookOpenText, ChevronRight, Plus, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { fmt, useI18n } from '@/i18n/i18n';
import { useStore } from '@/store/store';
import type { ItemStatus, Topic } from '@/store/types';
import { EmptyState, GatedButton, PageHeader, Panel, Ref, SortHead, StatusBadge, compare, useDeny, useSort, type SortDir } from '@/components/common';
import { ItemStatusBadge } from '@/components/governance';
import { ArticleDrawer } from '@/components/help/article-drawer';

const TOPICS: Topic[] = ['technician_status', 'moving_a_visit', 'downloading_an_invoice'];
const STATUSES: ItemStatus[] = ['draft', 'submitted', 'approved', 'rejected'];
type SortKey = 'ref' | 'question' | 'topic' | 'author' | 'status' | 'reviewDate';

export default function HelpContent() {
  const { t, date } = useI18n();
  const { state, createArticle } = useStore();
  const deny = useDeny();
  const { toast } = useToast();
  const search = useSearch();
  const [q, setQ] = useState('');
  const [topic, setTopic] = useState<'all' | Topic>('all');
  const [status, setStatus] = useState<'all' | ItemStatus>('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'ref', dir: 'asc' });
  const onSort = useSort(sort, setSort);
  const [openRef, setOpenRef] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newQ, setNewQ] = useState('');
  const [newTopic, setNewTopic] = useState<Topic>('technician_status');

  useEffect(() => {
    const o = new URLSearchParams(search).get('open');
    if (o) setOpenRef(o);
  }, [search]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return state.articles
      .filter((a) => (!s || a.question.toLowerCase().includes(s) || a.ref.toLowerCase().includes(s)) && (topic === 'all' || a.topic === topic) && (status === 'all' || a.status === status))
      .sort((a, b) => compare(sort.key === 'topic' ? t.topics[a.topic] : sort.key === 'status' ? t.status[a.status] : a[sort.key], sort.key === 'topic' ? t.topics[b.topic] : sort.key === 'status' ? t.status[b.status] : b[sort.key], sort.dir));
  }, [state.articles, q, topic, status, sort, t]);

  const article = state.articles.find((a) => a.ref === openRef) ?? null;
  const createDeny = deny('manage_articles');
  const filtered = q || topic !== 'all' || status !== 'all';

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.help.title}
        subtitle={t.help.subtitle}
        actions={
          <GatedButton reason={createDeny} onClick={() => setCreating(true)} data-testid="button-new-article">
            <Plus className="mr-1.5 h-4 w-4" />{t.help.newArticle}
          </GatedButton>
        }
      />

      <div className="rise rise-1 grid grid-cols-3 gap-3">
        {TOPICS.map((tp) => {
          const items = state.articles.filter((a) => a.topic === tp);
          return (
            <button
              key={tp}
              type="button"
              onClick={() => setTopic(topic === tp ? 'all' : tp)}
              data-testid={`card-topic-${tp}`}
              className={`rounded-xl border px-4 py-3 text-left transition-all hover:-translate-y-0.5 ${topic === tp ? 'border-primary bg-primary text-primary-foreground' : 'border-card-border bg-card hover:border-primary/30'}`}
            >
              <div className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${topic === tp ? 'text-accent' : 'text-muted-foreground'}`}>{t.topics[tp]}</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-semibold tabular">{items.length}</span>
                <span className={`text-xs ${topic === tp ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                  {STATUSES.map((s) => ({ s, c: items.filter((a) => a.status === s).length })).filter((x) => x.c).map((x) => `${x.c} ${t.status[x.s].toLowerCase()}`).join(' · ')}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <Panel className="rise rise-2" bodyClassName="p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.help.searchHint} className="h-9 bg-background pl-8" data-testid="input-search-articles" />
          </div>
          <Select value={topic} onValueChange={(v) => setTopic(v as 'all' | Topic)}>
            <SelectTrigger className="h-9 w-[200px]" data-testid="select-topic-filter"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.help.colTopic}: {t.common.all}</SelectItem>
              {TOPICS.map((tp) => <SelectItem key={tp} value={tp}>{t.topics[tp]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={(v) => setStatus(v as 'all' | ItemStatus)}>
            <SelectTrigger className="h-9 w-[170px]" data-testid="select-status-filter"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t.common.status}: {t.common.all}</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s} value={s}>{t.status[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          {filtered && (
            <Button variant="ghost" size="sm" onClick={() => { setQ(''); setTopic('all'); setStatus('all'); }} data-testid="button-clear-filters">{t.common.clearFilters}</Button>
          )}
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={BookOpenText} title={t.help.emptyTitle} body={t.help.emptyBody} />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left">
                <th className="w-20 px-4 py-2.5"><SortHead label={t.common.reference} k="ref" sort={sort} onSort={onSort} /></th>
                <th className="px-3 py-2.5"><SortHead label={t.help.colQuestion} k="question" sort={sort} onSort={onSort} /></th>
                <th className="px-3 py-2.5"><SortHead label={t.help.colTopic} k="topic" sort={sort} onSort={onSort} /></th>
                <th className="px-3 py-2.5"><SortHead label={t.common.author} k="author" sort={sort} onSort={onSort} /></th>
                <th className="px-3 py-2.5"><SortHead label={t.help.colReviewStatus} k="status" sort={sort} onSort={onSort} /></th>
                <th className="px-3 py-2.5"><SortHead label={t.help.colReviewDate} k="reviewDate" sort={sort} onSort={onSort} /></th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.ref} onClick={() => setOpenRef(a.ref)} className="group cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-secondary/40" data-testid={`row-article-${a.ref}`}>
                  <td className="px-4 py-3"><Ref>{a.ref}</Ref></td>
                  <td className="px-3 py-3 font-medium">{a.question}</td>
                  <td className="px-3 py-3"><StatusBadge tone="neutral">{t.topics[a.topic]}</StatusBadge></td>
                  <td className="px-3 py-3 text-muted-foreground">{a.author}</td>
                  <td className="px-3 py-3"><ItemStatusBadge status={a.status} /></td>
                  <td className="px-3 py-3 tabular text-muted-foreground">{date(a.reviewDate)}</td>
                  <td className="pr-3"><ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <ArticleDrawer article={article} onClose={() => setOpenRef(null)} />

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.help.createTitle}</DialogTitle>
            <DialogDescription>{t.help.createBody}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>{t.fields.topic}</Label>
              <Select value={newTopic} onValueChange={(v) => setNewTopic(v as Topic)}>
                <SelectTrigger data-testid="select-new-topic"><SelectValue /></SelectTrigger>
                <SelectContent>{TOPICS.map((tp) => <SelectItem key={tp} value={tp}>{t.topics[tp]}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-q">{t.fields.question}</Label>
              <Input id="new-q" value={newQ} onChange={(e) => setNewQ(e.target.value)} data-testid="input-new-question" autoFocus />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreating(false)}>{t.common.cancel}</Button>
            <Button
              disabled={!newQ.trim()}
              data-testid="button-create-article"
              onClick={() => {
                const ref = createArticle(newQ.trim(), newTopic);
                if (ref) {
                  toast({ title: fmt(t.help.created, { ref }) });
                  setCreating(false);
                  setNewQ('');
                  setOpenRef(ref);
                }
              }}
            >
              {t.common.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
