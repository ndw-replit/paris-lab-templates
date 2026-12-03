import { crewRoles, requirements, jobRates } from '@/data/seed';
import { competencyKey } from '@/lib/domain';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { PageHeader, Panel, Pill } from '@/components/kit';
import { useT } from '@/i18n/use-t';
export default function RequirementsPage() {
  const { t, fmtMoney } = useT();
  return <div className="space-y-5">
    <PageHeader eyebrow={t('app.scope')} title={t('nav.register')} description={t('requirements.subtitle')} />
    <Tabs defaultValue="DD"><TabsList className="mb-5">{crewRoles.map((role) => <TabsTrigger key={role} value={role}>{role} · {t(`crew.${role}`)}</TabsTrigger>)}</TabsList>
      {crewRoles.map((role) => <TabsContent key={role} value={role}><Panel title={t(`crew.${role}`)} actions={<Pill tone="navy">{t('requirements.rate', { rate: jobRates[role] })}</Pill>} bodyClassName="px-0 pb-0"><div className="overflow-x-auto"><table className="skill-table"><thead><tr>{['person.competency', 'person.type', 'person.required', 'cohort.days', 'cohort.cost', 'requirements.courseLevels', 'requirements.jobsPerLevel'].map((k) => <th key={k}>{t(k)}</th>)}</tr></thead><tbody>{requirements.filter((r) => r.role === role).map((r) => <tr key={r.code}><td className="font-medium">{t(competencyKey(r))}</td><td>{t(`type.${r.type}`)}</td><td>{r.required}</td><td>{r.courseDays || '—'}</td><td className="whitespace-nowrap">{r.courseCost ? fmtMoney(r.courseCost) : '—'}</td><td>{r.type === 'certification' ? '—' : r.courseClosesLevels}</td><td>{r.supervisedJobsPerLevel || '—'}</td></tr>)}</tbody></table></div></Panel></TabsContent>)}
    </Tabs>
    <Panel><p className="text-sm leading-relaxed">{t('requirements.rule')}</p><p className="text-xs mt-3 text-muted-foreground">{t('person.rounding')}</p></Panel>
  </div>;
}
