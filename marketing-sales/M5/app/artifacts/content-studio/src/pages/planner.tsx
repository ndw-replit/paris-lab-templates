import { useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, Download, FilePlus2, Inbox, KanbanSquare, PenLine } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { PageHeader, Panel } from '@/components/app/page-header';
import { GatedButton } from '@/components/app/gated-button';
import { StatusBadge } from '@/components/app/status-badge';
import { PersonAvatar } from '@/components/app/person-avatar';
import { EmptyState } from '@/components/app/empty-state';
import { useToast } from '@/hooks/use-toast';
import { useI18n, type TKey } from '@/i18n/use-i18n';
import { people, TODAY } from '@/data/seed';
import { downloadFile } from '@/lib/download';
import { fmtMonth } from '@/lib/format';
import { deltaOf, visitsLost } from '@/lib/metrics';
import { buildContentPack } from '@/lib/content-pack';
import { can } from '@/lib/permissions';
import { fullName, personById } from '@/lib/people';
import type { PersonId, RefreshItem, RefreshStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

const COLUMNS: { key: RefreshStatus; includes: RefreshStatus[] }[] = [
  { key: 'backlog', includes: ['backlog'] },
  { key: 'draft', includes: ['draft', 'rejected'] },
  { key: 'submitted', includes: ['submitted'] },
  { key: 'approved', includes: ['approved'] },
];

export default function PlannerPage() {
  const ws = useWorkspace();
  const { data, person } = ws;
  const i = useI18n();
  const { t } = i;
  const { toast } = useToast();
  const search = useSearch();
  const [view, setView] = useState<'board' | 'calendar'>('board');
  const [owner, setOwner] = useState(() => new URLSearchParams(search).get('owner') ?? 'all');
  const [format, setFormat] = useState('all');

  const items = data.refreshes.filter((r) => (owner === 'all' || r.ownerId === owner) && (format === 'all' || r.format === format));
  const approved = data.refreshes.filter((r) => r.status === 'approved');
  const packCheck = can(person, 'export_pack');
  const exportCheck = packCheck.allowed && approved.length === 0 ? { allowed: false, reason: 'reason.nothingApproved' as TKey } : packCheck;

  const exportPack = () => {
    const md = buildContentPack(data, i.lang, t, person);
    downloadFile(`content-pack-${TODAY}.md`, md, 'text/markdown;charset=utf-8');
    ws.logExport('pack', `content-pack-${TODAY}.md`, `${approved.length}`);
    toast({ title: t('toast.packExported', { n: approved.length }) });
  };

  return (
    <>
      <PageHeader title={t('pl.title')} subtitle={t('pl.subtitle')}
        actions={<GatedButton check={exportCheck} size="sm" onClick={exportPack} data-testid="button-export-pack"><Download className="h-3.5 w-3.5" />{t('pl.exportPack')}</GatedButton>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <ToggleGroup type="single" value={view} onValueChange={(v) => v && setView(v as 'board' | 'calendar')} className="rounded-md border bg-card p-0.5">
          <ToggleGroupItem value="board" className="h-7 gap-1.5 px-3 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground" data-testid="toggle-board"><KanbanSquare className="h-3.5 w-3.5" />{t('pl.board')}</ToggleGroupItem>
          <ToggleGroupItem value="calendar" className="h-7 gap-1.5 px-3 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground" data-testid="toggle-calendar"><CalendarDays className="h-3.5 w-3.5" />{t('pl.calendar')}</ToggleGroupItem>
        </ToggleGroup>
        <Select value={owner} onValueChange={setOwner}>
          <SelectTrigger className="h-8 w-[180px] bg-card text-xs" data-testid="filter-planner-owner"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all" className="text-xs">{t('filter.allOwners')}</SelectItem>{people.map((p) => <SelectItem key={p.id} value={p.id} className="text-xs">{fullName(p)}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={format} onValueChange={setFormat}>
          <SelectTrigger className="h-8 w-[160px] bg-card text-xs" data-testid="filter-planner-format"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">{t('pl.allFormats')}</SelectItem>
            <SelectItem value="article" className="text-xs">{t('format.article')}</SelectItem>
            <SelectItem value="landing" className="text-xs">{t('format.landing')}</SelectItem>
          </SelectContent>
        </Select>
        {(owner !== 'all' || format !== 'all') && <Button variant="ghost" size="sm" onClick={() => { setOwner('all'); setFormat('all'); }}>{t('common.clear')}</Button>}
      </div>

      {items.length === 0 ? (
        <Panel><EmptyState icon={Inbox} title={t('pl.emptyTitle')} body={t('pl.emptyBody')} action={<Button size="sm" variant="outline" onClick={() => { setOwner('all'); setFormat('all'); }}>{t('common.clear')}</Button>} /></Panel>
      ) : view === 'board' ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const colItems = items.filter((r) => col.includes.includes(r.status));
            return (
              <div key={col.key} className="flex min-h-[280px] flex-col rounded-lg border bg-muted/40" data-testid={`column-${col.key}`}>
                <div className="flex items-center justify-between px-3 py-2.5">
                  <StatusBadge status={col.key} />
                  <span className="text-xs font-semibold text-muted-foreground tnum">{colItems.length}</span>
                </div>
                <div className="flex flex-1 flex-col gap-2 px-2 pb-2">
                  {colItems.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-md border border-dashed text-[11px] text-muted-foreground">{t('pl.emptyColumn')}</div>
                  ) : colItems.map((r, idx) => <PlannerCard key={r.id} r={r} idx={idx} />)}
                </div>
              </div>
            );
          })}
        </div>
      ) : <CalendarView items={items} />}
    </>
  );
}

function PlannerCard({ r, idx }: { r: RefreshItem; idx: number }) {
  const ws = useWorkspace();
  const i = useI18n();
  const { t } = i;
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const page = ws.data.pages.find((p) => p.id === r.pageId)!;
  const ownerCheck = can(ws.person, 'assign_owner');
  const openCheck = can(ws.person, 'open_refresh');
  const lost = visitsLost(page);
  const reject = r.status === 'rejected' ? [...r.decisions].reverse().find((d) => d.kind === 'reject') : undefined;
  const overdue = r.dueDate < TODAY && r.status !== 'approved';

  return (
    <motion.div layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}
      className="group rounded-md border bg-card p-3 shadow-[0_1px_2px_hsl(213_40%_20%/0.05)] transition hover:border-primary/30 hover:shadow-[0_6px_16px_-10px_hsl(213_50%_20%/0.4)]" data-testid={`card-refresh-${r.pageId}`}>
      <div className="flex items-start justify-between gap-2">
        <button type="button" onClick={() => setLocation(`/pages?page=${r.pageId}`)} className="min-w-0 text-left">
          <p className="truncate font-mono text-[12px] font-semibold text-primary hover:underline">{page.url}</p>
          <p className="text-[10.5px] text-muted-foreground">{t(`format.${r.format}`)}</p>
        </button>
        {r.status === 'rejected' && <StatusBadge status="rejected" />}
      </div>
      {reject?.reason && <p className="mt-2 rounded bg-destructive/5 px-2 py-1 text-[11px] text-destructive">{reject.reason}</p>}
      <p className={cn('mt-2 text-[11.5px] font-medium tnum', lost > 0 ? 'text-destructive' : 'text-[hsl(var(--success))]')}>
        {lost > 0 ? t('pl.visitsLost', { n: i.num(lost) }) : t('pl.visitsGained', { n: i.num(deltaOf(page)) })}
      </p>
      <div className="mt-2.5 space-y-1.5 border-t pt-2.5">
        {ownerCheck.allowed ? (
          <>
            <Select value={r.ownerId} onValueChange={(v) => { ws.assignOwner(r.pageId, v as PersonId); toast({ title: t('toast.owner', { name: fullName(personById(v as PersonId)), url: page.url }) }); }}>
              <SelectTrigger className="h-7 text-[11px]" data-testid={`select-owner-${r.pageId}`}><SelectValue /></SelectTrigger>
              <SelectContent>{people.filter((p) => p.role !== 'internal_audit').map((p) => <SelectItem key={p.id} value={p.id} className="text-xs">{fullName(p)}</SelectItem>)}</SelectContent>
            </Select>
            <Input type="date" value={r.dueDate} min="2026-11-01" max="2026-12-31" className={cn('h-7 text-[11px]', overdue && 'border-destructive/50 text-destructive')} data-testid={`input-due-${r.pageId}`}
              onChange={(e) => { if (e.target.value) { ws.reschedule(r.pageId, e.target.value); toast({ title: t('toast.due', { date: i.date(e.target.value) }), description: page.url }); } }} />
          </>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5"><PersonAvatar id={r.ownerId} size="xs" />{fullName(personById(r.ownerId))}</span>
                <span className={cn('tnum', overdue && 'font-medium text-destructive')}>{i.date(r.dueDate)}</span>
              </div>
            </TooltipTrigger>
            <TooltipContent className="text-xs">{ownerCheck.reason && t(ownerCheck.reason)}</TooltipContent>
          </Tooltip>
        )}
      </div>
      <div className="mt-2.5 flex justify-end">
        {r.status === 'backlog' ? (
          <GatedButton check={openCheck} size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => setLocation(`/editor/${r.pageId}`)} data-testid={`button-create-draft-${r.pageId}`}>
            <FilePlus2 className="h-3.5 w-3.5" />{t('pl.createDraft')}
          </GatedButton>
        ) : (
          <Button size="sm" variant="ghost" className="h-7 text-[11px]" onClick={() => setLocation(`/editor/${r.pageId}${r.status === 'submitted' ? '?review=1' : ''}`)} data-testid={`button-open-${r.pageId}`}>
            <PenLine className="h-3.5 w-3.5" />{r.status === 'submitted' ? t('ed.review') : t('pl.open')}
          </Button>
        )}
      </div>
    </motion.div>
  );
}

function CalendarView({ items }: { items: RefreshItem[] }) {
  const { data, lang } = useWorkspace();
  const i = useI18n();
  const { t } = i;
  const [, setLocation] = useLocation();
  const [month, setMonth] = useState(10); // November (0-based)
  const first = new Date(2026, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(2026, month + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, k) => k - offset + 1);
  const weekdays = Array.from({ length: 7 }, (_, k) => new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short' }).format(new Date(2026, 10, 2 + k)));
  const iso = (d: number) => `2026-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  return (
    <Panel title={fmtMonth(first, lang)} right={
      <div className="flex gap-1">
        <Button size="icon" variant="outline" className="h-7 w-7" disabled={month === 10} onClick={() => setMonth(10)} aria-label={t('pl.prev')} data-testid="button-prev-month"><ChevronLeft className="h-4 w-4" /></Button>
        <Button size="icon" variant="outline" className="h-7 w-7" disabled={month === 11} onClick={() => setMonth(11)} aria-label={t('pl.next')} data-testid="button-next-month"><ChevronRight className="h-4 w-4" /></Button>
      </div>
    }>
      <div className="grid grid-cols-7 border-b bg-muted/40 text-[11px] font-medium capitalize text-muted-foreground">
        {weekdays.map((w) => <div key={w} className="px-2 py-1.5">{w}</div>)}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((d, k) => {
          const valid = d >= 1 && d <= days;
          const dayItems = valid ? items.filter((r) => r.dueDate === iso(d)) : [];
          const isToday = valid && iso(d) === TODAY;
          return (
            <div key={k} className={cn('min-h-[96px] border-b border-r p-1.5', !valid && 'bg-muted/30', k % 7 === 6 && 'border-r-0')}>
              {valid && <span className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] tnum', isToday ? 'bg-accent font-semibold text-accent-foreground' : 'text-muted-foreground')}>{d}</span>}
              <div className="mt-1 space-y-1">
                {dayItems.map((r) => {
                  const p = data.pages.find((x) => x.id === r.pageId)!;
                  return (
                    <button type="button" key={r.id} onClick={() => setLocation(`/editor/${r.pageId}`)} data-testid={`calendar-item-${r.pageId}`}
                      className="block w-full truncate rounded border-l-2 border-primary bg-[hsl(var(--primary-soft))] px-1.5 py-1 text-left text-[10.5px] font-medium text-primary transition hover:bg-primary hover:text-primary-foreground">
                      {p.url.split('/').pop()} · {t(`status.${r.status}`)}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
