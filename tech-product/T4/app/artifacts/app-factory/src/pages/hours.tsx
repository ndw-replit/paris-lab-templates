import { useState } from 'react';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { Bug, ClipboardPen, Hourglass, Percent, Rocket, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '@/store/store';
import { TODAY } from '@/data/seed';
import type { LiveApp, Spreadsheet } from '@/data/types';
import { EmptyState, Field, GuardedButton, PageHeader, Panel, StatusBadge, requestTone } from '@/components/common';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { fmtDate, fmtMonth } from '@/lib/format';
import { hoursFreed, liveApps } from '@/lib/metrics';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const CURRENT_MONTH = TODAY.slice(0, 7);
const addMonth = (ym: string, n: number) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const monthsBetween = (from: string, to: string) => {
  const out: string[] = [];
  for (let m = from; m <= to; m = addMonth(m, 1)) out.push(m);
  return out;
};

/** Hours freed by one app in a given month (uses the latest measurement up to that month). */
function freedIn(app: LiveApp, month: string): number {
  if (app.liveDate.slice(0, 7) > month) return 0;
  const ms = app.measurements.filter((m) => m.month <= month);
  const hours = ms.length ? ms[ms.length - 1].hours : app.hoursAfter;
  return app.hoursBefore - hours;
}

export default function HoursPage() {
  const { state, t, lang, gate } = useApp();
  const g = gate('recordHours');
  const [rec, setRec] = useState<Spreadsheet | null>(null);
  const apps = liveApps(state);
  const { freed, before } = hoursFreed(state);
  const errorsBefore = apps.reduce((n, a) => n + a.app.errorsBefore, 0);
  const errorsSince = apps.reduce((n, a) => n + a.app.errorsSince, 0);
  const pipeline = state.requests.filter((r) => (r.status === 'submitted' || r.status === 'approved') && !r.liveDate);
  const extra = pipeline.reduce((n, r) => n + Math.max(0, r.hoursBefore - r.hoursTarget), 0);

  const first = apps.length ? apps.map((a) => a.app.liveDate.slice(0, 7)).sort()[0] : CURRENT_MONTH;
  const last = addMonth(CURRENT_MONTH, 4);
  const months = monthsBetween(first < CURRENT_MONTH ? first : addMonth(CURRENT_MONTH, -1), last);
  const data = months.map((m) => {
    const actual = m <= CURRENT_MONTH ? apps.reduce((n, a) => n + freedIn(a.app, m), 0) : 0;
    const projected =
      m > CURRENT_MONTH
        ? freed + pipeline.filter((r) => (r.plannedLive ? r.plannedLive.slice(0, 7) <= m : m === last)).reduce((n, r) => n + Math.max(0, r.hoursBefore - r.hoursTarget), 0)
        : 0;
    return { month: m, label: fmtMonth(m, lang), actual, projected };
  });

  const kpis = [
    { label: t.hours.kpiFreed, value: `${freed}`, sub: t.hours.kpiFreedSub, icon: Hourglass },
    { label: t.hours.kpiShare, value: `${Math.round((freed / Math.max(before, 1)) * 100)}%`, sub: t.hours.kpiShareSub(before), icon: Percent },
    { label: t.hours.kpiErrors, value: `${errorsSince}`, sub: t.hours.kpiErrorsSub(errorsBefore), icon: Bug },
    { label: t.hours.kpiProjected, value: `${freed + extra}`, sub: t.hours.kpiProjectedSub, icon: TrendingUp },
  ];

  return (
    <div>
      <PageHeader title={t.hours.title} subtitle={t.hours.subtitle} />
      <div className="grid grid-cols-4 gap-3">
        {kpis.map((k, i) => (
          <motion.div key={k.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="rounded-lg border bg-card p-4" data-testid={`card-hours-kpi-${i}`}>
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-muted-foreground">{k.label}</span>
              <k.icon className="h-4 w-4 text-primary" strokeWidth={1.75} />
            </div>
            <div className="mt-2 text-[30px] font-semibold leading-none tracking-tight text-primary num" data-testid={`text-hours-kpi-${i}`}>
              {k.value}
            </div>
            <div className="mt-2 truncate text-[11.5px] text-muted-foreground">{k.sub}</div>
          </motion.div>
        ))}
      </div>

      <Panel className="mt-4" title={t.hours.title} bodyClassName="p-0">
        {apps.length === 0 ? (
          <EmptyState icon={Rocket} title={t.hours.emptyTitle} body={t.hours.emptyBody} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead className="border-b bg-muted/50 text-left text-[11.5px] text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">{t.hours.colApp}</th>
                  <th className="px-3 py-2 font-medium">{t.hours.colReplaced}</th>
                  <th className="px-3 py-2 font-medium">{t.hours.colLive}</th>
                  <th className="px-3 py-2 font-medium">{t.hours.colHours}</th>
                  <th className="px-3 py-2 text-right font-medium">{t.hours.colFreed}</th>
                  <th className="px-3 py-2 font-medium">{t.hours.colErrors}</th>
                  <th className="px-3 py-2 text-right font-medium">{t.hours.colUsers}</th>
                  <th className="px-3 py-2 font-medium">{t.hours.colOwner}</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {apps.map(({ sheet, app }) => {
                  const lastM = app.measurements[app.measurements.length - 1];
                  return (
                    <tr key={sheet.id} data-testid={`row-app-${sheet.id}`}>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-primary">{app.appName}</div>
                        {lastM && <div className="text-[11px] text-muted-foreground">{t.hours.lastMeasured(fmtMonth(lastM.month, lang))}</div>}
                      </td>
                      <td className="px-3 py-2.5">
                        <Link href={`/inventory?sheet=${sheet.id}`} className="hover:underline">
                          <span className="font-mono text-[11px] text-muted-foreground">{sheet.id}</span> {sheet.name}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 num">{fmtDate(app.liveDate, lang)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 num">
                        <span className="text-muted-foreground">{app.hoursBefore}</span> → <b>{app.hoursAfter}</b> {t.common.hPerMonth}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span className="tone tone-success num" data-testid={`text-freed-${sheet.id}`}>
                          {app.hoursBefore - app.hoursAfter} {t.common.hPerMonth}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 num">
                        <span className="text-muted-foreground">{app.errorsBefore}</span> → <b>{app.errorsSince}</b>
                      </td>
                      <td className="px-3 py-2.5 text-right num">{app.users}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{app.owner}</td>
                      <td className="px-4 py-2.5 text-right">
                        <GuardedButton gate={g} size="sm" variant="outline" onClick={() => setRec(sheet)} data-testid={`button-record-${sheet.id}`}>
                          <ClipboardPen /> {t.hours.record}
                        </GuardedButton>
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-muted/40 font-semibold">
                  <td className="px-4 py-2.5" colSpan={3}>
                    {t.hours.kpiFreed}
                  </td>
                  <td className="px-3 py-2.5 num">
                    {before} → {before - freed} {t.common.hPerMonth}
                  </td>
                  <td className="px-3 py-2.5 text-right text-primary num" data-testid="text-freed-total">
                    {freed} {t.common.hPerMonth}
                  </td>
                  <td className="px-3 py-2.5 num">
                    {errorsBefore} → {errorsSince}
                  </td>
                  <td colSpan={3} />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="mt-4 grid grid-cols-[1.6fr_1fr] gap-4">
        <Panel title={t.hours.chartTitle} hint={t.hours.chartHint}>
          <div className="mb-2 flex gap-4 text-[11.5px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-primary" /> {t.hours.actual}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: 'hsl(var(--accent))' }} /> {t.hours.projected}
            </span>
          </div>
          <div className="h-[240px]" data-testid="chart-hours">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} barSize={40} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <RTooltip
                  cursor={{ fill: 'hsl(var(--muted) / .6)' }}
                  contentStyle={{ borderRadius: 8, border: '1px solid hsl(var(--border))', fontSize: 12, background: 'hsl(var(--popover))' }}
                  formatter={(v: number, name: string) => (v ? [`${v} ${t.common.hPerMonth}`, name === 'actual' ? t.hours.actual : t.hours.projected] : [null, null])}
                />
                <Bar dataKey="actual" stackId="a" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="projected" stackId="a" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t.hours.pipelineTitle} bodyClassName="p-0">
          {pipeline.length === 0 ? (
            <p className="p-4 text-[12px] text-muted-foreground">{t.hours.pipelineEmpty}</p>
          ) : (
            <ul className="divide-y">
              {pipeline.map((r) => (
                <li key={r.id}>
                  <Link href={`/queue?request=${r.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-secondary/60">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-muted-foreground">{r.id}</span>
                        <span className="truncate text-[12.5px] font-medium">{r.appName}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-muted-foreground num">
                        <StatusBadge tone={requestTone[r.status]}>{t.requestStatus[r.status]}</StatusBadge>
                        {r.hoursBefore} → {r.hoursTarget} {t.common.hPerMonth}
                        {r.plannedLive && <span>· {fmtDate(r.plannedLive, lang)}</span>}
                      </div>
                    </div>
                    <span className="tone tone-accent shrink-0 num">+{r.hoursBefore - r.hoursTarget}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      {rec && <RecordDialog sheet={rec} onClose={() => setRec(null)} />}
    </div>
  );
}

function RecordDialog({ sheet, onClose }: { sheet: Spreadsheet; onClose: () => void }) {
  const { t, lang, recordHours } = useApp();
  const { toast } = useToast();
  const app = sheet.liveApp!;
  const months = monthsBetween(app.liveDate.slice(0, 7), CURRENT_MONTH).reverse();
  const [month, setMonth] = useState(months[0]);
  const existing = app.measurements.find((m) => m.month === month);
  const [hours, setHours] = useState(String(existing?.hours ?? app.hoursAfter));
  const [errors, setErrors] = useState(String(app.errorsSince));
  const [err, setErr] = useState(false);
  const save = () => {
    if (!/^\d+$/.test(hours.trim()) || !/^\d+$/.test(errors.trim())) {
      setErr(true);
      return;
    }
    recordHours(sheet.id, { month, hours: Number(hours), errorsSince: Number(errors) });
    toast({ title: t.hours.recorded(app.appName, Number(hours)) });
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t.hours.recordTitle(app.appName)}</DialogTitle>
          <DialogDescription>{t.hours.recordBody}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-3">
          <Field label={t.hours.month}>
            <Select
              value={month}
              onValueChange={(m) => {
                setMonth(m);
                const e = app.measurements.find((x) => x.month === m);
                if (e) setHours(String(e.hours));
              }}
            >
              <SelectTrigger className="h-8 text-[12px]" data-testid="select-record-month">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((m) => (
                  <SelectItem key={m} value={m}>
                    {fmtMonth(m, lang)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t.hours.measured}>
            <Input type="number" min={0} value={hours} onChange={(e) => setHours(e.target.value)} className={cn('h-8 text-[12.5px] num', err && 'border-destructive')} data-testid="input-record-hours" />
          </Field>
          <Field label={t.hours.errorsSince}>
            <Input type="number" min={0} value={errors} onChange={(e) => setErrors(e.target.value)} className={cn('h-8 text-[12.5px] num', err && 'border-destructive')} data-testid="input-record-errors" />
          </Field>
        </div>
        <p className="text-[12px] text-muted-foreground num">
          {t.hours.colFreed}: {app.hoursBefore} − {hours || '—'} = <b className="text-primary">{/^\d+$/.test(hours) ? app.hoursBefore - Number(hours) : '—'}</b> {t.common.hPerMonth}
        </p>
        {err && <p className="text-[12px] text-destructive">{t.hours.recordInvalid}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button onClick={save} data-testid="button-save-hours">
            {t.hours.record}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
