import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Beaker, CheckCircle2, Circle, Database, FlaskConical, Info, PenLine } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n/use-i18n';
import { people } from '@/data/seed';
import { CRITERIA, deltaOf, deltaPctOf, isFlagged, scoreOf } from '@/lib/metrics';
import { can } from '@/lib/permissions';
import { fullName, personById } from '@/lib/people';
import type { PersonId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';
import { GatedButton } from './gated-button';
import { StatusBadge } from './status-badge';
import { ScoreMeter } from './score-meter';

export function PageDrawer({ pageId, onClose }: { pageId: string | null; onClose: () => void }) {
  const { data } = useWorkspace();
  const page = data.pages.find((p) => p.id === pageId);
  return (
    <Sheet open={!!page} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-[600px]">
        {page && <DrawerBody pageId={page.id} />}
      </SheetContent>
    </Sheet>
  );
}

function DrawerBody({ pageId }: { pageId: string }) {
  const ws = useWorkspace();
  const { data, person } = ws;
  const page = data.pages.find((p) => p.id === pageId)!;
  const refresh = data.refreshes.find((r) => r.pageId === pageId);
  const i = useI18n();
  const { t } = i;
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState('traffic');
  const score = scoreOf(page.checklist);
  const flagged = isFlagged(page, 20);
  const ownerCheck = can(person, 'assign_owner');
  const openCheck = can(person, 'open_refresh');

  const onOpenRefresh = () => {
    const { created } = ws.openRefresh(pageId);
    if (created) toast({ title: t('toast.refreshOpened', { url: page.url }) });
    setLocation(`/editor/${pageId}`);
  };

  return (
    <div className="flex min-h-full flex-col">
      <SheetHeader className="space-y-0 border-b bg-[hsl(var(--primary-soft))]/40 px-6 pb-4 pt-6 text-left">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="rounded border border-border bg-card px-1.5 py-0.5 text-[10.5px] font-medium uppercase tracking-wide text-muted-foreground">{t(`format.${page.type}`)}</span>
          {flagged && <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-destructive">{t('pg.flagged')}</span>}
          <StatusBadge status={refresh?.status ?? 'monitoring'} />
        </div>
        <SheetTitle className="font-mono text-[15px] font-semibold text-primary" data-testid="text-drawer-url">{page.url}</SheetTitle>
        <SheetDescription className="text-xs">“{page.keyword}”</SheetDescription>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">{t('dr.assignOwner')}</p>
            {ownerCheck.allowed ? (
              <Select value={page.ownerId} onValueChange={(v) => { ws.assignOwner(pageId, v as PersonId); toast({ title: t('toast.owner', { name: fullName(personById(v as PersonId)), url: page.url }) }); }}>
                <SelectTrigger className="h-8 bg-card text-xs" data-testid="select-drawer-owner"><SelectValue /></SelectTrigger>
                <SelectContent>{people.filter((p) => p.role !== 'internal_audit').map((p) => <SelectItem key={p.id} value={p.id}>{fullName(p)}</SelectItem>)}</SelectContent>
              </Select>
            ) : (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex h-8 cursor-not-allowed items-center rounded-md border bg-muted/60 px-3 text-xs text-muted-foreground" data-testid="select-drawer-owner">{fullName(personById(page.ownerId))}</div>
                </TooltipTrigger>
                <TooltipContent className="text-xs">{ownerCheck.reason && t(ownerCheck.reason)}</TooltipContent>
              </Tooltip>
            )}
          </div>
          {refresh ? (
            <GatedButton check={{ allowed: true }} size="sm" onClick={() => setLocation(`/editor/${pageId}`)} data-testid="button-open-in-editor">
              <PenLine className="h-3.5 w-3.5" />{t('dr.openInEditor')}
            </GatedButton>
          ) : (
            <GatedButton check={openCheck} size="sm" onClick={onOpenRefresh} data-testid="button-open-refresh">
              <PenLine className="h-3.5 w-3.5" />{t('dr.openRefresh')}
            </GatedButton>
          )}
        </div>
      </SheetHeader>

      <Tabs value={tab} onValueChange={setTab} className="flex-1 px-6 py-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="traffic" data-testid="tab-traffic">{t('dr.traffic')}</TabsTrigger>
          <TabsTrigger value="checklist" data-testid="tab-checklist">{t('dr.checklist')}</TabsTrigger>
          <TabsTrigger value="evidence" data-testid="tab-evidence">{t('dr.evidence')}</TabsTrigger>
        </TabsList>

        <TabsContent value="traffic" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <Stat label={t('chart.sep')} value={i.num(page.visitsSep)} />
            <Stat label={t('chart.oct')} value={i.num(page.visitsOct)} />
            <Stat label={t('col.delta')} value={i.signed(deltaOf(page))} tone={deltaOf(page) < 0 ? 'neg' : 'pos'} />
            <Stat label={t('col.deltaPct')} value={i.pct(deltaPctOf(page))} tone={deltaOf(page) < 0 ? 'neg' : 'pos'} />
          </div>
          <div className="flex items-center gap-4 rounded-lg border bg-card p-4">
            <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <span className="text-[9px] uppercase tracking-wider opacity-70">#</span>
              <span className="text-xl font-semibold leading-none tnum" data-testid="text-current-rank">{page.currentRank}</span>
            </div>
            <div>
              <p className="text-[13px] font-semibold">{t('dr.currentRank')}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t('dr.rankNote')}</p>
            </div>
          </div>
          <div className="h-[180px] rounded-lg border bg-card p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ m: t('chart.sep'), v: page.visitsSep }, { m: t('chart.oct'), v: page.visitsOct }]} barSize={56}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="m" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} width={44} tickFormatter={(v: number) => i.num(v)} />
                <RTooltip cursor={{ fill: 'hsl(var(--muted))' }} formatter={(v: number) => [i.num(v), t('chart.visits')]} />
                <Bar dataKey="v" radius={[4, 4, 0, 0]}>
                  <Cell fill="hsl(var(--chart-3))" /><Cell fill="hsl(var(--chart-1))" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </TabsContent>

        <TabsContent value="checklist" className="mt-4 space-y-4">
          <div className="flex items-center gap-4 rounded-lg border bg-card p-4">
            <ScoreMeter score={score} size="lg" />
            <div>
              <p className="text-[13px] font-semibold">{t('dr.score')}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t('dr.scoreNote')}</p>
            </div>
          </div>
          <ChecklistEditor pageId={pageId} />
        </TabsContent>

        <TabsContent value="evidence" className="mt-4">
          <EvidencePanel pageId={pageId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'neg' | 'pos' }) {
  return (
    <div className="rounded-lg border bg-card px-3 py-2.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={cn('mt-0.5 text-lg font-semibold tnum', tone === 'neg' && 'text-destructive', tone === 'pos' && 'text-[hsl(var(--success))]')}>{value}</p>
    </div>
  );
}

export function ChecklistEditor({ pageId, compact = false }: { pageId: string; compact?: boolean }) {
  const ws = useWorkspace();
  const page = ws.data.pages.find((p) => p.id === pageId)!;
  const { t } = useI18n();
  const { toast } = useToast();
  const check = can(ws.person, 'edit_checklist');
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {CRITERIA.map((k) => {
        const on = page.checklist[k];
        const sw = (
          <Switch checked={on} disabled={!check.allowed} data-testid={`switch-checklist-${k}`}
            onCheckedChange={() => {
              const r = ws.toggleChecklist(pageId, k);
              toast({ title: t('toast.checklist', { criterion: t(`criterion.${k}`), state: t(r.value ? 'value.true' : 'value.false'), before: r.before, after: r.after }) });
            }} />
        );
        return (
          <li key={k} className={cn('flex items-center gap-3 px-3', compact ? 'py-2' : 'py-2.5')}>
            {on ? <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" /> : <Circle className="h-4 w-4 text-muted-foreground/50" />}
            <span className="flex-1 text-[13px]">{t(`criterion.${k}`)}</span>
            <span className={cn('w-12 text-right text-[11px] tnum', on ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{on ? '+20' : '0'} {t('common.points')}</span>
            {check.allowed ? sw : (
              <Tooltip><TooltipTrigger asChild><span tabIndex={0}>{sw}</span></TooltipTrigger><TooltipContent className="text-xs">{check.reason && t(check.reason)}</TooltipContent></Tooltip>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function EvidencePanel({ pageId }: { pageId: string }) {
  const ws = useWorkspace();
  const page = ws.data.pages.find((p) => p.id === pageId)!;
  const i = useI18n();
  const { t } = i;
  const { toast } = useToast();
  const check = can(ws.person, 'edit_hypothesis');
  const [hyp, setHyp] = useState(page.hypothesis);
  const [note, setNote] = useState(page.investigationNote);
  const [fix, setFix] = useState(page.proposedFix);
  useEffect(() => { setHyp(page.hypothesis); setNote(page.investigationNote); setFix(page.proposedFix); }, [page.hypothesis, page.investigationNote, page.proposedFix]);
  const dirty = hyp !== page.hypothesis || note !== page.investigationNote || fix !== page.proposedFix;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card">
        <div className="flex items-center gap-2 border-b px-3 py-2">
          <Database className="h-3.5 w-3.5 text-primary" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">{t('dr.measured')}</p>
        </div>
        <dl className="divide-y text-[12.5px]">
          <Fact src="Google Analytics" label={t('chart.visits')} value={t('dr.visitsValue', { sep: i.num(page.visitsSep), oct: i.num(page.visitsOct), pct: i.pct(deltaPctOf(page)) })} />
          <Fact src="Google Search Console" label={t('dr.currentRank')} value={t('dr.rankValue', { n: page.currentRank, kw: page.keyword })} />
          <Fact src="HubSpot" label={t('dr.inventory')} value={t('dr.inventoryValue', { type: t(`format.${page.type}`).toLowerCase() })} />
        </dl>
      </div>

      <div className="rounded-lg border border-dashed border-accent bg-[hsl(var(--accent-soft))]/40">
        <div className="flex items-center gap-2 border-b border-dashed border-accent/70 px-3 py-2">
          <FlaskConical className="h-3.5 w-3.5 text-[hsl(var(--warning))]" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[hsl(32_70%_32%)]">{t('dr.hypothesis')}</p>
        </div>
        <div className="space-y-3 p-3">
          <Field label={t('field.hypothesis')}>
            <Textarea value={hyp} onChange={(e) => setHyp(e.target.value)} disabled={!check.allowed} rows={2} className="bg-card text-[13px]" data-testid="input-hypothesis" />
          </Field>
          <Field label={t('dr.note')}>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} disabled={!check.allowed} rows={3} placeholder={t('dr.noteHint')} className="bg-card text-[13px]" data-testid="input-investigation-note" />
          </Field>
          <Field label={t('dr.proposedFix')}>
            <Textarea value={fix} onChange={(e) => setFix(e.target.value)} disabled={!check.allowed} rows={2} className="bg-card text-[13px]" data-testid="input-proposed-fix" />
          </Field>
          <div className="flex justify-end">
            <GatedButton check={check} size="sm" disabled={!dirty} data-testid="button-save-evidence"
              onClick={() => { ws.updateNotes(pageId, { hypothesis: hyp, investigationNote: note, proposedFix: fix }); toast({ title: t('toast.notes'), description: page.url }); }}>
              <Beaker className="h-3.5 w-3.5" />{t('dr.saveNotes')}
            </GatedButton>
          </div>
        </div>
      </div>

      <div className="flex gap-2.5 rounded-lg bg-muted/70 p-3 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <p>{t('dr.caveat')}</p>
      </div>
    </div>
  );
}

function Fact({ src, label, value }: { src: string; label: string; value: string }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3 px-3 py-2.5">
      <dt className="text-muted-foreground">{label}<span className="mt-0.5 flex items-center gap-1 text-[10.5px]"><ArrowRight className="h-2.5 w-2.5" />{src}</span></dt>
      <dd className="font-medium tnum">{value}</dd>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-[11px] font-medium text-muted-foreground">{label}</span>{children}</label>;
}
