import { useState } from 'react';
import { Check, Minus, RefreshCw, UserRound } from 'lucide-react';
import { SiXero, SiGmail, SiReplit } from 'react-icons/si';
import { FaMicrosoft } from 'react-icons/fa';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Guarded, IntegrationBadge, PageHeader } from '@/components/kit';
import type { Integration } from '@/data/seed';
import { fmtDateTime } from '@/i18n/format';
import type { TKey } from '@/i18n/translations';
import { can, MATRIX, MATRIX_ACTIONS, MATRIX_ROLES } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { useStore } from '@/state/store';

const ICON = { xero: SiXero, gmail: SiGmail, m365: FaMicrosoft, replit_ai: SiReplit } as const;

export default function AdminPage() {
  const { t } = useStore();
  return (
    <div>
      <PageHeader eyebrow={t('admin.eyebrow')} title={t('admin.title')} sub={t('admin.sub')} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4 h-8 bg-muted">
          <TabsTrigger value="integrations" className="text-xs" data-testid="tab-integrations">{t('admin.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" className="text-xs" data-testid="tab-roles">{t('admin.roles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations"><Integrations /></TabsContent>
        <TabsContent value="roles"><Matrix /></TabsContent>
      </Tabs>
    </div>
  );
}

function Integrations() {
  const { state, t, lang, me, actions } = useStore();
  const [spinning, setSpinning] = useState<Record<string, boolean>>({});
  const records: Record<Integration['id'], number> = {
    xero: state.tasks.length,
    gmail: state.comms.filter((c) => c.type === 'reminder').length,
    m365: state.evidence.length,
    replit_ai: state.audit.filter((a) => a.action === 'ai_draft').length,
  };
  const refresh = (i: Integration) => {
    setSpinning((s) => ({ ...s, [i.id]: true }));
    setTimeout(() => {
      actions.refreshIntegration(i.id);
      setSpinning((s) => ({ ...s, [i.id]: false }));
      toast.success(t('toast.refreshed', { name: i.name }));
    }, 2000);
  };
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {state.integrations.map((i, idx) => {
        const Icon = ICON[i.id];
        const busy = !!spinning[i.id];
        return (
          <div key={i.id} className="rise rounded-lg border bg-card p-4 shadow-sm" style={{ animationDelay: `${idx * 60}ms` }} data-testid={`card-integration-${i.id}`}>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md border bg-background text-primary"><Icon className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[14px] font-semibold text-primary">{i.name}</p>
                  {busy ? <IntegrationBadge status="syncing" /> : <IntegrationBadge status={i.status} />}
                </div>
                <p className="text-[12px] text-muted-foreground">{t(`intdesc.${i.id}` as TKey)}</p>
              </div>
            </div>
            {i.status === 'warning' && !busy && <p className="mt-3 rounded-md border border-st-blocked/30 bg-st-blocked/5 px-2.5 py-1.5 text-[11px] text-st-blocked">{t(`intwarn.${i.id}` as TKey)}</p>}
            <dl className="mt-3 grid grid-cols-2 gap-3 border-t pt-3 text-[12px]">
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{t('int.lastSync')}</dt>
                <dd className="mt-0.5 font-mono">{fmtDateTime(i.lastSync, lang)}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{t(`intrec.${i.id}` as TKey)}</dt>
                <dd className="mt-0.5 font-mono" data-testid={`text-records-${i.id}`}>{records[i.id]}</dd>
              </div>
            </dl>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">{t('int.simulated')}</span>
              <Guarded check={can(me, 'integration.refresh')} size="sm" variant="outline" className="h-7 gap-1.5 text-[12px]" disabled={busy} onClick={() => refresh(i)} data-testid={`button-refresh-${i.id}`}>
                <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} /> {busy ? t('int.refreshing') : t('int.refresh')}
              </Guarded>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Matrix() {
  const { t, me } = useStore();
  return (
    <div className="overflow-x-auto rounded-lg border bg-card shadow-sm rise">
      <table className="w-full min-w-[760px] text-[12.5px]">
        <thead className="border-b bg-muted/50">
          <tr>
            <th className="px-4 py-2.5 text-left text-[11px] uppercase tracking-wide text-muted-foreground">{t('perm.action')}</th>
            {MATRIX_ROLES.map((r) => (
              <th key={r} className={cn('px-3 py-2.5 text-center text-[11px] font-semibold', me.role === r ? 'bg-accent/25 text-primary' : 'text-muted-foreground')}>
                <span className="flex items-center justify-center gap-1">{me.role === r && <UserRound className="h-3 w-3" />}{t(`role.${r}` as TKey)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {MATRIX_ACTIONS.map((a) => (
            <tr key={a} className="hover:bg-muted/30">
              <td className="px-4 py-2">
                <p className="font-medium">{t(`perm.${a}` as TKey)}</p>
              </td>
              {MATRIX_ROLES.map((r) => {
                const lv = MATRIX[a][r];
                return (
                  <td key={r} className={cn('px-3 py-2 text-center', me.role === r && 'bg-accent/10')}>
                    {lv === 'yes' ? (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-st-done/15 text-st-done"><Check className="h-3 w-3" /></span>
                    ) : lv === 'own' ? (
                      <span className="rounded-full bg-st-progress/10 px-2 py-0.5 text-[10px] font-medium text-st-progress">{t('perm.own')}</span>
                    ) : (
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted text-muted-foreground/60"><Minus className="h-3 w-3" /></span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t px-4 py-2.5 text-[11px] text-muted-foreground">{t('perm.footer')}</p>
    </div>
  );
}
