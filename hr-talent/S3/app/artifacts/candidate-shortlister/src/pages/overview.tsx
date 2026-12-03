import { useState } from 'react';
import { ArrowRight, Download, RefreshCw, TriangleAlert } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { PageHeader, Panel } from '@/components/page-header';
import { GuardedButton } from '@/components/guarded-button';
import { DecisionBadge } from '@/components/badges';
import { currency, FilterSelect, useDeploymentText } from '@/components/deployment-utils';
import { useI18n } from '@/i18n/i18n';
import { fmtDate } from '@/lib/format';
import { planFigures } from '@/lib/business-rules';
import { permissionGate } from '@/lib/permissions';
import { downloadCsv } from '@/lib/csv';
import { useStore } from '@/store/store';
import type { Decision } from '@/lib/types';

export default function Overview() {
  const { t, lang } = useI18n();
  const { plan, person, openRole, openProposal, runMatching, logExport } = useStore();
  const { note } = useDeploymentText();
  const [location, setLocation] = useState('all');
  const [decision, setDecision] = useState('all');
  const figures = planFigures(plan);
  const visible = plan.filter((item) => (location === 'all' || item.role.location === location) && (
    decision === 'all' || item.decision === decision || (decision === 'internal' && item.decision !== 'hire') || (decision === 'avoided' && ['redeploy', 'train_redeploy'].includes(item.decision))
  ));
  const shares = plan.filter((item) => item.decision === 'share');
  const training = plan.filter((item) => item.decision === 'train_redeploy');
  const mix: { key: Decision; value: number }[] = [{ key: 'redeploy', value: figures.redeploy }, { key: 'share', value: figures.share }, { key: 'train_redeploy', value: figures.trainRedeploy }, { key: 'hire', value: figures.externalHires }];
  const colors = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--warning))', 'hsl(var(--destructive))'];
  const exportPlan = () => {
    downloadCsv(`SLB-${t('nav.plan')}-2027.csv`, [
      [t('col.id'), t('col.role'), t('col.level'), t('col.location'), t('col.start'), t('col.decision'), t('col.person'), t('col.score'), t('col.note')],
      ...visible.map((item) => [item.role.id, t(`job.${item.role.role}`), item.role.level, t(`country.${item.role.location}`), fmtDate(item.role.start, lang), t(`decision.${item.decision}`), item.selected?.person.name ?? t('decision.hireRequest'), item.selected?.score ?? '', note(item)]),
    ]); logExport('@plan', visible.length);
  };
  const cards = [
    { label: 'kpi.open', value: figures.openRoles, sub: t('kpi.openSub') },
    { label: 'kpi.internal', value: figures.internallyFilled, sub: t('kpi.internalSub', { redeploy: figures.redeploy, share: figures.share, train: figures.trainRedeploy }) },
    { label: 'kpi.external', value: figures.externalHires, sub: t('kpi.externalSub') },
    { label: 'kpi.avoided', value: figures.hiresAvoided, sub: t('kpi.avoidedSub') },
    { label: 'kpi.cost', value: currency(figures.hiringCostAvoided, lang), sub: t('kpi.costSub', { n: currency(figures.hiringCostAssumption, lang) }) },
  ];
  return <>
    <PageHeader eyebrow={t('plan.eyebrow')} title={t('plan.title')} description={t('plan.description')} actions={<>
      <GuardedButton variant="outline" size="sm" gate={permissionGate(person, 'export_plan')} onClick={exportPlan} data-testid="button-export-plan"><Download className="mr-2 h-3.5 w-3.5" />{t('common.export')}</GuardedButton>
      <GuardedButton size="sm" gate={permissionGate(person, 'run_matching')} onClick={runMatching} data-testid="button-run-matching"><RefreshCw className="mr-2 h-3.5 w-3.5" />{t('plan.run')}</GuardedButton>
    </>} />
    <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-5">{cards.map((card, i) => <button key={card.label} onClick={() => { setLocation('all'); setDecision(i === 1 ? 'internal' : i === 2 ? 'hire' : i >= 3 ? 'avoided' : 'all'); document.getElementById('role-table')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} className={`border bg-card p-4 text-left shadow-xs transition hover:border-primary/50 ${i === 4 ? 'border-primary bg-primary/3' : 'border-border'}`} data-testid={`kpi-${card.label.split('.')[1]}`}>
      <p className="text-[11px] font-medium text-muted-foreground">{t(card.label)}</p><p className={`mt-2 text-[30px] font-semibold leading-none tracking-tight ${i === 4 ? 'text-primary' : ''}`}>{card.value}</p><p className="mt-3 text-[10.5px] leading-snug text-muted-foreground">{card.sub}</p>
    </button>)}</div>
    <div className="mb-5 grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
      <Panel title={t('plan.decisions')} subtitle={t('plan.fixed')}>
        <div className="flex h-[175px] items-center px-4">
          <div className="relative h-[165px] w-[160px] shrink-0">
            <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={mix} dataKey="value" innerRadius={48} outerRadius={67} paddingAngle={3} stroke="none" isAnimationActive={false}>{mix.map((item, i) => <Cell key={item.key} fill={colors[i]} onClick={() => setDecision(item.key)} className="cursor-pointer" />)}</Pie></PieChart></ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-semibold">{figures.openRoles}</span><span className="text-[10px] text-muted-foreground">{t('kpi.open')}</span></div>
          </div>
          <div className="flex-1 space-y-2">{mix.map((item, i) => <button key={item.key} onClick={() => setDecision(item.key)} className="flex w-full items-center gap-2 text-xs"><span className="h-2 w-2" style={{ background: colors[i] }} /><span className="flex-1 text-left text-muted-foreground">{t(`decision.${item.key}`)}</span><strong>{item.value}</strong></button>)}</div>
        </div>
      </Panel>
      <Panel title={t('plan.priority')} actions={<TriangleAlert className="h-4 w-4 text-warning" />}>
        <div className="divide-y divide-border">{shares.map((item) => <button key={item.role.id} onClick={() => openProposal(item.role.id)} className="flex w-full items-start gap-3 border-l-[3px] border-warning bg-warning-soft/30 p-4 text-left">
          <span className="font-mono text-[11px] font-semibold text-warning">{item.role.id}</span><span className="flex-1 text-xs leading-relaxed">{t('plan.shareAlert', { name: item.selected!.person.name, end: fmtDate(item.selected!.person.shareUntil!, lang), date: fmtDate(item.backfillFrom!, lang) })}</span><ArrowRight className="mt-1 h-4 w-4 text-warning" />
        </button>)}{training.map((item) => <button key={item.role.id} onClick={() => openProposal(item.role.id)} className="flex w-full items-start gap-3 border-l-[3px] border-primary bg-primary/3 p-4 text-left">
          <span className="font-mono text-[11px] font-semibold text-primary">{item.role.id}</span><span className="flex-1 text-xs leading-relaxed">{t('plan.trainAlert', { name: item.selected!.person.name, level: item.selected!.person.level, required: item.role.level, date: fmtDate(item.role.start, lang) })}</span><ArrowRight className="mt-1 h-4 w-4 text-primary" />
        </button>)}</div>
      </Panel>
    </div>
    <Panel title={t('plan.table')} subtitle={t('plan.order')}>
      <div className="flex flex-wrap items-center gap-4 border-b border-border p-3">
        <FilterSelect label={t('col.location')} value={location} onChange={setLocation}>{[...new Set(plan.map((p) => p.role.location))].map((c) => <option key={c} value={c}>{t(`country.${c}`)}</option>)}</FilterSelect>
        <FilterSelect label={t('col.decision')} value={decision} onChange={setDecision}>{mix.map((m) => <option key={m.key} value={m.key}>{t(`decision.${m.key}`)}</option>)}<option value="internal">{t('kpi.internal')}</option><option value="avoided">{t('kpi.avoided')}</option></FilterSelect>
        {(location !== 'all' || decision !== 'all') && <button className="text-xs text-primary" onClick={() => { setLocation('all'); setDecision('all'); }}>{t('common.clear')}</button>}
      </div>
      <div className="overflow-x-auto" id="role-table"><table className="desk-table"><thead><tr>{['id', 'role', 'level', 'location', 'start', 'decision', 'person', 'score', 'note'].map((c) => <th key={c}>{t(`col.${c}`)}</th>)}</tr></thead><tbody>
        {visible.map((item) => <tr key={item.role.id} data-testid={`row-${item.role.id}`} onClick={() => openRole(item.role.id)} className="cursor-pointer">
          <td><button className="font-mono font-semibold text-primary" onClick={(e) => { e.stopPropagation(); openRole(item.role.id); }}>{item.role.id}</button></td><td className="font-medium" title={t(`job.${item.role.role}`)}>{t(`jobShort.${item.role.role}`)}</td><td>{item.role.level}</td><td>{t(`country.${item.role.location}`)}</td><td className="whitespace-nowrap">{fmtDate(item.role.start, lang)}</td><td><DecisionBadge decision={item.decision} /></td><td className="font-medium">{item.selected?.person.name ?? '—'}</td><td className="font-semibold tabular">{item.selected?.score ?? '—'}</td><td className="min-w-[180px] text-[10.5px] text-muted-foreground">{note(item)}</td>
        </tr>)}
      </tbody></table>{visible.length === 0 && <p className="p-10 text-center text-sm text-muted-foreground">{t('common.empty')}</p>}</div>
    </Panel>
  </>;
}
