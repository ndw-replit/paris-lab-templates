import { EyeOff } from 'lucide-react';
import { branding } from '@/config/branding';
import type { Configuration } from '@/data/types';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import { ComplianceScreen } from './compliance-screen';
import { EnergyScreen } from './energy-screen';
import { HvacScreen } from './hvac-screen';
import { MaintenanceScreen } from './maintenance-screen';
import { RepairScreen } from './repair-screen';

const SCREENS = {
  energy: EnergyScreen,
  compliance: ComplianceScreen,
  repair: RepairScreen,
  maintenance: MaintenanceScreen,
  hvac: HvacScreen,
};

export function ModuleScreen({ config, prospectName, active, className }: { config: Configuration; prospectName?: string; active?: string | null; className?: string }) {
  const { t, configTitle } = useI18n();
  const Screen = SCREENS[config.moduleId];
  const anyVisible = Object.values(config.widgets).some(Boolean);
  return (
    <div className={cn('overflow-hidden rounded-xl border border-slate-200 bg-[#f7f8fa] shadow-[0_24px_60px_-40px_rgba(15,23,42,0.6)]', className)} data-testid="module-screen">
      <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex h-6 w-6 items-center justify-center rounded text-[10px] font-bold text-white" style={{ background: config.accent }}>
          {branding.logoInitials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold text-slate-900" data-testid="text-screen-title">{configTitle(config) || t('preview.untitled')}</div>
          <div className="truncate text-[10.5px] text-slate-500">
            {prospectName ? `${prospectName} · ` : ''}
            {t(`module.${config.moduleId}.name`)}
          </div>
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          {(['overview', 'reports', 'settings'] as const).map((n, i) => (
            <span key={n} className={cn('rounded px-2 py-0.5 text-[11px]', i === 0 ? 'font-semibold text-slate-900' : 'text-slate-400')} style={i === 0 ? { boxShadow: `inset 0 -2px 0 ${config.accent}` } : undefined}>
              {t(`preview.nav.${n}`)}
            </span>
          ))}
        </div>
      </div>
      <div className="p-3.5">
        {anyVisible ? (
          <Screen accent={config.accent} visible={config.widgets} active={active} />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 py-14 text-center text-slate-500">
            <EyeOff className="h-5 w-5" />
            <div className="text-[13px] font-medium">{t('preview.noWidgets')}</div>
          </div>
        )}
        <p className="mt-3 text-[10.5px] italic text-slate-400" data-testid="text-scenario-caption">{t('preview.caption')}</p>
      </div>
    </div>
  );
}
