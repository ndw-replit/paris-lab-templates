import { useState } from 'react';
import { groupSummary } from '@/lib/domain';
import { useT } from '@/i18n/use-t';
import { useWorkspace } from '@/state/workspace';
import { PageHeader, Panel, PlanStatusBadge } from '@/components/kit';
import { Button } from '@/components/ui/button';
import { PlanEditor } from '@/components/plan-editor';
import { ReadinessBadge } from '@/components/readiness';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';

export default function PlannerPage() {
  const { t, fmtDate, fmtMoney } = useT();
  const { state } = useWorkspace();
  const [selected, setSelected] = useState<string | null>(new URLSearchParams(window.location.search).get('plan'));
  return <div className="space-y-5">
    <PageHeader eyebrow={t('app.scope')} title={t('nav.planner')} description={t('plans.subtitle')} />
    <div className="grid lg:grid-cols-3 gap-4">{state.renewalPlans.map((plan) => {
      const group = groupSummary(plan.recordId);
      return <Panel key={plan.id} title={`${plan.recordId} · ${t(`crew.${plan.recordId}`)}`} hint={plan.id} actions={<PlanStatusBadge status={plan.status} />}>
        <div className="flex justify-between border-y py-4 my-2"><div><div className="text-[11px] text-muted-foreground">{t('cohort.spend')}</div><div className="font-semibold text-2xl mt-1">{fmtMoney(group.trainingCost)}</div></div><div className="text-right"><div className="text-[11px] text-muted-foreground">{t('plans.latest')}</div><div className="font-semibold text-sm mt-2">{fmtDate(group.readyDate)}</div></div></div>
        <div className="space-y-3 py-3">{group.readiness.map((r) => <div key={r.person.id}><div className="flex justify-between text-xs gap-2"><b>{r.person.name}</b><span className="text-muted-foreground">{fmtDate(r.readyDate)}</span></div><div className="mt-1"><ReadinessBadge status={r.status} /></div></div>)}</div>
        <Button className="w-full mt-3" variant="outline" onClick={() => setSelected(plan.id)}>{t('plans.open')}</Button>
      </Panel>;
    })}</div>
    <Panel><p className="text-xs text-muted-foreground">{t('plans.approvalNote')}</p></Panel>
    <Sheet open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}><SheetContent className="w-full sm:max-w-4xl overflow-y-auto p-6"><SheetHeader className="px-0"><SheetTitle>{t('nav.planner')} · {selected}</SheetTitle><SheetDescription>{t('plans.subtitle')}</SheetDescription></SheetHeader>{selected && <PlanEditor key={selected} planId={selected} />}</SheetContent></Sheet>
  </div>;
}
