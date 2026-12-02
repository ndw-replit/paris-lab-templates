import { TrendingDown, Zap } from 'lucide-react';
import { useI18n } from '@/i18n';
import { WidgetFrame, type ScreenProps } from './widget-frame';

const HOTELS = Array.from({ length: 12 }, (_, i) => ({ name: `Hotel ${String(i + 1).padStart(2, '0')}`, baseline: 10000, current: 9000 }));
const BASELINE = HOTELS.reduce((s, h) => s + h.baseline, 0);
const CURRENT = HOTELS.reduce((s, h) => s + h.current, 0);
const SAVED = BASELINE - CURRENT;
const PCT = (SAVED / BASELINE) * 100;

export function EnergyScreen({ accent, visible, active }: ScreenProps) {
  const { t, fmtNumber } = useI18n();
  const kwh = (n: number) => `${fmtNumber(n)} kWh`;
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr]">
      {visible.portfolioTotal && (
        <WidgetFrame id="portfolioTotal" title={t('widget.energy.portfolioTotal')} accent={accent} active={active}>
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-[11px] text-slate-500">{t('preview.energy.currentMonth')}</div>
              <div className="text-[28px] font-semibold leading-tight tracking-tight text-slate-900 tabular-nums" data-testid="text-energy-current">{kwh(CURRENT)}</div>
              <div className="mt-0.5 text-[11.5px] text-slate-500">
                {t('preview.energy.baseline')}: <span className="tabular-nums">{kwh(BASELINE)}</span>
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-semibold" style={{ background: `${accent}1f`, color: accent }}>
              <TrendingDown className="h-3.5 w-3.5" />-{fmtNumber(PCT, 0)}%
            </div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full" style={{ width: `${(CURRENT / BASELINE) * 100}%`, background: accent }} />
          </div>
          <div className="mt-1 flex justify-between text-[10.5px] text-slate-400">
            <span>{t('preview.energy.hotels', { n: 12 })}</span>
            <span>{t('preview.energy.vsBaseline')}</span>
          </div>
        </WidgetFrame>
      )}
      {visible.savingOpportunity && (
        <WidgetFrame id="savingOpportunity" title={t('widget.energy.savingOpportunity')} accent={accent} active={active}>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: `${accent}1f`, color: accent }}>
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[26px] font-semibold leading-tight tabular-nums text-slate-900" data-testid="text-energy-saved">{kwh(SAVED)}</div>
              <div className="text-[11.5px] text-slate-500">{t('preview.energy.savedLabel', { pct: fmtNumber(PCT, 0) })}</div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              [t('preview.energy.perHotel'), kwh(SAVED / 12)],
              [t('preview.energy.reduction'), `${fmtNumber(PCT, 0)}%`],
              [t('preview.energy.hotelsBelow'), '12 / 12'],
            ].map(([l, v]) => (
              <div key={l} className="rounded-md bg-slate-50 px-2 py-1.5">
                <div className="text-[13px] font-semibold tabular-nums text-slate-800">{v}</div>
                <div className="text-[10px] text-slate-500">{l}</div>
              </div>
            ))}
          </div>
        </WidgetFrame>
      )}
      {visible.hotelComparison && (
        <WidgetFrame
          id="hotelComparison"
          title={t('widget.energy.hotelComparison')}
          accent={accent}
          active={active}
          className="md:col-span-2"
          aside={
            <div className="flex items-center gap-3 text-[10.5px] text-slate-500">
              <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-sm bg-slate-300" />{t('preview.energy.baseline')}</span>
              <span className="flex items-center gap-1"><span className="h-2 w-3 rounded-sm" style={{ background: accent }} />{t('preview.energy.currentMonth')}</span>
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-x-6 gap-y-1 lg:grid-cols-2">
            {HOTELS.map((h) => (
              <div key={h.name} className="grid grid-cols-[64px_1fr_118px] items-center gap-2 py-0.5" data-testid={`row-hotel-${h.name}`}>
                <span className="text-[11.5px] font-medium text-slate-700">{h.name}</span>
                <div className="relative h-3.5">
                  <div className="absolute inset-y-0 left-0 rounded-sm bg-slate-200" style={{ width: '100%' }} />
                  <div className="absolute inset-y-[3px] left-0 rounded-sm" style={{ width: `${(h.current / h.baseline) * 100}%`, background: accent }} />
                </div>
                <span className="text-right text-[11px] tabular-nums text-slate-600">
                  {fmtNumber(h.current)} / {fmtNumber(h.baseline)}
                </span>
              </div>
            ))}
          </div>
        </WidgetFrame>
      )}
    </div>
  );
}
