import { useEffect, useState } from 'react';
import { Users, CalendarCheck, CircleAlert, Wallet, ArrowUpRight } from 'lucide-react';
import { cohort, crewRoles, type CohortPerson } from '@/data/seed';
import { cohortSummary, filterCohort, joiningOptions } from '@/lib/domain';
import { useT } from '@/i18n/use-t';
import { PageHeader, Panel, Pill } from '@/components/kit';
import { ReadinessBadge, ReadinessTimeline } from '@/components/readiness';
import { PersonDrawer } from '@/components/person-drawer';

export default function OverviewPage() {
  const { t, fmtDate, fmtNum, fmtMoney } = useT();
  const summary = cohortSummary();
  const [role, setRole] = useState('all');
  const [joining, setJoining] = useState('all');
  const [status, setStatus] = useState('all');
  const readSelected = () => cohort.find((p) => p.id === new URLSearchParams(window.location.search).get('person')) ?? null;
  const [selected, setSelected] = useState<CohortPerson | null>(readSelected);
  useEffect(() => { const select = () => setSelected(readSelected()); window.addEventListener('cohort-select', select); return () => window.removeEventListener('cohort-select', select); }, []);
  const visible = filterCohort(role, joining, status);
  return <div className="space-y-5">
    <PageHeader eyebrow={t('app.scope')} title={t('nav.overview')} description={t('cohort.subtitle')} />
    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {[
        { label: 'readiness.mobilization', value: t('cohort.of', { n: summary.mobilization, total: summary.count }), icon: Users },
        { label: 'readiness.june', value: t('cohort.of', { n: summary.june, total: summary.count }), icon: CalendarCheck },
        { label: 'readiness.late', value: t('cohort.of', { n: summary.late, total: summary.count }), icon: CircleAlert },
        { label: 'cohort.spend', value: fmtMoney(summary.trainingCost), icon: Wallet },
      ].map(({ label, value, icon: Icon }, i) => <Panel key={label} className={i === 0 ? 'bg-primary text-primary-foreground border-primary' : ''}><div className="flex justify-between items-center text-xs opacity-80">{t(label)}<Icon size={16} /></div><div className={`text-[30px] font-semibold tracking-tight mt-4 tnum ${i === 2 ? 'text-[hsl(var(--danger))]' : ''}`} data-testid={`kpi-${i}`}>{value}</div></Panel>)}
    </div>
    <div className="grid xl:grid-cols-[1fr_1.3fr] gap-4">
      <Panel title={t('cohort.gapSplit')} actions={<Pill tone="navy">{t('cohort.gaps', { n: summary.gaps })}</Pill>}>
        <div className="grid grid-cols-3 gap-3 pt-2">{(['training', 'experience', 'combined'] as const).map((path) => <div key={path} className="border-l-2 border-primary pl-3"><div className="text-3xl font-semibold">{summary.paths[path]}</div><div className="text-xs text-muted-foreground mt-1">{t(`path.${path}`)}</div></div>)}</div>
      </Panel>
      <Panel title={t('cohort.riskTitle')} className="border-[hsl(var(--warn)/.45)] bg-[hsl(var(--warn)/.04)]">
        <div className="grid sm:grid-cols-2 gap-3">
          {(['P03', 'P07'] as const).map((id) => <button key={id} onClick={() => setSelected(cohort.find((p) => p.id === id)!)} className="text-left text-xs text-muted-foreground leading-relaxed hover:text-primary"><ArrowUpRight size={14} className="float-right text-primary" />{t(id === 'P03' ? 'cohort.riskFaisal' : 'cohort.riskNoura')}</button>)}
        </div>
      </Panel>
    </div>
    <Panel title={t('cohort.timeline')} hint={t('cohort.timelineHint')}><ReadinessTimeline rows={visible} onSelect={(p) => setSelected(p)} /></Panel>
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <h2 className="text-sm font-semibold mr-auto">{t('cohort.people')}</h2>
        <select className="skill-select" aria-label={t('cohort.allRoles')} value={role} onChange={(e) => setRole(e.target.value)}><option value="all">{t('cohort.allRoles')}</option>{crewRoles.map((r) => <option key={r} value={r}>{r} · {t(`crew.${r}`)}</option>)}</select>
        <select className="skill-select" aria-label={t('cohort.allJoining')} value={joining} onChange={(e) => setJoining(e.target.value)}><option value="all">{t('cohort.allJoining')}</option>{joiningOptions().map((j) => <option key={j} value={j}>{t(`joining.${j}`)}</option>)}</select>
        <select className="skill-select" aria-label={t('cohort.allStatuses')} value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">{t('cohort.allStatuses')}</option>{['mobilization', 'june', 'late'].map((s) => <option key={s} value={s}>{t(`readiness.${s}`)}</option>)}</select>
      </div>
      <div className="border bg-card overflow-x-auto"><table className="skill-table"><thead><tr>{['cohort.name', 'cohort.role', 'cohort.joining', 'cohort.gapCount', 'cohort.days', 'cohort.cost', 'cohort.months', 'cohort.ready', 'field.status'].map((k) => <th key={k}>{t(k)}</th>)}</tr></thead><tbody>
        {visible.map((r) => <tr key={r.person.id} className="hover:bg-secondary/40 cursor-pointer" onClick={() => setSelected(r.person)}><td><button className="font-semibold text-primary text-left whitespace-nowrap" onClick={() => setSelected(r.person)}>{r.person.name}</button></td><td>{r.person.role}</td><td className="text-muted-foreground">{t(`joining.${r.person.joiningFrom}`)}</td><td>{r.gaps.length}</td><td>{r.courseDays}</td><td className="whitespace-nowrap tnum">{fmtMoney(r.trainingCost)}</td><td>{fmtNum(r.experienceMonths)}</td><td className="whitespace-nowrap">{fmtDate(r.readyDate)}</td><td><ReadinessBadge status={r.status} /></td></tr>)}
      </tbody></table>{!visible.length && <p className="text-center p-8 text-sm text-muted-foreground">{t('cohort.none')}</p>}</div>
    </div>
    <PersonDrawer employee={selected} onClose={() => setSelected(null)} />
  </div>;
}
