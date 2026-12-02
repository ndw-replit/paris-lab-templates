import { CalendarDays, Database, Mail, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { PEOPLE, type IntegrationId } from '@/data/seed';
import { PERMISSION_ACTIONS, PERMISSION_MATRIX, ROLE_IDS, check, type Scope } from '@/domain/permissions';
import { useWorkspace } from '@/store/workspace';
import { useI18n } from '@/i18n/language';
import { useQueryParams } from '@/lib/use-query-params';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GuardedButton, IntegrationBadge, PageHeader, PersonAvatar, useDocumentTitle } from '@/components/kit';

const ICONS: Record<IntegrationId, ReactNode> = {
  gmail: <Mail className="h-5 w-5" />,
  m365: <CalendarDays className="h-5 w-5" />,
  sap: <Database className="h-5 w-5" />,
  replit_ai: <Sparkles className="h-5 w-5" />,
};

export default function AdminPage() {
  const { t } = useI18n();
  const [params, setParams] = useQueryParams();
  const tab = params.get('tab') === 'roles' ? 'roles' : 'integrations';
  useDocumentTitle(t('nav.admin'));
  return (
    <div>
      <PageHeader eyebrow={t('admin.eyebrow')} title={t('admin.title')} description={t('admin.description')} />
      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v === 'integrations' ? null : v })}>
        <TabsList className="h-10 gap-1 rounded-lg border border-border bg-card p-1">
          <TabsTrigger value="integrations" className="h-8 px-3 text-[13px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground" data-testid="tab-integrations">{t('admin.tab.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" className="h-8 px-3 text-[13px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground" data-testid="tab-roles">{t('admin.tab.roles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="mt-4"><Integrations /></TabsContent>
        <TabsContent value="roles" className="mt-4"><Roles /></TabsContent>
      </Tabs>
    </div>
  );
}

function Integrations() {
  const { state, person, refreshing, actions } = useWorkspace();
  const { t, fmt } = useI18n();
  const res = check(person, 'refresh_integration');
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {state.integrations.map((i, idx) => {
        const busy = refreshing.includes(i.id);
        return (
          <section key={i.id} className="card-surface flex flex-col p-4 rise" style={{ animationDelay: `${idx * 60}ms` }} data-testid={`card-integration-${i.id}`}>
            <div className="flex items-start gap-3">
              <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', i.status === 'warning' ? 'bg-accent/30 text-gold-ink' : 'bg-primary text-primary-foreground')}>{ICONS[i.id]}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-semibold text-primary">{i.name}</h3>
                  <IntegrationBadge status={i.status} />
                </div>
                <div className="text-[12.5px] text-muted-foreground">{t(i.purposeKey)}</div>
              </div>
              <GuardedButton
                result={res}
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={async () => {
                  await actions.refreshIntegration(i.id);
                  toast({ title: t('toast.refreshed.title', { name: i.name }), description: t('toast.refreshed.body') });
                }}
                data-testid={`button-refresh-${i.id}`}
              >
                <RefreshCw className={cn(busy && 'animate-spin')} />
                {busy ? t('admin.refreshing') : t('admin.refresh')}
              </GuardedButton>
            </div>
            <div className={cn('mt-3 min-h-[34px] rounded-md px-3 py-2 text-[12px]', i.status === 'warning' ? 'bg-accent/15 text-gold-ink' : 'bg-muted/50 text-foreground/75')} data-testid={`text-integration-detail-${i.id}`}>
              {i.detailKey && !busy ? t(i.detailKey) : busy ? t('admin.syncInProgress') : t('admin.healthy')}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-border/70 pt-3 text-[12px]">
              <div>
                <dt className="text-muted-foreground">{t('admin.lastSync')}</dt>
                <dd className="font-medium tabular" data-testid={`text-last-sync-${i.id}`}>{fmt.dateTime(i.lastSyncAt)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{t('admin.records')}</dt>
                <dd className="font-medium tabular">{fmt.num(i.recordsSynced)}</dd>
              </div>
            </dl>
          </section>
        );
      })}
      <p className="text-[11.5px] text-muted-foreground lg:col-span-2">{t('admin.integrationsNote')}</p>
    </div>
  );
}

const SCOPE_STYLE: Record<Scope, string> = {
  all: 'bg-success/10 text-success',
  lyon: 'bg-accent/25 text-gold-ink',
  none: 'text-muted-foreground/70',
};

function Roles() {
  const { person } = useWorkspace();
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {PEOPLE.map((p, i) => (
          <div key={p.id} className={cn('card-surface p-3.5 rise', p.id === person.id && 'ring-2 ring-accent')} style={{ animationDelay: `${i * 50}ms` }} data-testid={`card-person-${p.id}`}>
            <div className="flex items-center gap-2.5">
              <PersonAvatar person={p} size="md" />
              <div className="min-w-0">
                <div className="text-[13px] font-semibold">{p.name}</div>
                <div className="truncate text-[11.5px] text-muted-foreground">{p.email}</div>
              </div>
            </div>
            <div className="mt-2.5 text-[12px] font-medium text-primary">{t(`role.${p.roleId}`)}</div>
            <div className="text-[11.5px] text-muted-foreground">
              {t('header.actsOn')}: {p.actionSites.length === 4 ? t('scope.all') : p.actionSites.length === 0 ? t('scope.readOnly') : p.actionSites.join(', ')}
            </div>
            {p.id === person.id && <div className="mt-2 inline-block rounded bg-accent/30 px-1.5 py-0.5 text-[10.5px] font-semibold text-gold-ink">{t('admin.you')}</div>}
          </div>
        ))}
      </div>
      <section className="card-surface rise" style={{ animationDelay: '200ms' }}>
        <div className="flex items-center gap-2 border-b border-border/70 px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-foreground/70">
          <ShieldCheck className="h-4 w-4" />
          {t('admin.matrix')}
        </div>
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full min-w-[860px] text-[12.5px]">
            <thead className="border-b border-border/70 bg-muted/40 text-left">
              <tr>
                <th className="px-4 py-2 text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">{t('col.action')}</th>
                {ROLE_IDS.map((r) => {
                  const p = PEOPLE.find((x) => x.roleId === r);
                  return (
                    <th key={r} className={cn('px-3 py-2 align-bottom font-medium', p?.id === person.id && 'bg-accent/15')}>
                      <div className="text-[12px] text-foreground">{t(`role.${r}`)}</div>
                      <div className="text-[11px] font-normal text-muted-foreground">{p?.name}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_ACTIONS.map((a) => (
                <tr key={a} className="border-b border-border/50 last:border-0 hover:bg-muted/30" data-testid={`row-perm-${a}`}>
                  <td className="px-4 py-2 font-medium">{t(`perm.action.${a}`)}</td>
                  {ROLE_IDS.map((r) => {
                    const s = PERMISSION_MATRIX[a][r];
                    const p = PEOPLE.find((x) => x.roleId === r);
                    return (
                      <td key={r} className={cn('px-3 py-2', p?.id === person.id && 'bg-accent/[0.08]')}>
                        <span className={cn('inline-block rounded px-1.5 py-0.5 text-[11.5px] font-medium', SCOPE_STYLE[s])}>{t(`scope.${s}`)}</span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-border/70 px-4 py-2.5 text-[11.5px] text-muted-foreground">{t('admin.matrixNote')}</p>
      </section>
    </div>
  );
}
