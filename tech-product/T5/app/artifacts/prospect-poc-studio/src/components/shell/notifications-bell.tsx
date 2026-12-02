import { useState } from 'react';
import { useLocation } from 'wouter';
import { AlertTriangle, Bell, CalendarClock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useI18n } from '@/i18n';
import { markAllRead, markNotificationRead } from '@/store/actions';
import { useAppState } from '@/store/store';
import { cn } from '@/lib/utils';

export function NotificationsBell() {
  const { notifications } = useAppState();
  const { t, fmtDate, fmtRelative } = useI18n();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" data-testid="button-notifications" className="relative flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label={t('notif.title')}>
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9.5px] font-bold text-accent-foreground ring-2 ring-background" data-testid="badge-unread">
              {unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <span className="text-[13px] font-semibold">{t('notif.title')}</span>
          <Button variant="ghost" size="sm" className="h-7 text-[12px]" disabled={!unread} onClick={() => markAllRead()} data-testid="button-mark-all-read">
            {t('notif.markAll')}
          </Button>
        </div>
        <div className="max-h-[360px] overflow-auto py-1">
          {notifications.length === 0 && <div className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">{t('notif.empty')}</div>}
          {notifications.map((n) => {
            const params = { ...n.params, ...(n.params.date ? { date: fmtDate(n.params.date) } : {}) };
            const Icon = n.tone === 'warning' ? AlertTriangle : CalendarClock;
            return (
              <button
                key={n.id}
                type="button"
                data-testid={`notification-${n.id}`}
                onClick={() => {
                  markNotificationRead(n.id);
                  setOpen(false);
                  navigate(n.href);
                }}
                className="flex w-full gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/70"
              >
                <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full', n.tone === 'warning' ? 'bg-amber-100 text-amber-700' : 'bg-primary/[0.08] text-primary')}>
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block text-[12.5px] leading-snug', !n.read ? 'font-medium text-foreground' : 'text-muted-foreground')}>{t(`notif.${n.key}`, params)}</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">{fmtRelative(n.at)}</span>
                </span>
                {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
