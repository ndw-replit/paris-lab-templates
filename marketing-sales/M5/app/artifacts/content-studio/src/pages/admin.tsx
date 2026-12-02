import { useState, type ReactElement } from "react";
import { motion } from 'framer-motion';
import { AlertTriangle, Check, CheckCircle2, Minus, RefreshCw } from 'lucide-react';
import { SiGoogleanalytics, SiGooglesearchconsole, SiHubspot, SiReplit } from 'react-icons/si';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader, Panel } from '@/components/app/page-header';
import { GatedButton } from '@/components/app/gated-button';
import { useToast } from '@/hooks/use-toast';
import { useI18n, type TKey } from '@/i18n/use-i18n';
import { can, PERMISSION_MATRIX, PERMISSIONS, ROLES } from '@/lib/permissions';
import type { Integration, IntegrationId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';

const Ms365 = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className}><rect x="2" y="2" width="9.5" height="9.5" fill="#F25022" /><rect x="12.5" y="2" width="9.5" height="9.5" fill="#7FBA00" /><rect x="2" y="12.5" width="9.5" height="9.5" fill="#00A4EF" /><rect x="12.5" y="12.5" width="9.5" height="9.5" fill="#FFB900" /></svg>
);
const icons: Record<IntegrationId, (p: { className?: string }) => ReactElement> = {
  hubspot: (p) => <SiHubspot {...p} color="#FF7A59" />,
  ga: (p) => <SiGoogleanalytics {...p} color="#E37400" />,
  gsc: (p) => <SiGooglesearchconsole {...p} color="#458CF5" />,
  m365: Ms365,
  replit_ai: (p) => <SiReplit {...p} color="#F26207" />,
};

export default function AdminPage() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t('ad.title')} subtitle={t('ad.subtitle')} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t('ad.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t('ad.roles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations"><Integrations /></TabsContent>
        <TabsContent value="roles"><Matrix /></TabsContent>
      </Tabs>
    </>
  );
}

function Integrations() {
  const { data } = useWorkspace();
  return <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{data.integrations.map((g, k) => <IntegrationCard key={g.id} g={g} idx={k} />)}</div>;
}

function IntegrationCard({ g, idx }: { g: Integration; idx: number }) {
  const ws = useWorkspace();
  const i = useI18n();
  const { t } = i;
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const Icon = icons[g.id];
  const status = busy ? 'syncing' : g.status;
  const refresh = () => {
    setBusy(true);
    setTimeout(() => { ws.refreshIntegration(g.id); setBusy(false); toast({ title: t('toast.integ', { name: g.name }) }); }, 2000);
  };
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}
      className="flex flex-col rounded-lg border bg-card p-4 transition hover:shadow-[0_6px_18px_-12px_hsl(213_50%_20%/0.4)]" data-testid={`card-integration-${g.id}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-md border bg-background"><Icon className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold">{g.name}</p>
          <p className="text-xs text-muted-foreground">{t(`integ.${g.id}` as TKey)}</p>
        </div>
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium',
          status === 'connected' && 'bg-[hsl(158_40%_93%)] text-[hsl(var(--success))]',
          status === 'syncing' && 'bg-[hsl(var(--primary-soft))] text-primary',
          status === 'warning' && 'bg-[hsl(var(--accent-soft))] text-[hsl(32_70%_30%)]')} data-testid={`status-integration-${g.id}`}>
          {status === 'connected' && <CheckCircle2 className="h-3 w-3" />}
          {status === 'syncing' && <RefreshCw className="h-3 w-3 animate-spin" />}
          {status === 'warning' && <AlertTriangle className="h-3 w-3" />}
          {t(`integStatus.${status}`)}
        </span>
      </div>
      {g.id === 'gsc' && <p className="mt-3 flex items-start gap-1.5 rounded-md bg-[hsl(var(--accent-soft))]/60 px-2.5 py-1.5 text-[11.5px] text-[hsl(32_70%_28%)]"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />{t('integ.gscWarning')}</p>}
      <dl className="mt-3 grid grid-cols-2 gap-2 border-t pt-3 text-xs">
        <div><dt className="text-muted-foreground">{t('integ.lastSync')}</dt><dd className="mt-0.5 font-medium tnum" data-testid={`text-last-sync-${g.id}`}>{i.dateTime(g.lastSync)}</dd></div>
        <div><dt className="text-muted-foreground">{t('integ.records')}</dt><dd className="mt-0.5 font-medium tnum" data-testid={`text-records-${g.id}`}>{i.num(g.records)} <span className="font-normal text-muted-foreground">{t(`integ.unit.${g.id}` as TKey, { n: g.records })}</span></dd></div>
      </dl>
      <div className="mt-auto flex justify-end pt-3">
        <GatedButton check={can(ws.person, 'refresh_integrations')} size="sm" variant="outline" disabled={busy} onClick={refresh} data-testid={`button-refresh-${g.id}`}>
          <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} />{busy ? t('integ.refreshing') : t('integ.refresh')}
        </GatedButton>
      </div>
    </motion.div>
  );
}

function Matrix() {
  const { person } = useWorkspace();
  const { t } = useI18n();
  return (
    <Panel title={t('ad.roles')} sub={t('ad.matrixNote')}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-[12.5px]" data-testid="table-permissions">
          <thead>
            <tr className="border-b text-[11.5px] text-muted-foreground">
              <th className="px-4 py-2.5 text-left font-medium">{t('ad.permission')}</th>
              {ROLES.map((r) => (
                <th key={r} className={cn('w-[150px] px-3 py-2.5 text-center font-medium', r === person.role && 'bg-[hsl(var(--accent-soft))] text-foreground')}>
                  {t(`role.${r}`)}{r === person.role && <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wider text-[hsl(32_70%_32%)]">{t('ad.you')}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERMISSIONS.map((p) => (
              <tr key={p} className="border-b last:border-0 hover:bg-muted/40">
                <td className="px-4 py-2.5">{t(`perm.${p}`)}</td>
                {ROLES.map((r) => {
                  const ok = PERMISSION_MATRIX[p].includes(r);
                  return (
                    <td key={r} className={cn('px-3 py-2.5 text-center', r === person.role && 'bg-[hsl(var(--accent-soft))]/60')}>
                      {ok ? <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-3 w-3" /></span> : <Minus className="mx-auto h-3.5 w-3.5 text-muted-foreground/40" />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
