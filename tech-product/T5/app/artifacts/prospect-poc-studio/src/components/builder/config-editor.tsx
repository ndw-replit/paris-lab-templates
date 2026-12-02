import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Guard } from '@/components/common/guard';
import { ACCENT_SWATCHES, MODULE_WIDGETS } from '@/data/modules';
import type { Configuration } from '@/data/types';
import { useI18n, type TKey } from '@/i18n';
import { updateWorkingConfig } from '@/store/actions';
import { cn } from '@/lib/utils';
import { useBlurAudit } from './use-blur-audit';

export function ConfigEditor({ prospectId, config, allowed, reason }: { prospectId: string; config: Configuration; allowed: boolean; reason: string }) {
  const { t, configTitle } = useI18n();
  const titleAudit = useBlurAudit(prospectId, 'title');
  const [hex, setHex] = useState(config.accent);
  useEffect(() => setHex(config.accent), [config.accent]);
  const widgets = MODULE_WIDGETS[config.moduleId] as readonly string[];

  const setAccent = (accent: string) => {
    if (accent.toLowerCase() === config.accent.toLowerCase()) return;
    updateWorkingConfig(prospectId, { ...config, accent }, { field: 'accent', before: config.accent, after: accent, kind: 'text' });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-[11.5px] text-muted-foreground">{t('builder.configTitle')}</Label>
        <Guard blocked={!allowed} reason={reason}>
          <div className="w-full">
            <Input
              value={configTitle(config)}
              disabled={!allowed}
              data-testid="input-config-title"
              className="h-8 bg-card text-[12.5px]"
              onFocus={(e) => titleAudit.onFocus(e.target.value)}
              onBlur={(e) => titleAudit.onBlur(e.target.value)}
              onChange={(e) => updateWorkingConfig(prospectId, { ...config, title: e.target.value, titleKey: undefined })}
            />
          </div>
        </Guard>
      </div>
      <div className="space-y-1.5">
        <Label className="text-[11.5px] text-muted-foreground">{t('builder.accent')}</Label>
        <Guard blocked={!allowed} reason={reason}>
          <div className="flex w-full flex-wrap items-center gap-1.5">
            {ACCENT_SWATCHES.map((c) => {
              const on = c.toLowerCase() === config.accent.toLowerCase();
              return (
                <button key={c} type="button" disabled={!allowed} onClick={() => setAccent(c)} data-testid={`swatch-${c.slice(1)}`} aria-label={c}
                  className={cn('flex h-6 w-6 items-center justify-center rounded-full transition-transform hover:scale-110 disabled:hover:scale-100', on && 'ring-2 ring-offset-2 ring-offset-card')}
                  style={{ background: c, ['--tw-ring-color' as string]: c }}
                >
                  {on && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
                </button>
              );
            })}
            <Input
              value={hex}
              disabled={!allowed}
              data-testid="input-accent-hex"
              onChange={(e) => {
                const v = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`;
                setHex(v);
                if (/^#[0-9a-fA-F]{6}$/.test(v)) setAccent(v.toUpperCase());
              }}
              className="ml-1 h-7 w-[92px] bg-card font-mono text-[11.5px] uppercase"
            />
          </div>
        </Guard>
      </div>
      <div className="space-y-1.5">
        <Label className="text-[11.5px] text-muted-foreground">{t('builder.widgets')}</Label>
        <div className="divide-y divide-border/70 rounded-lg border border-border bg-card">
          {widgets.map((w) => (
            <div key={w} className="flex items-center justify-between px-3 py-2">
              <span className="text-[12.5px]">{t(`widget.${config.moduleId}.${w}` as TKey)}</span>
              <Guard blocked={!allowed} reason={reason}>
                <Switch
                  checked={!!config.widgets[w]}
                  disabled={!allowed}
                  data-testid={`toggle-widget-${w}`}
                  onCheckedChange={(on) =>
                    updateWorkingConfig(prospectId, { ...config, widgets: { ...config.widgets, [w]: on } }, {
                      field: 'widgets',
                      before: `${t(`widget.${config.moduleId}.${w}` as TKey)}: ${config.widgets[w] ? t('common.visible') : t('common.hidden')}`,
                      after: `${t(`widget.${config.moduleId}.${w}` as TKey)}: ${on ? t('common.visible') : t('common.hidden')}`,
                      kind: 'text',
                    })
                  }
                />
              </Guard>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
