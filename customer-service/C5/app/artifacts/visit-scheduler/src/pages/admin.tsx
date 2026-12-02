import { useState } from 'react';
import { Check, Minus, RefreshCw } from 'lucide-react';
import { SiGmail, SiHubspot, SiSap } from 'react-icons/si';
import { CalendarDays, Sparkles } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useStore } from '@/domain/store';
import { MATRIX, PERM_ORDER, ROLES, roleGate } from '@/domain/permissions';
import type { Integration } from '@/domain/types';
import { fmtStamp, useT } from '@/i18n';
import { GatedButton, Initials, PageHeader, Th } from '@/components/app/common';

const ICONS: Record<string, typeof Sparkles> = { hubspot: SiHubspot as unknown as typeof Sparkles, m365: CalendarDays, sap: SiSap as unknown as typeof Sparkles, gmail: SiGmail as unknown as typeof Sparkles, replit_ai: Sparkles };

function IntegrationCard({ integ, index }: { integ: Integration; index: number }) {
  const t = useT();
  const { person, lang, refreshIntegration } = useStore();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const Icon = ICONS[integ.id] ?? Sparkles;
  const gate = roleGate(person.role, 'refresh');
  const statusStyle =
    integ.status === 'connected'
      ? 'border-success/25 bg-success-soft text-success'
      : integ.status === 'warning'
        ? 'border-warn/30 bg-warn-soft text-warn'
        : 'border-primary/20 bg-primary-soft text-primary';
  return (
    <div className="flex flex-col rounded-lg border border-card-border bg-card shadow-xs rise" style={{ animationDelay: `${index * 40}ms` }} data-testid={`card-integration-${integ.id}`}>
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-accent">
            <Icon className="size-5" />
          </span>
          <div>
            <p className="text-[14px] font-semibold">{integ.name}</p>
            <p className="text-xs text-muted-foreground">{t(integ.purposeKey)}</p>
          </div>
        </div>
        <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium', statusStyle)} data-testid={`status-integration-${integ.id}`}>
          <span className={cn('size-1.5 rounded-full bg-current', (busy || integ.status === 'syncing') && 'animate-pulse')} />
          {busy ? t('int_syncing') : t(`int_${integ.status}`)}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-3 border-t border-border/70 px-4 py-3">
        <div>
          <dt className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">{t('last_sync')}</dt>
          <dd className="num mt-0.5 text-[13px] font-medium" data-testid={`text-last-sync-${integ.id}`}>
            {fmtStamp(lang, integ.lastSync)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">{t('records_synced')}</dt>
          <dd className="num mt-0.5 text-[13px] font-medium" data-testid={`text-records-${integ.id}`}>
            {integ.records}
          </dd>
        </div>
      </dl>
      <div className="mt-auto flex items-end justify-between gap-3 px-4 pb-4">
        <p className={cn('text-xs', integ.status === 'warning' ? 'text-warn' : 'text-muted-foreground')}>{integ.noteKey ? t(integ.noteKey) : ''}</p>
        <GatedButton
          gate={gate}
          size="sm"
          variant="outline"
          disabled={busy}
          data-testid={`button-refresh-${integ.id}`}
          onClick={async () => {
            setBusy(true);
            const ts = await refreshIntegration(integ.id);
            setBusy(false);
            toast({ title: t('toast_refresh', { name: integ.name }), description: t('toast_refresh_d', { time: fmtStamp(lang, ts, true) }) });
          }}
        >
          <RefreshCw className={cn(busy && 'animate-spin')} />
          {busy ? t('refreshing') : t('refresh')}
        </GatedButton>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const t = useT();
  const { ws, person } = useStore();
  return (
    <div>
      <PageHeader title={t('ad_title')} sub={t('ad_sub')} />
      <Tabs defaultValue="integrations">
        <TabsList className="mb-4 bg-muted">
          <TabsTrigger value="integrations" data-testid="tab-integrations">
            {t('tab_integrations')}
          </TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">
            {t('tab_roles')}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="integrations" className="fade">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
            {ws.integrations.map((i, idx) => (
              <IntegrationCard key={i.id} integ={i} index={idx} />
            ))}
          </div>
        </TabsContent>
        <TabsContent value="roles" className="fade">
          <div className="mb-3 grid grid-cols-4 gap-3">
            {ROLES.map((r) => {
              const p = ws.people.find((x) => x.role === r)!;
              return (
                <div key={r} className={cn('rounded-lg border bg-card p-3.5 shadow-xs', p.id === person.id ? 'border-primary/40 ring-2 ring-primary/10' : 'border-card-border')}>
                  <div className="flex items-center gap-2.5">
                    <Initials name={`${p.firstName} ${p.lastName}`} tone={p.id === person.id ? 'accent' : 'primary'} />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold">
                        {p.firstName} {p.lastName}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">{t(`role_${r}`)}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t(`role_${r}_d`)}</p>
                </div>
              );
            })}
          </div>
          <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-xs">
            <table className="w-full text-[13px]" data-testid="table-permissions">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <Th>{t('perm_action')}</Th>
                  {ROLES.map((r) => (
                    <Th key={r} className={cn('text-center', ws.people.find((x) => x.role === r)?.id === person.id && 'bg-accent-soft text-accent-foreground')}>
                      {t(`role_${r}`)}
                    </Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERM_ORDER.map((perm) => (
                  <tr key={perm} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                    <td className="px-3 py-2">{t(`perm_${perm}`)}</td>
                    {ROLES.map((r) => {
                      const ok = MATRIX[perm].includes(r);
                      return (
                        <td key={r} className={cn('px-3 py-2 text-center', ws.people.find((x) => x.role === r)?.id === person.id && 'bg-accent-soft/40')}>
                          {ok ? (
                            <span className="inline-flex size-5 items-center justify-center rounded-full bg-success-soft text-success" aria-label={t('allowed')}>
                              <Check className="size-3" strokeWidth={3} />
                            </span>
                          ) : (
                            <Minus className="mx-auto size-3.5 text-muted-foreground/50" aria-label={t('not_allowed')} />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">{t('matrix_note')}</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
