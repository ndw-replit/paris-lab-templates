import { useState } from 'react';
import { Building2, CircleDot, Send } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import { WidgetFrame, type ScreenProps } from './widget-frame';

type Tenant = 'A' | 'B';
const STAGES = ['reported', 'assigned', 'inProgress', 'resolved'] as const;

export function RepairScreen({ accent, visible, active }: ScreenProps) {
  const { t } = useI18n();
  const [tenant, setTenant] = useState<Tenant>('A');
  const [category, setCategory] = useState<'hvac' | 'access' | 'lighting'>('hvac');
  const [desc, setDesc] = useState('');
  const [sent, setSent] = useState(false);
  const tenantLabel = (x: Tenant) => t(x === 'A' ? 'preview.repair.tenantA' : 'preview.repair.tenantB');
  const repair =
    tenant === 'A'
      ? { ref: 'RP-1042', title: t('preview.repair.repairA'), location: t('preview.repair.locationA') }
      : { ref: 'RP-1057', title: t('preview.repair.repairB'), location: t('preview.repair.locationB') };

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1.2fr]">
      {visible.tenantSelector && (
        <WidgetFrame id="tenantSelector" title={t('widget.repair.tenantSelector')} accent={accent} active={active} className="md:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            {(['A', 'B'] as Tenant[]).map((x) => (
              <button
                key={x}
                type="button"
                data-testid={`button-tenant-${x}`}
                onClick={() => { setTenant(x); setSent(false); }}
                className={cn('flex items-center gap-2 rounded-md border px-3 py-1.5 text-[12.5px] font-medium transition-all', tenant === x ? 'text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300')}
                style={tenant === x ? { background: accent, borderColor: accent } : undefined}
              >
                <Building2 className="h-3.5 w-3.5" />
                {tenantLabel(x)}
              </button>
            ))}
            <span className="ml-auto text-[11px] text-slate-500">{t('preview.repair.scoped', { tenant: tenantLabel(tenant) })}</span>
          </div>
        </WidgetFrame>
      )}
      {visible.reportRepair && (
        <WidgetFrame id="reportRepair" title={t('widget.repair.reportRepair')} accent={accent} active={active}>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
              setDesc('');
            }}
          >
            <div className="text-[11px] text-slate-500">{t('preview.repair.reportingAs', { tenant: tenantLabel(tenant) })}</div>
            <div className="flex gap-1.5">
              {(['hvac', 'access', 'lighting'] as const).map((c) => (
                <button key={c} type="button" onClick={() => setCategory(c)} data-testid={`button-category-${c}`}
                  className={cn('flex-1 rounded border px-2 py-1 text-[11.5px]', category === c ? 'font-semibold text-slate-900' : 'border-slate-200 text-slate-600')}
                  style={category === c ? { borderColor: accent, background: `${accent}14` } : undefined}
                >
                  {t(`preview.repair.cat.${c}`)}
                </button>
              ))}
            </div>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={2}
              data-testid="input-repair-description"
              placeholder={t('preview.repair.descHint')}
              className="w-full resize-none rounded border border-slate-200 bg-white px-2 py-1.5 text-[12px] text-slate-800 outline-none focus:border-slate-400"
            />
            <button type="submit" disabled={!desc.trim()} data-testid="button-report-repair" className="flex w-full items-center justify-center gap-1.5 rounded py-1.5 text-[12px] font-semibold text-white transition-opacity disabled:opacity-40" style={{ background: accent }}>
              <Send className="h-3.5 w-3.5" />
              {t('preview.repair.submit')}
            </button>
            {sent && <p className="rounded bg-emerald-50 px-2 py-1 text-[11px] text-emerald-800">{t('preview.repair.sent', { tenant: tenantLabel(tenant) })}</p>}
          </form>
        </WidgetFrame>
      )}
      {visible.statusTracker && (
        <WidgetFrame id="statusTracker" title={t('widget.repair.statusTracker')} accent={accent} active={active}
          aside={<span className="text-[11px] text-slate-500">{t('preview.repair.openCount', { n: 1 })}</span>}
        >
          <div className="rounded-md border border-slate-200 p-3" data-testid={`repair-${tenant}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10.5px] font-medium text-slate-400">{repair.ref} · {tenantLabel(tenant)}</div>
                <div className="text-[13px] font-semibold text-slate-800">{repair.title}</div>
                <div className="text-[11.5px] text-slate-500">{repair.location}</div>
              </div>
              <span className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold" style={{ background: `${accent}1f`, color: accent }}>
                <CircleDot className="h-3 w-3" />{t('preview.repair.open')}
              </span>
            </div>
            <ol className="mt-3 grid grid-cols-4 gap-1">
              {STAGES.map((s, i) => (
                <li key={s} className="text-center">
                  <div className="h-1.5 rounded-full" style={{ background: i === 0 ? accent : '#e2e8f0' }} />
                  <div className={cn('mt-1 text-[10px]', i === 0 ? 'font-semibold text-slate-800' : 'text-slate-400')}>{t(`preview.repair.stage.${s}`)}</div>
                </li>
              ))}
            </ol>
          </div>
        </WidgetFrame>
      )}
    </div>
  );
}
