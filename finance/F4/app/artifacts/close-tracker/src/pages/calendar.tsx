import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, Rows3, SearchX, Paperclip } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Avatar, BlockedFlag, EmptyState, LateFlag, PageHeader, Seg, StatusBadge } from '@/components/kit';
import { CLOSE, PEOPLE, type Task } from '@/data/seed';
import { fmtDayShort } from '@/i18n/format';
import type { TKey } from '@/i18n/translations';
import { isLate, personName, STATUSES } from '@/lib/close';
import { cn } from '@/lib/utils';
import { useStore, useUi } from '@/state/store';

type SortKey = 'id' | 'title' | 'owner' | 'due' | 'status';

export default function CalendarPage() {
  const { state, t, lang } = useStore();
  const { openTask } = useUi();
  const [view, setView] = useState<'board' | 'table'>(() => (localStorage.getItem('close-tracker:calview') as 'board' | 'table') || 'board');
  const [owner, setOwner] = useState('all');
  const [day, setDay] = useState('all');
  const [lateOnly, setLateOnly] = useState(false);
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'id', dir: 1 });

  const setV = (v: 'board' | 'table') => {
    setView(v);
    localStorage.setItem('close-tracker:calview', v);
  };

  const filtered = useMemo(
    () =>
      state.tasks.filter(
        (x) =>
          (owner === 'all' || x.ownerId === owner) &&
          (day === 'all' || x.dueDay === Number(day)) &&
          (!lateOnly || isLate(x)) &&
          (!blockedOnly || x.status === 'blocked'),
      ),
    [state.tasks, owner, day, lateOnly, blockedOnly],
  );

  const sorted = useMemo(() => {
    const val = (x: Task): string | number => {
      switch (sort.key) {
        case 'id': return x.id;
        case 'title': return x.title;
        case 'owner': return personName(x.ownerId);
        case 'due': return x.dueDay;
        case 'status': return STATUSES.indexOf(x.status) + (isLate(x) ? 10 : 0);
      }
    };
    return [...filtered].sort((a, b) => (val(a) > val(b) ? sort.dir : val(a) < val(b) ? -sort.dir : 0));
  }, [filtered, sort]);

  const evCount = (id: string) => state.evidence.filter((e) => e.taskId === id).length;
  const clear = () => { setOwner('all'); setDay('all'); setLateOnly(false); setBlockedOnly(false); };
  const owners = PEOPLE.filter((p) => state.tasks.some((x) => x.ownerId === p.id));

  const Th = ({ k, children, className }: { k: SortKey; children: string; className?: string }) => (
    <th className={cn('px-3 py-2 text-left', className)}>
      <button type="button" onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1 }))} className="inline-flex items-center gap-1 hover:text-primary" data-testid={`sort-${k}`}>
        {children}
        {sort.key === k ? (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-40" />}
      </button>
    </th>
  );

  return (
    <div>
      <PageHeader
        eyebrow={t('cal.eyebrow')}
        title={t('cal.title')}
        sub={t('cal.sub', { n: filtered.length, total: state.tasks.length })}
        actions={
          <Seg
            value={view}
            onChange={setV}
            testid="toggle-view"
            options={[
              { value: 'board', label: <><Columns3 className="h-3.5 w-3.5" />{t('cal.board')}</> },
              { value: 'table', label: <><Rows3 className="h-3.5 w-3.5" />{t('cal.table')}</> },
            ]}
          />
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-2 rise">
        <Select value={owner} onValueChange={setOwner}>
          <SelectTrigger className="h-8 w-[170px] text-[12px]" data-testid="select-cal-owner"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('ov.allOwners')}</SelectItem>
            {owners.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={day} onValueChange={setDay}>
          <SelectTrigger className="h-8 w-[130px] text-[12px]" data-testid="select-cal-day"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('ov.allDays')}</SelectItem>
            {CLOSE.days.map((d) => <SelectItem key={d.day} value={String(d.day)}>{t('day.n', { n: d.day })}</SelectItem>)}
          </SelectContent>
        </Select>
        <label className="ml-2 flex items-center gap-2 text-[12px]">
          <Switch checked={lateOnly} onCheckedChange={setLateOnly} data-testid="switch-late" /> {t('cal.lateOnly')}
        </label>
        <label className="ml-2 flex items-center gap-2 text-[12px]">
          <Switch checked={blockedOnly} onCheckedChange={setBlockedOnly} data-testid="switch-blocked" /> {t('cal.blockedOnly')}
        </label>
        <button type="button" onClick={clear} className="ml-auto text-[12px] text-muted-foreground hover:text-primary" data-testid="button-clear-filters">{t('action.clearFilters')}</button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border bg-card">
          <EmptyState icon={SearchX} title={t('cal.emptyTitle')} body={t('cal.emptyBody')} action={<button type="button" onClick={clear} className="text-[12px] font-medium text-primary underline-offset-4 hover:underline">{t('action.clearFilters')}</button>} />
        </div>
      ) : view === 'board' ? (
        <div className="grid grid-cols-5 gap-3 overflow-x-auto pb-2" style={{ minWidth: 0 }}>
          {CLOSE.days.map((d) => {
            const col = filtered.filter((x) => x.dueDay === d.day);
            const today = d.day === CLOSE.currentDay;
            return (
              <div key={d.day} className={cn('min-w-[170px] rounded-lg border bg-muted/40 p-2', today && 'border-accent bg-accent/10')}>
                <div className="mb-2 flex items-center justify-between px-1">
                  <div>
                    <p className={cn('text-[13px] font-semibold', today ? 'text-primary' : 'text-foreground')}>{t('day.n', { n: d.day })}</p>
                    <p className="text-[11px] text-muted-foreground">{fmtDayShort(d.day, lang)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {today && <span className="rounded-full bg-accent px-1.5 text-[9px] font-semibold uppercase text-accent-foreground">{t('ov.todayTag')}</span>}
                    <span className="font-mono text-[11px] text-muted-foreground">{col.filter((x) => x.status === 'done').length}/{col.length}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  {col.map((x, i) => (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => openTask(x.id)}
                      className={cn(
                        'rise w-full rounded-md border bg-card p-2.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md',
                        isLate(x) && 'border-l-[3px] border-l-st-late',
                        x.status === 'blocked' && 'border-l-[3px] border-l-st-blocked',
                        x.status === 'done' && 'opacity-80',
                      )}
                      style={{ animationDelay: `${i * 40 + d.day * 30}ms` }}
                      data-testid={`card-task-${x.id}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold text-primary">{x.id}</span>
                        <span className="text-[10px] text-muted-foreground">{t('day.n', { n: x.dueDay })}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12.5px] font-medium leading-snug">{x.title}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <Avatar name={personName(x.ownerId)} className="h-5 w-5 text-[9px]" />
                        <span className="truncate text-[11px] text-muted-foreground">{personName(x.ownerId)}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1">
                        <StatusBadge status={x.status} />
                        {isLate(x) && <LateFlag />}
                        {x.status === 'blocked' && <BlockedFlag />}
                        {evCount(x.id) > 0 && <span className="ml-auto flex items-center gap-0.5 text-[10px] text-muted-foreground"><Paperclip className="h-3 w-3" />{evCount(x.id)}</span>}
                      </div>
                    </button>
                  ))}
                  {col.length === 0 && <p className="px-1 py-6 text-center text-[11px] text-muted-foreground">{t('cal.colEmpty')}</p>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card shadow-sm rise">
          <table className="w-full min-w-[820px] text-[13px]">
            <thead className="border-b bg-muted/50 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <Th k="id" className="w-20">{t('col.id')}</Th>
                <Th k="title">{t('col.task')}</Th>
                <Th k="owner">{t('col.owner')}</Th>
                <Th k="due">{t('col.due')}</Th>
                <Th k="status">{t('col.status')}</Th>
                <th className="px-3 py-2 text-left">{t('col.flags')}</th>
                <th className="px-3 py-2 text-right">{t('col.evidence')}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {sorted.map((x, i) => (
                <tr key={x.id} onClick={() => openTask(x.id)} className="rise cursor-pointer hover:bg-muted/40" style={{ animationDelay: `${i * 20}ms` }} data-testid={`row-task-${x.id}`}>
                  <td className="px-3 py-2 font-mono text-[12px] font-semibold text-primary">{x.id}</td>
                  <td className="px-3 py-2 font-medium">{x.title}</td>
                  <td className="px-3 py-2"><span className="flex items-center gap-2"><Avatar name={personName(x.ownerId)} className="h-5 w-5 text-[9px]" />{personName(x.ownerId)}</span></td>
                  <td className="px-3 py-2 text-muted-foreground">{t('day.n', { n: x.dueDay })} <span className="text-[11px]">· {fmtDayShort(x.dueDay, lang)}</span></td>
                  <td className="px-3 py-2"><StatusBadge status={x.status} /></td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      {isLate(x) && <LateFlag />}
                      {x.status === 'blocked' && <BlockedFlag />}
                      {!isLate(x) && x.status !== 'blocked' && <span className="text-muted-foreground/50">—</span>}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-[12px] text-muted-foreground">{evCount(x.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t px-3 py-2 text-[11px] text-muted-foreground">{t('cal.footer', { sort: t(`col.${sort.key === 'title' ? 'task' : sort.key}` as TKey) })}</p>
        </div>
      )}
    </div>
  );
}
