import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useI18n, type TKey } from '@/i18n';
import { WidgetFrame, type ScreenProps } from './widget-frame';

const CHECKS = ['fireAlarm', 'emergencyLighting', 'generator', 'medicalGas', 'legionella', 'lifts', 'sprinklers', 'accessControl', 'nurseCall', 'ventilation'] as const;
const OUTSTANDING = new Set(['generator-B', 'legionella-A']);
const REGISTER = CHECKS.flatMap((c) => (['A', 'B'] as const).map((w) => ({ id: `${c}-${w}`, check: c, wing: w, done: !OUTSTANDING.has(`${c}-${w}`) })));
const DUE = REGISTER.length;
const DONE = REGISTER.filter((r) => r.done).length;

export function ComplianceScreen({ accent, visible, active }: ScreenProps) {
  const { t } = useI18n();
  const checkName = (c: (typeof CHECKS)[number]) => t(`preview.compliance.check.${c}` as TKey);
  const wing = (w: 'A' | 'B') => t(w === 'A' ? 'preview.compliance.wingA' : 'preview.compliance.wingB');
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.1fr_1fr]">
      {visible.coverage && (
        <WidgetFrame id="coverage" title={t('widget.compliance.coverage')} accent={accent} active={active} className="md:col-span-2">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-white" style={{ background: accent }} data-testid="badge-emergency-cover">
              <ShieldCheck className="h-6 w-6" />
              <div>
                <div className="text-[18px] font-bold leading-none tracking-tight">{t('preview.compliance.cover247')}</div>
                <div className="mt-1 text-[11px] opacity-90">{t('preview.compliance.coverSub')}</div>
              </div>
            </div>
            <div className="min-w-[240px] flex-1">
              <div className="mb-1 flex justify-between text-[10px] text-slate-500">
                <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span>
              </div>
              <div className="grid grid-cols-24 gap-[2px]" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
                {Array.from({ length: 24 }, (_, i) => (
                  <div key={i} className="h-5 rounded-[2px]" style={{ background: accent, opacity: i < 7 || i > 19 ? 1 : 0.7 }} />
                ))}
              </div>
              <div className="mt-1.5 flex gap-1">
                {(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const).map((d) => (
                  <span key={d} className="flex-1 rounded bg-slate-100 py-0.5 text-center text-[10px] font-medium text-slate-600">{t(`day.${d}`)}</span>
                ))}
              </div>
            </div>
          </div>
        </WidgetFrame>
      )}
      {visible.register && (
        <WidgetFrame
          id="register"
          title={t('widget.compliance.register')}
          accent={accent}
          active={active}
          aside={<span className="text-[11px] tabular-nums text-slate-500">{t('preview.compliance.summary', { due: DUE, done: DONE, out: DUE - DONE })}</span>}
        >
          <div className="mb-2 grid grid-cols-3 gap-2 text-center">
            {[
              [t('preview.compliance.due'), DUE, 'text-slate-800'],
              [t('preview.compliance.completed'), DONE, 'text-emerald-700'],
              [t('preview.compliance.outstanding'), DUE - DONE, 'text-amber-700'],
            ].map(([l, v, c]) => (
              <div key={String(l)} className="rounded-md bg-slate-50 py-1.5">
                <div className={`text-[18px] font-semibold tabular-nums ${c}`} data-testid={`text-compliance-${String(l)}`}>{v}</div>
                <div className="text-[10px] text-slate-500">{l}</div>
              </div>
            ))}
          </div>
          <div className="max-h-[260px] overflow-auto rounded-md border border-slate-100">
            <table className="w-full text-[11.5px]">
              <tbody>
                {REGISTER.map((r, i) => (
                  <tr key={r.id} className="border-b border-slate-100 last:border-0">
                    <td className="w-7 py-1 pl-2 text-slate-400 tabular-nums">{i + 1}</td>
                    <td className="py-1 text-slate-700">{checkName(r.check)}</td>
                    <td className="py-1 text-slate-500">{wing(r.wing)}</td>
                    <td className="py-1 pr-2 text-right">
                      {r.done ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 className="h-3 w-3" />{t('preview.compliance.completed')}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700"><AlertTriangle className="h-3 w-3" />{t('preview.compliance.outstanding')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </WidgetFrame>
      )}
      {visible.outstanding && (
        <WidgetFrame id="outstanding" title={t('widget.compliance.outstanding')} accent={accent} active={active}>
          <div className="space-y-2">
            {REGISTER.filter((r) => !r.done).map((r, i) => (
              <div key={r.id} className="rounded-md border border-amber-200 bg-amber-50/70 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-slate-800">{checkName(r.check)} · {wing(r.wing)}</span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">{t('preview.compliance.outstanding')}</span>
                </div>
                <p className="mt-1 text-[11.5px] text-slate-600">{t(i === 0 ? 'preview.compliance.action1' : 'preview.compliance.action2')}</p>
              </div>
            ))}
            <p className="pt-1 text-[11px] text-slate-500">{t('preview.compliance.outstandingFoot')}</p>
          </div>
        </WidgetFrame>
      )}
    </div>
  );
}
