import { useLocation } from 'wouter';
import { AlertTriangle, Bell, CalendarClock, Download, TrendingDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useI18n } from '@/i18n/use-i18n';
import type { NotificationKey } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useWorkspace } from '@/store/workspace';
import { EmptyState } from './empty-state';

const icons: Record<NotificationKey, typeof Bell> = { threshold: TrendingDown, due: CalendarClock, gscWarning: AlertTriangle, gaImport: Download };

export function Notifications() {
  const { data, markNotification, markAllNotifications } = useWorkspace();
  const { t, dateTime } = useI18n();
  const [, setLocation] = useLocation();
  const unread = data.notifications.filter((n) => !n.read).length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" data-testid="button-notifications" aria-label={t('notif.title')}
          className="relative flex h-8 w-8 items-center justify-center rounded-md text-sidebar-foreground/80 transition hover:bg-white/10 hover:text-white">
          <Bell className="h-4 w-4" />
          {unread > 0 && <span className="absolute right-1 top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-foreground">{unread}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2.5">
          <div>
            <p className="text-[13px] font-semibold">{t('notif.title')}</p>
            <p className="text-[11px] text-muted-foreground">{t('notif.unread', { n: unread })}</p>
          </div>
          <button type="button" disabled={!unread} onClick={markAllNotifications} data-testid="button-mark-all-read"
            className="text-xs font-medium text-primary hover:underline disabled:opacity-40 disabled:no-underline">{t('notif.markAll')}</button>
        </div>
        {data.notifications.length === 0 ? <EmptyState icon={Bell} title={t('notif.empty')} /> : (
          <ul className="max-h-[360px] overflow-auto py-1">
            {data.notifications.map((n) => {
              const Icon = icons[n.key];
              return (
                <li key={n.id}>
                  <button type="button" data-testid={`notification-${n.id}`}
                    onClick={() => { markNotification(n.id); setLocation(n.href); }}
                    className={cn('flex w-full gap-3 px-3 py-2.5 text-left transition hover:bg-muted', !n.read && 'bg-[hsl(var(--accent-soft))]/50')}>
                    <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md', n.key === 'gscWarning' ? 'bg-[hsl(var(--accent-soft))] text-[hsl(var(--warning))]' : 'bg-[hsl(var(--primary-soft))] text-primary')}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-[12.5px] leading-snug', !n.read && 'font-medium')}>{t(`notif.${n.key}`)}</span>
                      <span className="mt-0.5 block text-[11px] text-muted-foreground">{dateTime(n.at)}</span>
                    </span>
                    {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
