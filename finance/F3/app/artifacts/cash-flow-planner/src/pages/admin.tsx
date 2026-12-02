import { useState, type ComponentType } from 'react';
import { useSearch } from 'wouter';
import { Check as CheckIcon, Minus, RefreshCw } from 'lucide-react';
import { SiGmail, SiReplit, SiXero } from 'react-icons/si';
import { Gate, PageHeader, Pill, report } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PEOPLE } from '@/data/seed';
import { LIMITED_NOTES, PERMISSIONS, PERMISSION_MATRIX, ROLES, canRefreshIntegration } from '@/domain/permissions';
import { formatDateTime, formatInteger } from '@/domain/format';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';
import { refreshIntegration, useCurrentUser, useWorkspace } from '@/state/workspace';
import type { Integration, IntegrationId, PermissionLevel } from '@/domain/types';

const ICONS: Record<IntegrationId, ComponentType<{ className?: string }>> = {
  xero: SiXero,
  gmail: SiGmail,
  m365: ({ className }) => <span className={cn('grid grid-cols-2 gap-[2px]', className)}>{['#F25022', '#7FBA00', '#00A4EF', '#FFB900'].map((c) => <span key={c} style={{ background: c }} className="h-full w-full" />)}</span>,
  replitAi: SiReplit,
};

function IntegrationCard({ integ, index }: { integ: Integration; index: number }) {
  const { t, lang } = useT();
  const user = useCurrentUser();
  const [busy, setBusy] = useState(false);
  const check = canRefreshIntegration(user);
  const Icon = ICONS[integ.id];
  const tone = integ.status === 'connected' ? 'good' : integ.status === 'warning' ? 'bad' : 'warn';
  const refresh = async () => {
    setBusy(true);
    const res = await refreshIntegration(integ.id);
    setBusy(false);
    report(res, 'admin.refreshedOk', { name: integ.name });
  };
  return (
    <div className="rise flex flex-col rounded-lg border border-card-border bg-card" style={{ animationDelay: `${index * 60}ms` }} data-testid={`card-integration-${integ.id}`}>
      <div className="flex items-start gap-3 px-4 pt-4">
        <div className="grid h-9 w-9 place-items-center rounded-md border border-border bg-secondary text-primary"><Icon className="h-4 w-4" /></div>
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold text-primary">{integ.name}</div>
          <div className="text-[12px] text-muted-foreground">{t(integ.purposeKey)}</div>
        </div>
        <Pill tone={tone}>{busy && <RefreshCw className="h-2.5 w-2.5 animate-spin" />}{t(`integration.status.${integ.status}`)}</Pill>
      </div>
      <div className={cn('mx-4 mt-3 rounded px-2.5 py-1.5 text-[11.5px]', integ.status === 'warning' ? 'bg-destructive/5 text-destructive' : 'bg-secondary/60 text-muted-foreground')}>{t(integ.detailKey ?? 'integration.detail.ok')}</div>
      <dl className="grid grid-cols-2 gap-2 px-4 py-3 text-[12px]">
        <div><dt className="label-caps">{t('admin.lastSync')}</dt><dd className="num mt-0.5 text-foreground" data-testid={`text-last-sync-${integ.id}`}>{formatDateTime(integ.lastSync, lang)}</dd></div>
        <div><dt className="label-caps">{t('admin.records')}</dt><dd className="num mt-0.5 text-foreground">{formatInteger(integ.recordsSynced, lang)} {t(integ.recordsUnitKey)}</dd></div>
      </dl>
      <div className="mt-auto border-t border-border px-4 py-2.5">
        <Gate check={check}>
          <Button size="sm" variant="outline" disabled={!check.allowed || busy} onClick={refresh} data-testid={`button-refresh-${integ.id}`}>
            <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} />{busy ? t('admin.refreshing') : t('admin.refresh')}
          </Button>
        </Gate>
      </div>
    </div>
  );
}

function LevelCell({ level, note }: { level: PermissionLevel; note?: number }) {
  const { t } = useT();
  if (level === 'full') return <span className="inline-flex items-center gap-1 text-[hsl(var(--positive))]"><CheckIcon className="h-3.5 w-3.5" />{t('permissionLevel.full')}</span>;
  if (level === 'limited') return <span className="inline-flex items-center gap-1 text-[hsl(36_70%_32%)]">{t('permissionLevel.limited')}{note && <sup className="font-semibold">{note}</sup>}</span>;
  return <span className="inline-flex items-center gap-1 text-muted-foreground/70"><Minus className="h-3 w-3" />{t('permissionLevel.none')}</span>;
}

export default function Admin() {
  const { t } = useT();
  const ws = useWorkspace();
  const search = useSearch();
  const initial = new URLSearchParams(search).get('tab') === 'roles' ? 'roles' : 'integrations';
  const noteKeys = ['permissionNote.whatIf', 'permissionNote.supplierOnly'];
  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader title={t('admin.title')} subtitle={t('admin.subtitle')} />
      <Tabs defaultValue={initial} key={initial}>
        <TabsList>
          <TabsTrigger value="integrations" data-testid="tab-integrations">{t('admin.integrations')}</TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">{t('admin.roles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="mt-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {ws.integrations.map((i, idx) => <IntegrationCard key={i.id} integ={i} index={idx} />)}
          </div>
        </TabsContent>
        <TabsContent value="roles" className="mt-4 space-y-4">
          <div className="overflow-x-auto rounded-lg border border-card-border bg-card">
            <table className="w-full text-[12.5px]" data-testid="table-permissions">
              <thead className="border-b border-border bg-secondary/60 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-semibold">{t('admin.permission')}</th>
                  {ROLES.map((r) => <th key={r} className="px-3 py-2 font-semibold">{t(`role.${r}`)}</th>)}
                </tr>
              </thead>
              <tbody>
                {PERMISSIONS.map((p) => (
                  <tr key={p} className="border-b border-border/60 last:border-0 hover:bg-secondary/30">
                    <td className="px-3 py-1.5 font-medium text-primary">{t(`permission.${p}`)}</td>
                    {ROLES.map((r) => {
                      const nk = LIMITED_NOTES[p]?.[r];
                      return <td key={r} className="px-3 py-1.5"><LevelCell level={PERMISSION_MATRIX[p][r]} note={nk ? noteKeys.indexOf(nk) + 1 : undefined} /></td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="space-y-0.5 border-t border-border px-3 py-2 text-[11.5px] text-muted-foreground">
              {noteKeys.map((k, i) => <div key={k}><sup className="font-semibold">{i + 1}</sup> {t(k)}</div>)}
            </div>
          </div>
          <div>
            <div className="label-caps mb-2">{t('admin.people')}</div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {PEOPLE.map((p, i) => (
                <div key={p.id} className={cn('rise rounded-lg border bg-card px-4 py-3', ws.currentUserId === p.id ? 'border-accent ring-1 ring-accent/50' : 'border-card-border')} style={{ animationDelay: `${i * 50}ms` }} data-testid={`card-person-${p.id}`}>
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-[11px] font-semibold text-accent">{p.initials}</span>
                    <div className="min-w-0"><div className="truncate text-[13px] font-semibold text-primary">{p.name}</div><div className="text-[11.5px] text-muted-foreground">{t(`role.${p.role}`)} · {p.site}</div></div>
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-foreground/80">{t(`roleDesc.${p.role}`)}</p>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
