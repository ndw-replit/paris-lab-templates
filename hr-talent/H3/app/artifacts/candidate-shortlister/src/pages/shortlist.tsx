import { useEffect, useMemo, useState, type DragEvent } from 'react';
import { useSearch } from 'wouter';
import { Columns2, Download, GripVertical, Inbox, Lock, MailX, X } from 'lucide-react';
import type { CriterionKey } from '@workspace/api-client-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PageHeader } from '@/components/page-header';
import { GuardedButton } from '@/components/guarded-button';
import { EmptyState } from '@/components/empty-state';
import { MustHaveBadge, RecBadge, ResultBadge, StatusBadge } from '@/components/badges';
import { EvidenceValue, KindTag } from '@/components/evidence-tab';
import { useI18n } from '@/i18n/i18n';
import { ALL_CRITERIA, evaluate } from '@/lib/criteria';
import { downloadCsv } from '@/lib/csv';
import { fmtDateTime } from '@/lib/format';
import { decisionGates, gate, personById } from '@/lib/permissions';
import type { Application, Decision, DecisionStatus, Recommendation } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useStore } from '@/store/store';

const COLS: Recommendation[] = ['include', 'hold', 'exclude'];
const FILTERS: ('all' | DecisionStatus)[] = ['all', 'draft', 'submitted', 'approved', 'rejected'];
const COL_ACCENT: Record<Recommendation, string> = {
  include: 'bg-primary',
  hold: 'bg-accent',
  exclude: 'bg-chart-3/60',
};

function Chip({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={cn('rounded px-1.5 py-[1px] text-[10.5px] font-medium', ok ? 'bg-success-soft text-success' : 'bg-muted text-muted-foreground line-through decoration-destructive/50')}>
      {label}
    </span>
  );
}

function BoardCard({
  app,
  d,
  selected,
  onSelect,
  selectDisabled,
}: {
  app: Application;
  d: Decision;
  selected: boolean;
  onSelect: (v: boolean) => void;
  selectDisabled: boolean;
}) {
  const { t } = useI18n();
  const { person, openApp } = useStore();
  const ev = evaluate(app);
  const g = decisionGates(person, d).editRecommendation;
  const draggable = g.allowed;
  const [dragging, setDragging] = useState(false);

  const card = (
    <div
      draggable={draggable}
      onDragStart={(e: DragEvent) => {
        e.dataTransfer.setData('text/plain', app.id);
        e.dataTransfer.effectAllowed = 'move';
        setDragging(true);
      }}
      onDragEnd={() => setDragging(false)}
      onClick={() => openApp(app.id, 'decision')}
      className={cn(
        'group relative cursor-pointer rounded-md border border-card-border bg-card p-2.5 shadow-2xs transition-all hover:-translate-y-px hover:border-primary/35 hover:shadow-md',
        selected && 'ring-2 ring-accent',
        dragging && 'rotate-1 opacity-50',
        draggable && 'active:cursor-grabbing',
      )}
      data-testid={`card-decision-${app.id}`}
    >
      <div className="flex items-start gap-2">
        <span onClick={(e) => e.stopPropagation()} className="pt-0.5">
          <Checkbox
            checked={selected}
            disabled={selectDisabled && !selected}
            onCheckedChange={(v) => onSelect(v === true)}
            aria-label={t('compare.select', { id: app.id })}
            className="h-3.5 w-3.5"
            data-testid={`checkbox-compare-${app.id}`}
          />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10.5px] text-muted-foreground">{app.id}</span>
            <span className="truncate text-[12.5px] font-medium">{app.candidate}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <Chip ok={ev.results.years_hvac === 'pass'} label={t('chip.years', { n: app.yearsHvac })} />
            <Chip ok={app.fGasCat1} label={t('chip.fgas')} />
            <Chip ok={app.licenceB} label={t('chip.licence')} />
            {app.brClearance && <span className="rounded bg-accent-soft px-1.5 py-[1px] text-[10.5px] font-medium text-accent-foreground">{t('chip.br')}</span>}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-muted-foreground">{app.location}</span>
            <StatusBadge status={d.status} />
          </div>
        </div>
        <span className="text-muted-foreground/50">
          {draggable ? <GripVertical className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" /> : d.status !== 'draft' ? <Lock className="h-3 w-3" /> : null}
        </span>
      </div>
    </div>
  );
  return card;
}

export default function Shortlist() {
  const { t, lang } = useI18n();
  const search = useSearch();
  const { applications, ws, person, moveRecommendation, logExport } = useStore();
  const [status, setStatus] = useState<'all' | DecisionStatus>('all');
  const [over, setOver] = useState<Recommendation | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    const s = new URLSearchParams(search).get('status');
    setStatus(s && (FILTERS as string[]).includes(s) ? (s as DecisionStatus) : 'all');
  }, [search]);

  const items = useMemo(
    () => applications.map((a) => ({ a, d: ws.decisions[a.id] })),
    [applications, ws.decisions],
  );
  const visible = items.filter((x) => status === 'all' || x.d.status === status);
  const exportRows = items.filter((x) => x.d.status === 'approved' && x.d.recommendation === 'include');
  const canDragAny = decisionGates(person, { ...items[0].d, status: 'draft' }).editRecommendation.allowed;

  const exportShortlist = () => {
    const header = [t('col.id'), t('col.candidate'), t('col.years'), t('col.fgas'), t('col.licence'), t('col.br'), t('crit.english'), t('col.location'), t('col.rec'), t('col.status'), t('decision.rationale'), t('decision.submittedBy'), t('decision.decidedBy'), t('csv.decidedAt')];
    const yn = (b: boolean) => (b ? t('val.yes') : t('val.no'));
    const rows = exportRows.map(({ a, d }) => [
      a.id, a.candidate, a.yearsHvac, yn(a.fGasCat1), yn(a.licenceB), yn(a.brClearance), a.english ?? t('val.notProvided'), a.location,
      t(`rec.${d.recommendation}`), t(`status.${d.status}`), d.rationale, personById(d.submittedBy)?.name ?? '', personById(d.decidedBy)?.name ?? '', d.decidedAt ? fmtDateTime(d.decidedAt, lang) : '',
    ]);
    downloadCsv(`approved-shortlist-${lang}.csv`, [header, ...rows]);
    logExport('@shortlist', rows.length);
  };

  const onDrop = (col: Recommendation) => (e: DragEvent) => {
    e.preventDefault();
    setOver(null);
    const id = e.dataTransfer.getData('text/plain');
    if (id) moveRecommendation(id, col);
  };

  const toggle = (id: string, v: boolean) => setSelected((s) => (v ? (s.length >= 4 ? s : [...s, id]) : s.filter((x) => x !== id)));
  const compareGate = gate(person, 'compare_candidates');

  return (
    <div>
      <PageHeader
        eyebrow={t('board.eyebrow')}
        title={t('board.title')}
        description={t('board.description')}
        actions={
          <>
            <GuardedButton
              gate={compareGate.allowed && selected.length < 2 ? { allowed: false, reason: 'compare.needTwo' } : compareGate}
              size="sm"
              variant="outline"
              className="h-8 gap-1.5"
              onClick={() => setCompareOpen(true)}
              data-testid="button-compare"
            >
              <Columns2 className="h-3.5 w-3.5" />
              {t('compare.button', { n: selected.length })}
            </GuardedButton>
            <GuardedButton gate={gate(person, 'export_shortlist')} tooltip={t('board.exportTooltip', { n: exportRows.length })} size="sm" className="h-8 gap-1.5" onClick={exportShortlist} disabled={exportRows.length === 0} data-testid="button-export-shortlist">
              <Download className="h-3.5 w-3.5" />
              {t('board.export')}
            </GuardedButton>
          </>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-3 rise-in">
        <div className="flex rounded-md border border-input bg-card p-0.5" role="tablist">
          {FILTERS.map((s) => {
            const n = s === 'all' ? items.length : items.filter((x) => x.d.status === s).length;
            return (
              <button
                key={s}
                onClick={() => setStatus(s)}
                className={cn('flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors', status === s ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
                data-testid={`filter-status-${s}`}
              >
                {s === 'all' ? t('filter.all') : t(`status.${s}`)}
                <span className={cn('rounded-full px-1.5 text-[10px] tabular', status === s ? 'bg-primary-foreground/20' : 'bg-muted')}>{n}</span>
              </button>
            );
          })}
        </div>
        {selected.length > 0 && (
          <button onClick={() => setSelected([])} className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground" data-testid="button-clear-selection">
            <X className="h-3 w-3" />
            {t('compare.clear', { n: selected.length })}
          </button>
        )}
        <span className="ml-auto inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          <MailX className="h-3.5 w-3.5" />
          {t('board.noContact')}
        </span>
      </div>
      {!canDragAny && <p className="mb-3 text-[11.5px] text-muted-foreground">{t(person.role === 'internal_audit' ? 'deny.readOnly' : 'board.dragDenied')}</p>}

      <div className="grid grid-cols-3 gap-3">
        {COLS.map((col) => {
          const list = visible.filter((x) => x.d.recommendation === col);
          const total = items.filter((x) => x.d.recommendation === col).length;
          return (
            <div
              key={col}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(col);
              }}
              onDragLeave={() => setOver((o) => (o === col ? null : o))}
              onDrop={onDrop(col)}
              className={cn('flex min-h-[420px] flex-col rounded-lg border border-card-border bg-muted/40 transition-colors', over === col && 'border-primary/50 bg-primary/[0.04] ring-2 ring-primary/20')}
              data-testid={`column-${col}`}
            >
              <div className="flex items-center gap-2 border-b border-border/70 px-3 py-2.5">
                <span className={cn('h-2.5 w-2.5 rounded-sm', COL_ACCENT[col])} />
                <span className="text-[13px] font-semibold">{t(`rec.${col}`)}</span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="ml-auto cursor-default rounded-full bg-card px-2 text-[11px] font-medium text-muted-foreground tabular" data-testid={`count-${col}`}>
                      {status === 'all' ? list.length : `${list.length} / ${total}`}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent className="text-xs">{t('board.countTip', { n: list.length, total })}</TooltipContent>
                </Tooltip>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-2" style={{ maxHeight: 'calc(100dvh - 300px)' }}>
                {list.length === 0 ? (
                  <EmptyState icon={Inbox} title={t('board.emptyTitle')} body={t('board.emptyBody', { status: status === 'all' ? '' : t(`status.${status}`) })} className="py-10" />
                ) : (
                  list.map(({ a, d }) => (
                    <BoardCard key={a.id} app={a} d={d} selected={selected.includes(a.id)} onSelect={(v) => toggle(a.id, v)} selectDisabled={selected.length >= 4} />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <CompareDialog open={compareOpen} onOpenChange={setCompareOpen} ids={selected} onRemove={(id) => toggle(id, false)} />
    </div>
  );
}

function CompareDialog({ open, onOpenChange, ids, onRemove }: { open: boolean; onOpenChange: (o: boolean) => void; ids: string[]; onRemove: (id: string) => void }) {
  const { t } = useI18n();
  const { appById, ws, openApp } = useStore();
  const apps = ids.map((id) => appById(id)!).filter(Boolean);
  return (
    <Dialog open={open && apps.length >= 1} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(1100px,95vw)]">
        <DialogHeader>
          <DialogTitle>{t('compare.title')}</DialogTitle>
          <DialogDescription>{t('compare.subtitle')}</DialogDescription>
        </DialogHeader>
        <div className="overflow-x-auto rounded-lg border border-card-border">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="border-b border-border bg-muted/60">
                <th className="w-[230px] px-3 py-2.5 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t('compare.criterion')}</th>
                {apps.map((a) => (
                  <th key={a.id} className="px-3 py-2.5 text-left align-top">
                    <div className="flex items-start justify-between gap-2">
                      <button onClick={() => { onOpenChange(false); openApp(a.id, 'assessment'); }} className="text-left hover:underline">
                        <span className="block font-mono text-[10.5px] text-muted-foreground">{a.id}</span>
                        <span className="text-[13px] font-semibold">{a.candidate}</span>
                      </button>
                      <button onClick={() => onRemove(a.id)} className="text-muted-foreground hover:text-foreground" aria-label={t('compare.remove')}>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ALL_CRITERIA.map((k: CriterionKey) => (
                <tr key={k} className="border-b border-border/60">
                  <td className="px-3 py-2">
                    <span className="block">{t(`crit.${k}`)}</span>
                    <KindTag k={k} />
                  </td>
                  {apps.map((a) => (
                    <td key={a.id} className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <ResultBadge outcome={evaluate(a).results[k]} criterion={k} />
                        <EvidenceValue app={a} k={k} />
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-b border-border/60 bg-muted/30">
                <td className="px-3 py-2 font-medium">{t('col.mustHave')}</td>
                {apps.map((a) => {
                  const ev = evaluate(a);
                  return (
                    <td key={a.id} className="px-3 py-2">
                      <MustHaveBadge met={ev.mustHavesMet} missed={ev.missedMustHaves.length} />
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="px-3 py-2 font-medium">{t('compare.decision')}</td>
                {apps.map((a) => {
                  const d = ws.decisions[a.id];
                  return (
                    <td key={a.id} className="px-3 py-2">
                      <div className="flex gap-1">
                        <RecBadge rec={d.recommendation} />
                        <StatusBadge status={d.status} />
                      </div>
                      <p className="mt-1 text-[11.5px] leading-snug text-muted-foreground">{d.rationale}</p>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
        {apps.length < 2 && <p className="text-[12px] text-muted-foreground">{t('compare.needTwo')}</p>}
      </DialogContent>
    </Dialog>
  );
}
