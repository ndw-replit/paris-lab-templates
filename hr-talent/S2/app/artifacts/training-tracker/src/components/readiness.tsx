import { Pill } from '@/components/kit';
import { useT } from '@/i18n/use-t';
import { timelineGeometry, type Readiness, type ReadinessStatus } from '@/lib/domain';
import type { CohortPerson } from '@/data/seed';
export function ReadinessBadge({ status }: { status: ReadinessStatus }) {
  const { t } = useT();
  return <Pill tone={status === 'mobilization' ? 'ok' : status === 'june' ? 'warn' : 'danger'}>{t(`readiness.${status}`)}</Pill>;
}
export function ReadinessTimeline({ rows, onSelect }: { rows: Readiness[]; onSelect?: (p: CohortPerson) => void }) {
  const { t, fmtDate, fmtNum } = useT();
  const geometry = rows[0] ? timelineGeometry(rows[0]) : null;
  return <div className="overflow-x-auto">
    <div className="min-w-[640px]">
      <div className="flex justify-end gap-5 mb-5 text-[10px] text-muted-foreground">{(['training', 'experience'] as const).map((p) => <span key={p} className="flex gap-1.5 items-center"><span className={`inline-block w-5 h-2 ${p === 'training' ? 'bg-primary' : 'bg-[hsl(var(--chart-3))]'}`} />{t(`timeline.${p}`)}</span>)}</div>
      {geometry && <div className="ml-[155px] mr-[104px] relative h-7 text-[9px] text-muted-foreground"><span>{t('cohort.start')}</span><span className="absolute top-0 text-primary -translate-x-1/2 whitespace-nowrap" style={{ left: `${geometry.mobilization}%` }}>{t('cohort.mob')}</span><span className="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: `${geometry.horizon}%` }}>{t('cohort.end')}</span></div>}
      {rows.map((r) => {
        const g = timelineGeometry(r);
        return <div key={r.person.id} className="flex items-center gap-3 h-9 border-t border-border/50">
          <button disabled={!onSelect} onClick={() => onSelect?.(r.person)} className="w-[143px] shrink-0 text-left text-[11px] truncate font-medium disabled:text-foreground">{r.person.name}</button>
          <div className="relative flex-1 h-full flex items-center">
            <div className="absolute inset-y-0 border-l border-dashed border-primary/60" style={{ left: `${g.mobilization}%` }} />
            <div className="absolute inset-y-0 border-l border-dashed border-muted-foreground/60" style={{ left: `${g.horizon}%` }} />
            <div className="h-3 bg-primary z-10" style={{ width: `${g.training}%` }} title={t('timeline.weeks', { n: r.trainingWeeks })} />
            <div className="h-3 bg-[hsl(var(--chart-3))] z-10" style={{ width: `${g.experience}%` }} title={t('timeline.months', { n: fmtNum(r.experienceMonths) })} />
            <div className={`absolute size-1.5 z-20 ${r.status === 'late' ? 'bg-destructive' : 'bg-foreground'}`} style={{ left: `${g.ready}%` }} />
          </div>
          <div className={`w-[92px] shrink-0 text-right text-[10px] tnum ${r.status === 'late' ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>{fmtDate(r.readyDate)}</div>
        </div>;
      })}
    </div>
  </div>;
}
