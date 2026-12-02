import { useEffect, useMemo, useState } from 'react';
import { useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { BookmarkPlus, FolderOpen, Info, Quote, RotateCcw, TrendingUp } from 'lucide-react';
import { useI18n } from '@/i18n';
import type { TKey } from '@/i18n/translations';
import { useStore } from '@/lib/store';
import { can } from '@/lib/permissions';
import { OCT, emailFor, personById, rowsFor, totalsFor } from '@/lib/finance';
import { PageHeader } from '@/components/page-header';
import { KpiCard } from '@/components/kpi-card';
import { GuardedButton } from '@/components/guarded-button';
import { EmptyState } from '@/components/empty-state';
import { Initials } from '@/components/person-chip';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const GUIDANCE: Record<string, TKey> = {
  'field-operations': 'forecast.guide.field-operations',
  'fleet-vehicles': 'forecast.guide.fleet-vehicles',
  'it-digital': 'forecast.guide.it-digital',
};

export default function Forecast() {
  const { t, f } = useI18n();
  const { state, user, saveScenario } = useStore();
  const { toast } = useToast();
  const search = useSearch();
  const flagged = useMemo(() => rowsFor(OCT).filter((r) => r.flagged), []);
  const novBudget = totalsFor(OCT).budget;
  const [carry, setCarry] = useState<Record<string, number>>(() => Object.fromEntries(flagged.map((r) => [r.cc.id, 50])));
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);

  const load = (id: string, announce = true) => {
    const sc = state.scenarios.find((s) => s.id === id);
    if (!sc) return;
    setCarry(Object.fromEntries(flagged.map((r) => [r.cc.id, sc.carry[r.cc.id] ?? 0])));
    setLoadedId(id);
    if (announce) toast({ title: t('toast.loadedTitle'), description: sc.name });
  };

  useEffect(() => {
    const id = new URLSearchParams(search).get('scenario');
    if (id) load(id, false);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  const projections = flagged.map((r) => {
    const pct = carry[r.cc.id] ?? 0;
    const v = (r.varianceK * pct) / 100;
    return { r, pct, v, pctOfBudget: (v / r.budget) * 100 };
  });
  const total = projections.reduce((s, p) => s + p.v, 0);
  const totalPct = (total / novBudget) * 100;
  const summarise = (c: Record<string, number>) => {
    const parts = flagged.map((r) => `${r.cc.name} ${c[r.cc.id] ?? 0}%`).join(' · ');
    const tot = flagged.reduce((s, r) => s + (r.varianceK * (c[r.cc.id] ?? 0)) / 100, 0);
    return { parts, tot };
  };
  const saveCheck = can(user, 'scenario.save');
  const nameInvalid = name.trim().length < 3;

  const doSave = () => {
    setNameTouched(true);
    if (nameInvalid) return;
    const { parts, tot } = summarise(carry);
    const sc = saveScenario(name.trim(), carry, `${parts} = ${tot >= 0 ? '+' : ''}${Math.round(tot)} k€`);
    setLoadedId(sc.id);
    setSaveOpen(false);
    toast({ title: t('toast.scenarioTitle'), description: t('toast.scenarioDesc', { name: name.trim(), total: f.signedK(tot) }) });
  };

  const scenarios = [...state.scenarios].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div>
      <PageHeader
        eyebrow={t('forecast.eyebrow')}
        title={t('forecast.title')}
        description={t('forecast.subtitle')}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => { setCarry(Object.fromEntries(flagged.map((r) => [r.cc.id, 50]))); setLoadedId(null); }} data-testid="button-reset-sliders">
              <RotateCcw /> {t('forecast.resetSliders')}
            </Button>
            <GuardedButton check={saveCheck} size="sm" onClick={() => { setName(''); setNameTouched(false); setSaveOpen(true); }} data-testid="button-save-scenario">
              <BookmarkPlus /> {t('forecast.save')}
            </GuardedButton>
          </>
        }
      />

      <div className="mb-4 flex items-start gap-2.5 rounded-md border border-[hsl(var(--primary)/0.15)] bg-secondary/60 px-3 py-2.5 text-[12.5px] leading-snug text-foreground/85">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>{t('forecast.assumption', { budget: f.k(novBudget) })}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard index={0} label={t('forecast.novBudget')} value={f.k(novBudget)} sub={t('forecast.sameAsOct')} />
        <KpiCard index={1} label={t('forecast.octOverrun')} value={f.signedK(flagged.reduce((s, r) => s + r.varianceK, 0))} sub={t('forecast.acrossFlagged', { n: flagged.length })} />
        <KpiCard index={2} label={t('forecast.projected')} value={<motion.span key={Math.round(total)} initial={{ opacity: 0.4, y: -3 }} animate={{ opacity: 1, y: 0 }}>{f.signedK(total)}</motion.span>} sub={t('forecast.ofBudget', { pct: f.pct(totalPct, 2) })} tone={totalPct > 5 ? 'alert' : 'accent'} icon={TrendingUp} testId="kpi-projected" />
        <KpiCard index={3} label={t('forecast.projectedActual')} value={f.k(Math.round(novBudget + total))} sub={loadedId ? t('forecast.fromScenario', { name: state.scenarios.find((s) => s.id === loadedId)?.name ?? '' }) : t('forecast.unsaved')} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="space-y-3">
          {projections.map(({ r, pct, v, pctOfBudget }, i) => {
            const email = emailFor(r.cc.id);
            const owner = personById(r.cc.ownerId)!;
            return (
              <motion.div key={r.cc.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 * i }} className="rounded-lg border bg-card p-4" data-testid={`slider-card-${r.cc.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold">{r.cc.name}</span>
                      <span className="font-mono text-[10.5px] text-muted-foreground">{r.cc.code}</span>
                    </div>
                    <div className="text-[12px] text-muted-foreground tabular-nums">{t('forecast.octOverrunLine', { k: f.signedK(r.varianceK), pct: f.pct(r.variancePct) })}</div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-[18px] font-semibold text-foreground">{f.signedK(v, 1)}</div>
                    <div className="text-[11.5px] text-muted-foreground">{t('forecast.ofItsBudget', { pct: f.pct(pctOfBudget) })}</div>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-4">
                  <Slider value={[pct]} min={0} max={100} step={1} onValueChange={([val]) => { setCarry((c) => ({ ...c, [r.cc.id]: val })); setLoadedId(null); }} className="flex-1" data-testid={`slider-${r.cc.id}`} aria-label={r.cc.name} />
                  <span className="w-[86px] rounded-md border bg-background px-2 py-1 text-right text-[13px] font-semibold tabular-nums">{t('forecast.carry', { pct: f.plainPct(pct) })}</span>
                </div>
                <div className="mt-3 flex gap-3 rounded-md bg-muted/50 px-3 py-2.5">
                  <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(var(--accent-foreground))]" />
                  <div className="min-w-0 text-[12px] leading-snug">
                    <div className="font-medium text-foreground">{t(GUIDANCE[r.cc.id] ?? 'forecast.guide.none')}</div>
                    {email && (
                      <div className="mt-1 flex items-start gap-1.5 text-muted-foreground">
                        <Initials person={owner} size="xs" className="mt-px" />
                        <span className="line-clamp-2">“{email.body}”</span>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </section>

        <section className="rounded-lg border bg-card">
          <div className="border-b px-4 py-3">
            <h2 className="text-[14px] font-semibold">{t('forecast.saved')}</h2>
            <p className="text-[12px] text-muted-foreground">{t('forecast.savedSub')}</p>
          </div>
          {scenarios.length === 0 ? (
            <div className="p-4"><EmptyState icon={FolderOpen} title={t('forecast.noneTitle')} description={t('forecast.noneDesc')} /></div>
          ) : (
            <ul className="divide-y">
              {scenarios.map((s) => {
                const { tot } = summarise(s.carry);
                const active = s.id === loadedId;
                return (
                  <li key={s.id} className={cn('px-4 py-3 transition-colors', active && 'bg-[hsl(var(--accent)/0.12)]')} data-testid={`scenario-${s.id}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold">{s.name}</div>
                        <div className="text-[11.5px] text-muted-foreground">{personById(s.createdBy)?.name} · {f.date(s.createdAt)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[13px] font-semibold tabular-nums">{f.signedK(tot)}</div>
                        <div className="text-[11px] text-muted-foreground tabular-nums">{f.pct((tot / novBudget) * 100, 2)}</div>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {flagged.map((r) => (
                        <span key={r.cc.id} className="rounded border bg-background px-1.5 py-0.5 text-[10.5px] tabular-nums text-muted-foreground">
                          {r.cc.shortName} <span className="font-semibold text-foreground">{f.plainPct(s.carry[r.cc.id] ?? 0)}</span>
                        </span>
                      ))}
                      <Button variant={active ? 'secondary' : 'outline'} size="sm" className="ml-auto h-7 min-h-7 text-[12px]" onClick={() => load(s.id)} data-testid={`button-load-${s.id}`}>
                        {active ? t('forecast.loaded') : t('forecast.load')}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('forecast.saveTitle')}</DialogTitle>
            <DialogDescription>{t('forecast.saveDesc', { total: f.signedK(total) })}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="scenario-name" className="text-[12px]">{t('forecast.name')}</Label>
            <Input id="scenario-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setNameTouched(true)} onKeyDown={(e) => e.key === 'Enter' && doSave()} placeholder={t('forecast.nameHint')} data-testid="input-scenario-name" />
            {nameTouched && nameInvalid && <p className="text-[12px] text-[hsl(var(--destructive))]">{t('forecast.nameRequired')}</p>}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {projections.map((p) => (
                <span key={p.r.cc.id} className="rounded border bg-muted/50 px-1.5 py-0.5 text-[11px] tabular-nums">{p.r.cc.shortName} {f.plainPct(p.pct)}</span>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={doSave} data-testid="button-confirm-save-scenario">{t('forecast.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
