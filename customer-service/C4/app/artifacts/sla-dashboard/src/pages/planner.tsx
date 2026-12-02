import { useMemo, useState } from 'react';
import { CloudLightning, ShieldCheck, TriangleAlert } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Gate, PageHeader, Panel, RiskBadge, Th } from '@/components/bits';
import { CAPACITY_MAX, CAPACITY_MIN } from '@/data/seed';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/i18n/language';
import type { TKey } from '@/i18n/translations';
import { deny, planTypeFor } from '@/lib/permissions';
import { BUCKETS, bucketOf, scenario, workload } from '@/lib/sla';
import { chartColors } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { ownerOptions, useClocks, useStore } from '@/store/store';
import { useUi } from '@/store/ui';
import type { QueueName } from '@/types';

const QUEUES: QueueName[] = ['Emergency', 'Heating', 'Electrical', 'Billing', 'Bookings'];

export default function Planner() {
  const { t } = useLanguage();
  const store = useStore();
  const { state, me, technicians, setPlanner } = store;
  const clocks = useClocks();
  const { openQueue, openPlan } = useUi();
  const { toast } = useToast();
  const sc = scenario(state.tickets, state.planner);
  const stormDeny = deny(me.role, 'toggle_storm');
  const capDeny = deny(me.role, 'adjust_capacity');
  const saveDeny = deny(me.role, 'save_scenario');
  const planType = planTypeFor(me.role) ?? 'queue_action';

  const bucketData = useMemo(() => BUCKETS.map((b) => {
    const row: Record<string, string | number> = { bucket: t(`bucket.${b}` as TKey) };
    QUEUES.forEach((q) => { row[q] = clocks.filter((c) => c.queue === q && bucketOf(c.ageHours) === b).length; });
    row.ids = clocks.filter((c) => bucketOf(c.ageHours) === b).map((c) => c.id).join(', ');
    return row;
  }), [clocks, t]);
  const load = workload(state.tickets);

  const [name, setName] = useState('');
  const [owner, setOwner] = useState('');
  const [due, setDue] = useState('2026-11-28T08:00');
  const [errs, setErrs] = useState<TKey[]>([]);

  const save = () => {
    if (saveDeny) return;
    const e: TKey[] = [];
    if (!name.trim()) e.push('val.titleRequired');
    if (!owner) e.push('val.ownerRequired');
    if (!due) e.push('val.dueRequired');
    setErrs(e);
    if (e.length) return;
    const assumptionsText = `${t('ap.storm')} ${state.planner.storm ? t('common.yes') : t('common.no')}; ${t('ap.demand')} ${sc.demand}; ${t('ap.capacity')} ${state.planner.capacity}; ${t('ap.uncovered')} ${sc.uncovered}`;
    const id = store.createPlan({
      queue: 'Emergency', title: name.trim(), planType,
      actionText: `${t('pl.proposedCover')}: ${state.planner.technician} (${t('pl.subjectTo')}). ${assumptionsText}.`,
      riskNote: '', owner, due, technician: state.planner.technician, capacity: state.planner.capacity,
    }, false, true);
    setName('');
    toast({
      title: t('toast.scenarioSaved', { id }),
      description: (<button type="button" className="mt-1 text-xs font-semibold underline underline-offset-2" onClick={() => openPlan(id)}>{t('toast.openPlan')}</button>) as unknown as string,
    });
  };

  const stat = (label: string, value: string | number, tone?: 'warn' | 'ok', testId?: string) => (
    <div className="rounded-md border bg-background/60 px-3 py-2.5">
      <div className="text-[10.5px] font-medium text-muted-foreground">{label}</div>
      <div key={String(value)} className={cn('pop tabular mt-0.5 text-2xl font-semibold', tone === 'warn' && 'text-[hsl(var(--risk-breached))]', tone === 'ok' && 'text-[hsl(var(--risk-on-track))]')} data-testid={testId}>{value}</div>
    </div>
  );

  return (
    <div>
      <PageHeader eyebrow={t('ov.curLabel')} title={t('pl.title')} subtitle={t('pl.subtitle')} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-4">
          <Panel title={t('pl.buckets')} sub={t('pl.bucketsSub')}>
            <div className="flex flex-wrap gap-3 px-4 pt-3 text-[11px] text-muted-foreground">
              {QUEUES.map((q, i) => <span key={q} className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm" style={{ background: chartColors.queues[i] }} />{q}</span>)}
            </div>
            <div className="h-[230px] px-2 pb-3" data-testid="chart-buckets">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bucketData} margin={{ top: 12, right: 16, left: -16, bottom: 0 }} barCategoryGap="32%">
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 12, fill: 'hsl(var(--foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <RTooltip cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as Record<string, string | number>;
                    return (
                      <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-lg">
                        <div className="font-semibold">{d.bucket}</div>
                        <div className="tabular text-muted-foreground">{d.ids}</div>
                      </div>
                    );
                  }} />
                  {QUEUES.map((q, i) => <Bar key={q} dataKey={q} stackId="a" fill={chartColors.queues[i]} radius={i === QUEUES.length - 1 ? [3, 3, 0, 0] : 0} animationDuration={600} />)}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title={t('pl.workload')} sub={t('ov.curLabel')} delay={60}>
            <table className="w-full text-[12.5px]" data-testid="table-workload">
              <thead className="border-b bg-muted/40"><tr><Th>{t('common.agent')}</Th><Th align="right">{t('pl.assigned')}</Th><Th>{t('pl.tickets')}</Th></tr></thead>
              <tbody>
                {load.map((w, i) => (
                  <tr key={w.agent} className="fade-up border-b last:border-0" style={{ animationDelay: `${i * 50}ms` }} data-testid={`row-workload-${i}`}>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium">{w.agent}</td>
                    <td className="px-3 text-right tabular text-base font-semibold">{w.count}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1.5">
                        {w.tickets.map((tk) => {
                          const c = clocks.find((x) => x.id === tk.id)!;
                          return (
                            <button key={tk.id} type="button" onClick={() => openQueue(tk.queue, 'tickets', tk.id)} className="inline-flex items-center gap-1.5 rounded-md border bg-card px-2 py-1 text-[11.5px] transition-colors hover:border-primary/40" data-testid={`chip-ticket-${tk.id}`}>
                              <span className="font-semibold tabular">{tk.id}</span><span className="text-muted-foreground">{tk.queue}</span><RiskBadge risk={c.risk} />
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title={t('pl.scenario')} delay={90} className={cn(state.planner.storm && 'ring-1 ring-[hsl(var(--accent))]')}>
            <div className="space-y-4 p-4">
              <div className={cn('flex items-center justify-between rounded-md border px-3 py-2.5 transition-colors', state.planner.storm ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent)/0.15)]' : 'bg-background/60')}>
                <div className="flex items-center gap-2.5">
                  <CloudLightning className={cn('size-4', state.planner.storm ? 'text-[hsl(var(--accent-foreground))]' : 'text-muted-foreground')} />
                  <div>
                    <div className="text-[13px] font-semibold">{t('pl.storm')}</div>
                    <div className="text-[11px] text-muted-foreground">{t('pl.stormHint')}</div>
                  </div>
                </div>
                <Gate reason={stormDeny}>
                  <Switch checked={state.planner.storm} disabled={!!stormDeny} onCheckedChange={(v) => setPlanner({ storm: v })} data-testid="switch-storm" />
                </Gate>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {stat(t('pl.baseline'), sc.baseline, undefined, 'text-baseline-demand')}
                {stat(t('pl.stormDemand'), sc.demand, undefined, 'text-storm-demand')}
                {stat(t('pl.additional'), `+${sc.additional}`, sc.additional > 0 ? 'warn' : undefined, 'text-additional-demand')}
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs">{t('pl.capacity')}</Label>
                  <span className="tabular text-sm font-semibold" data-testid="text-capacity">{state.planner.capacity}</span>
                </div>
                <Gate reason={capDeny} block>
                  <div className="w-full pt-3">
                    <Slider min={CAPACITY_MIN} max={CAPACITY_MAX} step={1} value={[state.planner.capacity]} disabled={!!capDeny} onValueChange={([v]) => setPlanner({ capacity: v })} data-testid="slider-capacity" />
                    <div className="mt-1.5 flex justify-between text-[10px] tabular text-muted-foreground">
                      {Array.from({ length: CAPACITY_MAX - CAPACITY_MIN + 1 }, (_, i) => <span key={i}>{i + CAPACITY_MIN}</span>)}
                    </div>
                  </div>
                </Gate>
              </div>
              <div className={cn('flex items-center justify-between rounded-md px-3 py-3', sc.uncovered > 0 ? 'bg-[hsl(var(--risk-breached)/0.08)]' : 'bg-[hsl(var(--risk-on-track)/0.08)]')}>
                <div className="flex items-center gap-2">
                  {sc.uncovered > 0 ? <TriangleAlert className="size-4 text-[hsl(var(--risk-breached))]" /> : <ShieldCheck className="size-4 text-[hsl(var(--risk-on-track))]" />}
                  <div>
                    <div className="text-[12.5px] font-semibold">{t('pl.uncovered')}</div>
                    <div className="text-[11px] text-muted-foreground">{sc.uncovered > 0 ? t('pl.notCovered', { n: sc.uncovered }) : t('pl.covered')} · {t('ap.demand')} {sc.demand} − {t('ap.capacity')} {sc.capacity}</div>
                  </div>
                </div>
                <span key={sc.uncovered} className={cn('pop tabular text-3xl font-semibold', sc.uncovered > 0 ? 'text-[hsl(var(--risk-breached))]' : 'text-[hsl(var(--risk-on-track))]')} data-testid="text-uncovered">{sc.uncovered}</span>
              </div>
              <div>
                <Label className="text-xs">{t('pl.technician')}</Label>
                <Gate reason={capDeny} block>
                  <div className="mt-1 w-full">
                    <Select value={state.planner.technician} onValueChange={(v) => setPlanner({ technician: v })} disabled={!!capDeny}>
                      <SelectTrigger className="text-[13px]" data-testid="select-technician"><SelectValue /></SelectTrigger>
                      <SelectContent>{technicians.map((x) => <SelectItem key={x.name} value={x.name}>{x.name} · {x.site}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </Gate>
                <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                  {t('pl.proposedCover')}: <span className="font-semibold text-foreground">{state.planner.technician}</span>, <em>{t('pl.subjectTo')}</em>
                </p>
              </div>
              <p className="border-t pt-3 text-[11px] text-muted-foreground">{t('pl.noForecast')}</p>
            </div>
          </Panel>

          <Panel title={t('pl.saveTitle')} sub={t('pl.saveSub')} delay={140}>
            <div className="space-y-3 p-4">
              <div>
                <Label className="text-xs">{t('form.title')}</Label>
                <Input className="mt-1 text-[13px]" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('form.titleHint')} disabled={!!saveDeny} data-testid="input-scenario-name" />
              </div>
              <div className="rounded-md bg-muted/50 px-3 py-2 text-[11.5px] tabular text-muted-foreground" data-testid="text-scenario-assumptions">
                <span className="font-semibold text-foreground">{t('form.assumptions')}: </span>
                {t('ap.storm')} {state.planner.storm ? t('common.yes') : t('common.no')} · {t('ap.demand')} {sc.demand} · {t('ap.capacity')} {state.planner.capacity} · {t('ap.uncovered')} {sc.uncovered} · {state.planner.technician} · {t(`planType.${planType}` as TKey)}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">{t('form.owner')}</Label>
                  <Select value={owner} onValueChange={setOwner} disabled={!!saveDeny}>
                    <SelectTrigger className="mt-1 text-[13px]" data-testid="select-scenario-owner"><SelectValue placeholder={t('form.ownerHint')} /></SelectTrigger>
                    <SelectContent>{ownerOptions().map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">{t('form.due')}</Label>
                  <Input type="datetime-local" className="mt-1 text-[13px] tabular" value={due} onChange={(e) => setDue(e.target.value)} disabled={!!saveDeny} data-testid="input-scenario-due" />
                </div>
              </div>
              {errs.length > 0 && <ul className="space-y-0.5">{errs.map((e) => <li key={e} className="text-[11px] font-medium text-[hsl(var(--risk-breached))]">{t(e)}</li>)}</ul>}
              <div className="flex justify-end">
                <Gate reason={saveDeny}>
                  <Button onClick={save} disabled={!!saveDeny} data-testid="button-save-scenario">{t('pl.saveBtn')}</Button>
                </Gate>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
