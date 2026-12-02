import { Mail, Paperclip } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/I18nProvider';
import { useWorkspace } from '@/state/workspace';
import { emailsFor } from '@/domain/selectors';

export function MailList({ invoiceKey, compact = false }: { invoiceKey: string; compact?: boolean }) {
  const { t, fmt } = useI18n();
  const { data } = useWorkspace();
  const emails = emailsFor(data, invoiceKey);
  if (emails.length === 0) return <EmptyState icon={Mail} title={t('mail.empty')} />;
  return (
    <ul className="space-y-3">
      {emails.map((e) => (
        <li key={e.id} className={cn('rounded-lg border bg-card', e.mailbox === 'internal' ? 'border-accent/60' : 'border-border')}>
          <div className="flex items-start justify-between gap-2 border-b border-border/60 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">{e.subject}</p>
              <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                {t('mail.from')} {e.fromName} &lt;{e.from}&gt; · {t('mail.to')} {e.toName} &lt;{e.to}&gt;
              </p>
            </div>
            <div className="shrink-0 text-right">
              <span className={cn('inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide', e.mailbox === 'internal' ? 'bg-accent/30 text-accent-foreground' : 'bg-primary/10 text-primary')}>
                {e.mailbox === 'internal' ? t('mail.internal') : t('mail.ap')}
              </span>
              <p className="tnum mt-1 text-[10.5px] text-muted-foreground">{fmt.dateTime(e.date)}</p>
            </div>
          </div>
          <p className={cn('whitespace-pre-line px-3 py-2.5 leading-relaxed text-foreground/85', compact ? 'text-[12px]' : 'text-[12.5px]')}>{e.body}</p>
          {e.attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 px-3 pb-2.5">
              {e.attachments.map((a) => (
                <span key={a} className="inline-flex items-center gap-1 rounded border border-border bg-muted/50 px-1.5 py-0.5 text-[11px]"><Paperclip className="h-3 w-3" />{a}</span>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
