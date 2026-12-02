import type { Configuration, ModuleId } from './types';

export const MODULE_IDS: ModuleId[] = ['energy', 'compliance', 'repair', 'maintenance', 'hvac'];

export const MODULE_WIDGETS = {
  energy: ['portfolioTotal', 'hotelComparison', 'savingOpportunity'],
  compliance: ['coverage', 'register', 'outstanding'],
  repair: ['tenantSelector', 'reportRepair', 'statusTracker'],
  maintenance: ['termFilter', 'weekdayWindows', 'bookWindow'],
  hvac: ['uptimeTarget', 'gapToTarget', 'maintenanceActions'],
} as const satisfies Record<ModuleId, readonly string[]>;

export type WidgetId = (typeof MODULE_WIDGETS)[ModuleId][number];

export const MODULE_ACCENTS: Record<ModuleId, string> = {
  energy: '#2A9D8F',
  compliance: '#457B9D',
  repair: '#E76F51',
  maintenance: '#6A8E4E',
  hvac: '#C9A227',
};

export const ACCENT_SWATCHES = ['#1D3557', '#457B9D', '#2A9D8F', '#6A8E4E', '#C9A227', '#E9C46A', '#E76F51', '#9C4A5E'];

export function buildTemplate(moduleId: ModuleId): Configuration {
  const widgets = MODULE_WIDGETS[moduleId] as readonly string[];
  return {
    moduleId,
    titleKey: `module.${moduleId}.defaultTitle`,
    accent: MODULE_ACCENTS[moduleId],
    widgets: Object.fromEntries(widgets.map((w) => [w, true])),
    steps: widgets.map((w, i) => ({
      id: `${moduleId}-step-${i + 1}`,
      titleKey: `step.${moduleId}.${(i + 1) as 1 | 2 | 3}.title`,
      calloutKey: `step.${moduleId}.${(i + 1) as 1 | 2 | 3}.callout`,
      target: w,
    })),
  };
}

export function cloneConfig(c: Configuration): Configuration {
  return JSON.parse(JSON.stringify(c)) as Configuration;
}
