import type { ReactNode } from 'react';
import { useI18n } from '@/i18n/i18n';
import { fmtDate } from '@/lib/format';
import { SCORE_MAXIMA } from '@/lib/business-rules';
import type { CandidateCheck, PlanItem, ScoreBreakdown } from '@/lib/types';
export const currency = (n: number, lang: string) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
export function FilterSelect({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  const { t } = useI18n();
  return <label className="flex items-center gap-2 text-xs text-muted-foreground"><span>{label}</span><select aria-label={label} className="h-9 max-w-[220px] border border-input bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring" value={value} onChange={(e) => onChange(e.target.value)}><option value="all">{t('common.all')}</option>{children}</select></label>;
}
export function useDeploymentText() {
  const { t, lang } = useI18n();
  const note = (item: PlanItem) => {
    if (item.backfillFrom) return t('plan.note.share', { date: fmtDate(item.backfillFrom, lang) });
    if (item.decision === 'hire') return t('plan.note.hire');
    if (item.selected?.levelGap) return t('plan.note.train', { n: item.role.level });
    if (item.selected?.missingCertifications.length) return t('plan.note.cert', { certs: item.selected.missingCertifications.join(', ') });
    if (item.selected?.lateDays) return t('plan.note.late', { days: item.selected.lateDays });
    return t('plan.note.ready');
  };
  const exclusion = (check: CandidateCheck) => check.exclusions.map((reason) => t(`exclude.${reason}`, {
    country: t(`country.${check.person.homeCountry}`), days: check.lateDays, role: check.matchedEarlier ?? '',
  })).join(' · ');
  return { note, exclusion };
}
export function ScoreBars({ breakdown }: { breakdown: ScoreBreakdown }) {
  const { t } = useI18n();
  return <div className="mt-3 grid grid-cols-7 gap-2">{(Object.keys(SCORE_MAXIMA) as (keyof ScoreBreakdown)[]).map((key) => <div key={key} title={`${t(`score.${key}`)}: ${breakdown[key]}/${SCORE_MAXIMA[key]}`}>
    <div className="mb-1 flex flex-wrap justify-between gap-1 text-[9px] text-muted-foreground"><span>{t(`score.${key}`)}</span><span className="font-semibold text-foreground">{breakdown[key]}/{SCORE_MAXIMA[key]}</span></div>
    <div className="h-1.5 bg-secondary"><div className="h-full bg-primary" style={{ width: `${100 * breakdown[key] / SCORE_MAXIMA[key]}%` }} /></div>
  </div>)}</div>;
}
