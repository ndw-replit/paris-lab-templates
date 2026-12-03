import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { type CohortPerson, jobRates } from '@/data/seed';
import { personReadiness, competencyKey } from '@/lib/domain';
import { useT } from '@/i18n/use-t';
import { Panel, Pill } from '@/components/kit';
import { ReadinessBadge, ReadinessTimeline } from '@/components/readiness';
import { emailFor } from '@/config/brand';

export function PersonDrawer({ employee, onClose }: { employee: CohortPerson | null; onClose: () => void }) {
  const { t, fmtDate, fmtNum, fmtMoney } = useT();
  const readiness = employee ? personReadiness(employee) : null;
  return <Sheet open={!!employee} onOpenChange={(open) => { if (!open) onClose(); }}><SheetContent className="w-full sm:max-w-5xl overflow-y-auto p-6">
    {employee && readiness && <><SheetHeader className="px-0"><SheetTitle>{employee.name}</SheetTitle><SheetDescription>{t(`crew.${employee.role}`)} · {t(`joining.${employee.joiningFrom}`)}<br />{emailFor(employee.name)}</SheetDescription></SheetHeader>
      <div className="space-y-5 mt-3">
        <div className="flex flex-wrap justify-between gap-3 items-center"><div><div className="text-xs text-muted-foreground">{t('cohort.ready')}</div><div className="text-2xl font-semibold">{fmtDate(readiness.readyDate)}</div></div><ReadinessBadge status={readiness.status} /></div>
        <ReadinessTimeline rows={[readiness]} />
        <div className="border-l-2 border-primary bg-[hsl(var(--primary-soft))] p-4 text-xs leading-relaxed"><p>{t('person.dateRule', { days: readiness.courseDays, weeks: readiness.trainingWeeks, months: fmtNum(readiness.experienceMonths), experienceDays: readiness.experienceDays, date: fmtDate(readiness.readyDate) })}</p><p className="mt-2 font-semibold">{readiness.drivingLine ? t('person.driver', { name: t(competencyKey(readiness.drivingLine.requirement)) }) : t('person.driverTraining')}</p></div>
        <Panel title={t('person.matrix')} bodyClassName="px-0 pb-0">
          <div className="overflow-x-auto"><table className="skill-table"><thead><tr>{['person.competency', 'person.type', 'person.required', 'person.current', 'person.gap', 'person.closedBy', 'person.action'].map((k) => <th key={k}>{t(k)}</th>)}</tr></thead><tbody>
            {readiness.lines.map((line) => <tr key={line.requirement.code} className="align-top"><td className="font-medium">{t(competencyKey(line.requirement))}</td><td>{t(`type.${line.requirement.type}`)}</td><td>{line.requirement.required}</td><td>{line.current}</td><td>{line.gap}</td><td>{line.path ? <Pill tone={line.path === 'experience' ? 'ok' : 'navy'}>{t(`path.${line.path}`)}</Pill> : t('person.met')}</td><td className="min-w-64">
              {line.courseDays > 0 && <div className="font-medium mb-1">{t('person.course', { name: t(competencyKey(line.requirement)), days: line.courseDays, cost: fmtMoney(line.courseCost) })}</div>}
              {line.supervisedJobs > 0 && <div className="font-medium mb-1">{t('person.jobs', { jobs: line.supervisedJobs, months: fmtNum(line.months) })}</div>}
              <div className="text-muted-foreground leading-relaxed">{t(`person.rule.${line.reason}`, { levels: line.courseLevels, perLevel: line.requirement.supervisedJobsPerLevel, rate: jobRates[employee.role] })}</div>
            </td></tr>)}
          </tbody></table></div>
        </Panel>
        <p className="text-xs text-muted-foreground">{t('person.rounding')}</p>
      </div>
    </>}
  </SheetContent></Sheet>;
}
