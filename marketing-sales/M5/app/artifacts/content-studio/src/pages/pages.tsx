import { useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, SearchX } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { PageHeader, Panel } from '@/components/app/page-header';
import { PageDrawer } from '@/components/app/page-drawer';
import { StatusBadge } from '@/components/app/status-badge';
import { ScoreMeter } from '@/components/app/score-meter';
import { PersonAvatar } from '@/components/app/person-avatar';
import { EmptyState } from '@/components/app/empty-state';
import { useI18n, type TKey } from '@/i18n/use-i18n';
import { people } from '@/data/seed';
import { deltaOf, deltaPctOf, isFlagged, scoreOf } from '@/lib/metrics';
import { fullName, personById } from '@/lib/people';
import type { WebPage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

type SortKey = 'url' | 'keyword' | 'rank' | 'sep' | 'oct' | 'delta' | 'deltaPct' | 'score' | 'owner' | 'refresh';
const val = (p: WebPage, k: SortKey, refresh: string): string | number => {
  switch (k) {
    case 'url': return p.url; case 'keyword': return p.keyword; case 'rank': return p.currentRank;
    case 'sep': return p.visitsSep; case 'oct': return p.visitsOct; case 'delta': return deltaOf(p);
    case 'deltaPct': return deltaPctOf(p); case 'score': return scoreOf(p.checklist);
    case 'owner': return fullName(personById(p.ownerId)); case 'refresh': return refresh;
  }
};

export default function PagesPage() {
  const { data } = useWorkspace();
  const i = useI18n();
  const { t } = i;
  const search = useSearch();
  const [, setLocation] = useLocation();
  const openId = new URLSearchParams(search).get('page');

  const [type, setType] = useState('all');
  const [flag, setFlag] = useState('all');
  const [owner, setOwner] = useState('all');
  const [range, setRange] = useState<number[]>([0, 100]);
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: 'delta', dir: 1 });

  const statusOf = (id: string) => data.refreshes.find((r) => r.pageId === id)?.status ?? 'monitoring';
  const rows = useMemo(() => data.pages
    .filter((p) => type === 'all' || p.type === type)
    .filter((p) => flag === 'all' || (flag === 'flagged') === isFlagged(p, 20))
    .filter((p) => owner === 'all' || p.ownerId === owner)
    .filter((p) => { const s = scoreOf(p.checklist); return s >= range[0] && s <= range[1]; })
    .sort((a, b) => {
      const va = val(a, sort.k, statusOf(a.id)); const vb = val(b, sort.k, statusOf(b.id));
      return (typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb))) * sort.dir;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [data, type, flag, owner, range, sort]);

  const filtered = type !== 'all' || flag !== 'all' || owner !== 'all' || range[0] !== 0 || range[1] !== 100;
  const clear = () => { setType('all'); setFlag('all'); setOwner('all'); setRange([0, 100]); };
  const head = (k: SortKey, label: TKey, align: 'left' | 'right' = 'left') => (
    <th className={cn('whitespace-nowrap px-3 py-2.5 font-medium', align === 'right' && 'text-right')}>
      <button type="button" data-testid={`sort-${k}`} onClick={() => setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : 1 }))}
        className={cn('inline-flex items-center gap-1 transition hover:text-foreground', sort.k === k && 'text-foreground')}>
        {t(label)}
        {sort.k === k ? (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <>
      <PageHeader eyebrow={t('ov.compOption')} title={t('pg.title')} subtitle={t('pg.subtitle')} />
      <Panel>
        <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
          <FilterSelect label={t('filter.type')} value={type} onChange={setType} testid="filter-type"
            options={[['all', t('filter.allTypes')], ['article', t('format.article')], ['landing', t('format.landing')]]} />
          <FilterSelect label={t('filter.flag')} value={flag} onChange={setFlag} testid="filter-flag"
            options={[['all', t('filter.allFlags')], ['flagged', t('filter.flagged')], ['not', t('filter.notFlagged')]]} />
          <FilterSelect label={t('filter.owner')} value={owner} onChange={setOwner} testid="filter-owner"
            options={[['all', t('filter.allOwners')], ...people.map((p) => [p.id, fullName(p)] as [string, string])]} />
          <div className="w-[180px]">
            <p className="mb-1.5 flex justify-between text-[11px] font-medium text-muted-foreground"><span>{t('filter.score')}</span><span className="tnum text-foreground">{range[0]}–{range[1]}</span></p>
            <Slider value={range} onValueChange={setRange} min={0} max={100} step={20} minStepsBetweenThumbs={0} data-testid="filter-score" className="py-1.5" />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-xs text-muted-foreground" data-testid="text-row-count">{t('pg.count', { n: rows.length, total: data.pages.length })}</span>
            {filtered && <Button variant="ghost" size="sm" onClick={clear} data-testid="button-clear-filters">{t('common.clear')}</Button>}
          </div>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={SearchX} title={t('pg.empty')} body={t('pg.emptyBody')} action={<Button size="sm" variant="outline" onClick={clear}>{t('common.clear')}</Button>} />
        ) : (
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[1040px] text-[12.5px]">
              <thead className="bg-muted/50 text-[11.5px] text-muted-foreground">
                <tr>
                  {head('url', 'col.url')}{head('keyword', 'col.keyword')}{head('rank', 'col.rank', 'right')}
                  {head('sep', 'col.sep', 'right')}{head('oct', 'col.oct', 'right')}{head('delta', 'col.delta', 'right')}
                  {head('deltaPct', 'col.deltaPct', 'right')}{head('score', 'col.score')}{head('owner', 'col.owner')}{head('refresh', 'col.refresh')}
                  <th className="w-6" />
                </tr>
              </thead>
              <tbody>
                {rows.map((p, idx) => {
                  const d = deltaOf(p); const flagged = isFlagged(p, 20);
                  return (
                    <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: idx * 0.03 }}
                      onClick={() => setLocation(`/pages?page=${p.id}`)} data-testid={`row-page-${p.id}`}
                      className={cn('group cursor-pointer border-t transition-colors hover:bg-[hsl(var(--primary-soft))]/50', openId === p.id && 'bg-[hsl(var(--primary-soft))]/70')}>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-2">
                          <span className={cn('h-6 w-[3px] rounded-full', flagged ? 'bg-destructive' : 'bg-transparent')} />
                          <span className="font-mono text-[12px] font-medium text-primary">{p.url}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">{p.keyword}</td>
                      <td className="px-3 py-3 text-right font-medium tnum">{p.currentRank}</td>
                      <td className="px-3 py-3 text-right tnum">{i.num(p.visitsSep)}</td>
                      <td className="px-3 py-3 text-right tnum">{i.num(p.visitsOct)}</td>
                      <td className={cn('px-3 py-3 text-right font-medium tnum', d < 0 ? 'text-destructive' : 'text-[hsl(var(--success))]')}>{i.signed(d)}</td>
                      <td className="px-3 py-3 text-right tnum">
                        <span className={cn('rounded px-1.5 py-0.5 font-medium', flagged ? 'bg-destructive/10 text-destructive' : 'text-muted-foreground')}>{i.pct(deltaPctOf(p))}</span>
                      </td>
                      <td className="px-3 py-3"><ScoreMeter score={scoreOf(p.checklist)} /></td>
                      <td className="px-3 py-3"><span className="flex items-center gap-2 whitespace-nowrap"><PersonAvatar id={p.ownerId} size="xs" />{fullName(personById(p.ownerId))}</span></td>
                      <td className="px-3 py-3"><StatusBadge status={statusOf(p.id)} /></td>
                      <td className="pr-3"><ChevronRight className="h-4 w-4 text-muted-foreground/40 transition group-hover:translate-x-0.5 group-hover:text-primary" /></td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <PageDrawer pageId={openId} onClose={() => setLocation('/pages')} />
    </>
  );
}

function FilterSelect({ label, value, onChange, options, testid }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; testid: string }) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-medium text-muted-foreground">{label}</p>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className={cn('h-8 w-[170px] text-xs', value !== 'all' && 'border-primary/40 bg-[hsl(var(--primary-soft))]/50')} data-testid={testid}><SelectValue /></SelectTrigger>
        <SelectContent>{options.map(([v, l]) => <SelectItem key={v} value={v} className="text-xs">{l}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}
