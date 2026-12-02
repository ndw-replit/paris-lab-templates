import { useLocation } from 'wouter';
import { Bell, CheckCheck } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import { useWorkspace } from '@/state/workspace';
import { EmptyState } from '@/components/empty-state';
import type { NotificationItem } from '@/domain/types';

export function NotificationsMenu() {
  const { t, fmt } = useI18n();
  const { data, unreadCount, peopleById, markNotificationRead, markAllNotificationsRead } = useWorkspace();
  const [, navigate] = useLocation();

  const text = (n: NotificationItem) =>
    t(n.key, {
      person: n.params.person ? peopleById[n.params.person]?.name ?? '' : '',
      invoice: n.params.invoiceKey ? n.params.invoiceKey.split('|')[0] : '',
      count: n.params.count ?? 0,
      system: n.params.system ?? '',
    });

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" data-testid="button-notifications" aria-label={t('header.notifications')} className="relative flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="tnum absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground ring-2 ring-background">
              {unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className="text-[13px] font-semibold">{t('header.notifications')}</span>
          <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" disabled={unreadCount === 0} onClick={markAllNotificationsRead} data-testid="button-mark-all-read">
            <CheckCheck className="h-3.5 w-3.5" />
            {t('header.markAllRead')}
          </Button>
        </div>
        {data.notifications.length === 0 ? (
          <EmptyState icon={Bell} title={t('header.notificationsEmpty')} className="py-8" />
        ) : (
          <ul className="max-h-[380px] overflow-y-auto">
            {data.notifications.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  data-testid={`notification-${n.id}`}
                  onClick={() => {
                    markNotificationRead(n.id);
                    if (n.href) navigate(n.href);
                  }}
                  className={cn('flex w-full gap-2.5 border-b border-border/60 px-3 py-2.5 text-left transition-colors hover:bg-muted/70', !n.read && 'bg-accent/10')}
                >
                  <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent')} />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-[12.5px] leading-snug', !n.read && 'font-medium')}>{text(n)}</span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{fmt.dateTime(n.ts)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
