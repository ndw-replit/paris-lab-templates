import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, BookOpenCheck, CalendarDays, Check, Minus, RefreshCw, Sparkles, Wrench, Scale } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { people, type Integration, type IntegrationId } from '@/data/seed';
import { checkPermission, PERMISSION_ACTIONS, permissionMatrix, ROLE_ORDER, type PermissionScope } from '@/lib/domain';
import { useT } from '@/i18n/use-t';
import { useWorkspace } from '@/state/workspace';
import { Avatar, GuardedButton, IntegrationBadge, PageHeader, Pill } from '@/components/kit';
import { brand } from '@/config/brand';
import { cn } from '@/lib/utils';

const ICONS: Record<IntegrationId, typeof Wrench> = { workday: BookOpenCheck, m365: CalendarDays, sap: Wrench, replit_ai: Sparkles };

export default function AdminPage() {
  const { t } = useT();
  return (
    <div>
      <PageHeader eyebrow={brand.companyName} title={t('admin.title')} description={t('admin.subtitle')} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4">
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t('admin.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t('admin.roles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations"><Integrations /></TabsContent>
        <TabsContent value="roles"><Roles /></TabsContent>
      </Tabs>
    </div>
  );
}

function Integrations() {
  const { t } = useT();
  const { state } = useWorkspace();
  return (
    <>
      <p className="text-xs text-muted-foreground mb-3">{t('admin.refreshNote')}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.integrations.map((i, idx) => <IntegrationCard key={i.id} integ={i} idx={idx} />)}
      </div>
    </>
  );
}

function IntegrationCard({ integ, idx }: { integ: Integration; idx: number }) {
  const { t, fmtDateTime, fmtNum } = useT();
  const ws = useWorkspace();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const original = useRef(integ.status);
  const Icon = ICONS[integ.id];
  const check = checkPermission(ws.person, 'refresh_integration');

  const refresh = () => {
    if (busy) return;
    original.current = integ.status === 'syncing' ? (integ.id === 'sap' ? 'warning' : 'connected') : integ.status;
    setBusy(true);
    ws.startRefresh(integ.id);
    window.setTimeout(() => {
      ws.finishRefresh(integ.id, original.current);
      setBusy(false);
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      toast({ title: t('admin.refreshed', { name: integ.name }), description: t('admin.refreshedBody', { time }) });
    }, 2000);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
      className={cn('rounded-xl border bg-card p-5 relative overflow-hidden', integ.status === 'warning' && 'border-[hsl(var(--warn)/0.4)]')} data-testid={`card-integration-${integ.id}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid place-items-center size-10 rounded-lg bg-[hsl(var(--primary-soft))] text-primary"><Icon className="size-5" /></div>
          <div>
            <div className="font-semibold">{integ.name}</div>
            <div className="text-xs text-muted-foreground">{t(`integration.purpose.${integ.purposeKey}`)}</div>
          </div>
        </div>
        <IntegrationBadge status={integ.status} />
      </div>
      {integ.warningKey && (
        <div className="mt-4 rounded-lg bg-[hsl(var(--warn)/0.08)] border border-[hsl(var(--warn)/0.3)] px-3 py-2 text-xs flex items-center gap-2 text-[hsl(var(--warn))] font-medium" data-testid={`warning-${integ.id}`}>
          <AlertTriangle className="size-3.5" />{t('integration.warning.sap_unmatched')}
        </div>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div><dt className="text-muted-foreground">{t('admin.lastSync')}</dt><dd className="font-medium tnum mt-0.5" data-testid={`text-lastsync-${integ.id}`}>{fmtDateTime(integ.lastSync)}</dd></div>
        <div><dt className="text-muted-foreground">{t('admin.records')}</dt><dd className="font-medium tnum mt-0.5" data-testid={`text-records-${integ.id}`}>{fmtNum(integ.recordsSynced)}</dd></div>
      </dl>
      <div className="mt-4 flex justify-end">
        <GuardedButton check={check} size="sm" variant="outline" onClick={refresh} disabled={busy} data-testid={`button-refresh-${integ.id}`}>
          <RefreshCw className={cn(busy && 'animate-spin')} />{busy ? t('admin.refreshing') : t('admin.refresh')}
        </GuardedButton>
      </div>
    </motion.div>
  );
}

function ScopeCell({ scope }: { scope: PermissionScope }) {
  const { t } = useT();
  if (scope === 'all') return <Pill tone="ok"><Check className="size-3" />{t('scope.all')}</Pill>;
  if (scope === 'operational') return <Pill tone="gold">{t('scope.operational')}</Pill>;
  return <Pill tone="muted"><Minus className="size-3" />{t('scope.none')}</Pill>;
}

function Roles() {
  const { t } = useT();
  const { person } = useWorkspace();
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {ROLE_ORDER.map((r) => {
          const p = people.find((x) => x.role === r)!;
          return (
            <div key={r} className={cn('rounded-xl border bg-card p-4', person.role === r && 'border-primary ring-1 ring-primary')} data-testid={`card-role-${r}`}>
              <div className="flex items-center gap-2.5">
                <Avatar initials={p.initials} />
                <div><div className="text-[13px] font-semibold">{t(`role.${r}`)}</div><div className="text-[11.5px] text-muted-foreground">{p.name}</div></div>
              </div>
              <p className="text-xs text-muted-foreground mt-2.5 leading-relaxed">{t(`roleDesc.${r}`)}</p>
            </div>
          );
        })}
      </div>
      <div className="rounded-xl border border-[hsl(var(--warn)/0.35)] bg-[hsl(var(--warn)/0.07)] px-4 py-3 text-xs flex items-center gap-2"><Scale className="size-4 text-[hsl(var(--warn))]" />{t('admin.sodNote')}</div>
      <div className="rounded-xl border bg-card overflow-x-auto scrollbar-thin">
        <table className="w-full text-[12.5px] min-w-[860px]" data-testid="table-permissions">
          <thead className="bg-secondary/60 text-[11.5px] text-muted-foreground border-b">
            <tr>
              <th className="px-4 py-2.5 text-left font-medium">{t('admin.permission')}</th>
              {ROLE_ORDER.map((r) => <th key={r} className={cn('px-3 py-2.5 text-left font-medium', person.role === r && 'text-primary')}>{t(`role.${r}`)}</th>)}
            </tr>
          </thead>
          <tbody>
            {PERMISSION_ACTIONS.map((a) => (
              <tr key={a} className="border-b last:border-0 hover:bg-secondary/30">
                <td className="px-4 py-2 font-medium">{t(`perm.${a}`)}</td>
                {ROLE_ORDER.map((r) => <td key={r} className={cn('px-3 py-2', person.role === r && 'bg-[hsl(var(--primary-soft)/0.5)]')}><ScopeCell scope={permissionMatrix[r][a]} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
