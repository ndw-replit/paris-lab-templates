import { Gauge, Wrench } from 'lucide-react';
import { useI18n } from '@/i18n';
import { WidgetFrame, type ScreenProps } from './widget-frame';

const TARGET = 99.5;
const CURRENT = 99.2;
const HOURS = 720;

export function HvacScreen({ accent, visible, active }: ScreenProps) {
  const { t, fmtNumber } = useI18n();
  const gap = TARGET - CURRENT;
  const pos = (v: number) => `${((v - 98.5) / 1.5) * 100}%`;
  const downtime = ((100 - CURRENT) / 100) * HOURS;
  const allowed = ((100 - TARGET) / 100) * HOURS;
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.3fr_1fr]">
      {visible.uptimeTarget && (
        <WidgetFrame id="uptimeTarget" title={t('widget.hvac.uptimeTarget')} accent={accent} active={active}>
          <div className="flex items-end gap-6">
            <div>
              <div className="text-[11px] text-slate-500">{t('preview.hvac.current')}</div>
              <div className="text-[34px] font-semibold leading-none tabular-nums text-slate-900" data-testid="text-hvac-current">{fmtNumber(CURRENT, 1)}%</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">{t('preview.hvac.target')}</div>
              <div className="text-[20px] font-semibold leading-none tabular-nums text-slate-500" data-testid="text-hvac-target">{fmtNumber(TARGET, 1)}%</div>
            </div>
            <Gauge className="ml-auto h-6 w-6" style={{ color: accent }} />
          </div>
          <div className="relative mt-5 h-3 rounded-full bg-slate-100">
            <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: pos(CURRENT), background: accent }} />
            <div className="absolute -top-1.5 h-6 w-[2px] bg-slate-800" style={{ left: pos(TARGET) }} />
            <div className="absolute -top-5 -translate-x-1/2 text-[10px] font-semibold text-slate-700" style={{ left: pos(TARGET) }}>{t('preview.hvac.targetShort')}</div>
          </div>
          <div className="mt-1 flex justify-between text-[10px] tabular-nums text-slate-400">
            <span>{fmtNumber(98.5, 1)}%</span><span>{fmtNumber(99, 1)}%</span><span>{fmtNumber(99.5, 1)}%</span><span>100%</span>
          </div>
        </WidgetFrame>
      )}
      {visible.gapToTarget && (
        <WidgetFrame id="gapToTarget" title={t('widget.hvac.gapToTarget')} accent={accent} active={active}>
          <div className="text-[30px] font-semibold leading-none tabular-nums text-amber-700" data-testid="text-hvac-gap">-{fmtNumber(gap, 1)} {t('preview.hvac.pts')}</div>
          <p className="mt-1 text-[11.5px] text-slate-500">{t('preview.hvac.gapSub')}</p>
          <div className="mt-3 space-y-1.5 text-[11.5px]">
            <div className="flex justify-between"><span className="text-slate-500">{t('preview.hvac.downtime')}</span><span className="font-semibold tabular-nums text-slate-800">{fmtNumber(downtime, 1)} h</span></div>
            <div className="flex justify-between"><span className="text-slate-500">{t('preview.hvac.allowed')}</span><span className="font-semibold tabular-nums text-slate-800">{fmtNumber(allowed, 1)} h</span></div>
            <div className="flex justify-between border-t border-slate-100 pt-1.5"><span className="text-slate-500">{t('preview.hvac.toRecover')}</span><span className="font-semibold tabular-nums" style={{ color: accent }}>{fmtNumber(downtime - allowed, 1)} h</span></div>
          </div>
        </WidgetFrame>
      )}
      {visible.maintenanceActions && (
        <WidgetFrame id="maintenanceActions" title={t('widget.hvac.maintenanceActions')} accent={accent} active={active} className="md:col-span-2">
          <div className="grid gap-2 md:grid-cols-3">
            {([1, 2, 3] as const).map((n) => (
              <div key={n} className="rounded-md border border-slate-200 p-2.5">
                <div className="flex items-center gap-2">
                  <Wrench className="h-3.5 w-3.5" style={{ color: accent }} />
                  <span className="text-[12px] font-semibold text-slate-800">{t(`preview.hvac.action${n}`)}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10.5px]">
                  <span className="text-slate-500">{t(`preview.hvac.action${n}Sub`)}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">{t(n === 1 ? 'preview.hvac.inProgress' : 'preview.hvac.planned')}</span>
                </div>
              </div>
            ))}
          </div>
        </WidgetFrame>
      )}
    </div>
  );
}
