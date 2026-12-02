import { Fragment } from 'react';
import { Check, Minus, RefreshCw, ShieldAlert, CircleDot, AlertTriangle } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader, Panel } from '@/components/page-header';
import { GuardedButton } from '@/components/guarded-button';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import type { TranslationKey } from '@/i18n/translations';
import { useWorkspace } from '@/state/workspace';
import { useActionFeedback } from '@/hooks/use-action-feedback';
import { PERMISSION_GROUPS, PERMISSION_MATRIX, ROLES, type Grant } from '@/domain/permissions';
import type { IntegrationStatus } from '@/domain/types';

const STATUS_CLS: Record<IntegrationStatus, string> = {
  connected: 'bg-[hsl(var(--success-soft))] text-[hsl(var(--success))]',
  syncing: 'bg-primary/10 text-primary',
  warning: 'bg-accent/30 text-[hsl(var(--warn))]',
};

function GrantCell({ grant }: { grant: Grant }) {
  const { t } = useI18n();
  if (grant === 'full') return <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[hsl(var(--success))]"><Check className="h-3.5 w-3.5" />{t('grant.full')}</span>;
  if (grant === 'limited') return <span className="inline-flex items-center gap-1 rounded bg-accent/25 px-1.5 py-0.5 text-[11px] font-medium text-accent-foreground"><CircleDot className="h-3 w-3" />{t('grant.limited')}</span>;
  return <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground/70"><Minus className="h-3.5 w-3.5" />{t('grant.none')}</span>;
}

export default function Admin() {
  const { t, fmt } = useI18n();
  const { data, can, refreshIntegration, people, person } = useWorkspace();
  const feedback = useActionFeedback();

  return (
    <div>
      <PageHeader title={t('nav.admin')} subtitle={t('admin.subtitle')} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4 h-9">
          <TabsTrigger value="integrations" className="text-xs" data-testid="tab-integrations">{t('admin.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" className="text-xs" data-testid="tab-roles">{t('admin.roles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="mt-0">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {data.integrations.map((i, idx) => {
              const syncing = i.status === 'syncing';
              return (
                <div key={i.id} className={`rise rise-${idx + 1} rounded-lg border border-card-border bg-card p-4`} data-testid={`card-integration-${i.id}`}>
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary text-[13px] font-bold text-accent">{i.name.slice(0, 2).toUpperCase()}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-[14px] font-semibold">{i.name}</h3>
                        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold', STATUS_CLS[i.status])}>
                          <span className={cn('h-1.5 w-1.5 rounded-full bg-current', syncing && 'animate-pulse')} />
                          {t(`integration.status.${i.status}` as TranslationKey)}
                        </span>
                      </div>
                      <p className="text-[12px] text-muted-foreground">{t(i.scopeKey)}</p>
                    </div>
                    <GuardedButton check={can.refreshIntegration(i.id)} size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => feedback(refreshIntegration(i.id))} data-testid={`button-refresh-${i.id}`}>
                      <RefreshCw className={cn('h-3.5 w-3.5', syncing && 'animate-spin')} /> {t('integration.refresh')}
                    </GuardedButton>
                  </div>
                  {i.warningKey && i.status === 'warning' && (
                    <p className="mt-3 flex items-start gap-1.5 rounded-md bg-accent/15 px-2.5 py-1.5 text-[12px] text-foreground/85"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(var(--warn))]" />{t(i.warningKey)}</p>
                  )}
                  <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-border/70 pt-3 text-[12px]">
                    <div><dt className="text-[11px] text-muted-foreground">{t('field.lastSync')}</dt><dd className="tnum mt-0.5 font-medium" key={i.lastSync}><span className="pop inline-block">{fmt.dateTime(i.lastSync)}</span></dd></div>
                    <div><dt className="text-[11px] text-muted-foreground">{t('integration.recordsSynced')}</dt><dd className="tnum mt-0.5 font-medium">{fmt.number(i.recordsSynced)} <span className="font-normal text-muted-foreground">{t(i.recordsSynced === 1 ? (`${i.recordsUnitKey}.one` as TranslationKey) : i.recordsUnitKey)}</span></dd></div>
                  </dl>
                </div>
              );
            })}
          </div>
        </TabsContent>
        <TabsContent value="roles" className="mt-0 space-y-4">
          <p className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/[0.04] px-3 py-2.5 text-[12.5px] font-medium text-primary"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />{t('sod.rule')}</p>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {ROLES.map((r) => (
              <div key={r} className={cn('rounded-lg border bg-card p-3', person.role === r ? 'border-accent ring-1 ring-accent' : 'border-card-border')}>
                <p className="text-[13px] font-semibold">{t(`role.${r}` as TranslationKey)}</p>
                <p className="mt-1 text-[11.5px] leading-snug text-muted-foreground">{t(`roleDesc.${r}` as TranslationKey)}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {people.filter((p) => p.role === r).map((p) => (
                    <span key={p.id} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 py-0.5 pl-0.5 pr-2 text-[11px]">
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[8px] font-bold text-primary-foreground">{p.initials}</span>{p.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <Panel>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-[12.5px]">
                <thead className="bg-muted/50 text-left text-[11px] text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">{t('admin.permission')}</th>
                    {ROLES.map((r) => <th key={r} className={cn('px-3 py-2 font-medium', person.role === r && 'text-foreground')}>{t(`role.${r}` as TranslationKey)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_GROUPS.map((g) => (
                    <Fragment key={g.groupKey}>
                      <tr className="border-t border-border bg-muted/25">
                        <td colSpan={ROLES.length + 1} className="px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">{t(g.groupKey)}</td>
                      </tr>
                      {g.permissions.map((p) => (
                        <tr key={p} className="border-t border-border/60">
                          <td className="px-3 py-2">{t(`perm.${p}` as TranslationKey)}</td>
                          {ROLES.map((r) => <td key={r} className={cn('px-3 py-2', person.role === r && 'bg-accent/10')}><GrantCell grant={PERMISSION_MATRIX[r][p]} /></td>)}
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
