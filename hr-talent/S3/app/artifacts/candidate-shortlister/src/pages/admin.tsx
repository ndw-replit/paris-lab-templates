import { Check, Database, RefreshCw, ShieldCheck, Sparkles, X } from 'lucide-react';
import { PageHeader, Panel } from '@/components/page-header';
import { GuardedButton } from '@/components/guarded-button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PEOPLE, PERMISSIONS } from '@/data/seed';
import { useI18n } from '@/i18n/i18n';
import { fmtDateTime } from '@/lib/format';
import { can, permissionGate } from '@/lib/permissions';
import { useStore } from '@/store/store';
export default function Admin() {
  const { t, lang } = useI18n();
  const { ws, person, refreshIntegration } = useStore();
  return <>
    <PageHeader eyebrow={t('nav.admin')} title={t('admin.title')} description={t('admin.description')} />
    <Tabs defaultValue="integrations"><TabsList className="mb-5"><TabsTrigger value="integrations" data-testid="tab-integrations">{t('admin.integrations')}</TabsTrigger><TabsTrigger value="roles" data-testid="tab-roles">{t('admin.roles')}</TabsTrigger></TabsList>
      <TabsContent value="integrations">
        <div className="mb-4 flex items-start gap-3 border border-accent/20 bg-accent-soft p-4 text-xs leading-relaxed text-accent"><ShieldCheck className="h-4 w-4 shrink-0" />{t('admin.local')}</div>
        <div className="grid gap-4 md:grid-cols-2">{ws.integrations.map((integration) => <Panel key={integration.id} title={t(`integration.${integration.id}`)} actions={integration.id === 'replit_ai' ? <Sparkles className="h-4 w-4 text-primary" /> : <Database className="h-4 w-4 text-primary" />}>
          <div className="p-4"><p className="mb-4 min-h-5 text-xs text-muted-foreground">{t(`integration.${integration.id}.desc`)}</p>
            <div className="mb-4 flex items-center justify-between"><span className="border bg-success-soft px-2 py-1 text-[10px] text-success">{t(`integration.${integration.status}`)}</span><span className="text-xs font-medium">{t('integration.records', { n: integration.records })}</span></div>
            <div className="flex items-end justify-between gap-2 border-t pt-3"><p className="text-[10px] text-muted-foreground">{t('integration.refreshed')}<span className="mt-1 block text-xs text-foreground">{fmtDateTime(integration.lastSync, lang)}</span></p>
              <GuardedButton size="sm" variant="outline" gate={permissionGate(person, 'refresh_integration')} onClick={() => refreshIntegration(integration.id)} data-testid={`refresh-${integration.id}`}><RefreshCw className="mr-2 h-3 w-3" />{t('integration.refresh')}</GuardedButton>
            </div>
          </div>
        </Panel>)}</div>
      </TabsContent>
      <TabsContent value="roles">
        <Panel title={t('admin.roles')} subtitle={t('admin.sod')}><div className="overflow-x-auto"><table className="desk-table"><thead><tr><th>{t('admin.permission')}</th>{PEOPLE.map((p) => <th key={p.id} className="max-w-[180px] !whitespace-normal"><span className="block font-semibold text-foreground">{p.name}</span><span className="mt-1 block text-[10px] font-normal normal-case">{t(`role.${p.role}`)}</span></th>)}</tr></thead><tbody>
          {PERMISSIONS.map((permission) => <tr key={permission}><td>{t(`perm.${permission}`)}</td>{PEOPLE.map((p) => <td key={p.id}><span className="inline-flex items-center gap-1 text-[10px]">{can(p, permission) ? <Check className="h-4 w-4 text-success" /> : <X className="h-4 w-4 text-muted-foreground" />}<span className="sr-only">{t(can(p, permission) ? 'common.yes' : 'common.no')}</span>{p.id === 'faris' && ['draft_proposal', 'submit_proposal', 'run_ai'].includes(permission) && t('country.Saudi Arabia')}</span></td>)}</tr>)}
        </tbody></table></div></Panel>
      </TabsContent>
    </Tabs>
  </>;
}
