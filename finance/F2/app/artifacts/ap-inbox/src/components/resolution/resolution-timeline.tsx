import { useI18n } from '@/i18n/I18nProvider';
import { useWorkspace } from '@/state/workspace';
import { cn } from '@/lib/utils';
import type { Resolution } from '@/domain/types';

export function ResolutionTimeline({ resolution: r }: { resolution: Resolution }) {
  const { t, fmt } = useI18n();
  const { peopleById } = useWorkspace();
  const items: { label: string; who: string; when: string; tone: string; note?: { label: string; text: string } }[] = [
    { label: t('resolution.created'), who: peopleById[r.createdBy].name, when: r.createdAt, tone: 'bg-muted-foreground/50' },
  ];
  if (r.lastEditedAt !== r.createdAt || r.lastEditedBy !== r.createdBy)
    items.push({ label: t('resolution.edited'), who: peopleById[r.lastEditedBy].name, when: r.lastEditedAt, tone: 'bg-muted-foreground/50' });
  if (r.submittedBy && r.submittedAt) items.push({ label: t('resolution.submitted'), who: peopleById[r.submittedBy].name, when: r.submittedAt, tone: 'bg-accent' });
  if (r.status === 'approved' && r.decidedBy && r.decidedAt)
    items.push({ label: t('resolution.approved'), who: peopleById[r.decidedBy].name, when: r.decidedAt, tone: 'bg-primary', note: r.decisionComment ? { label: t('field.decisionComment'), text: r.decisionComment } : undefined });
  if (r.rejectionReason)
    items.push({ label: t('resolution.rejected'), who: r.decidedBy ? peopleById[r.decidedBy].name : '', when: r.decidedAt ?? r.lastEditedAt, tone: 'bg-destructive', note: { label: t('field.rejectionReason'), text: r.rejectionReason } });
  items.sort((a, b) => a.when.localeCompare(b.when));
  return (
    <section>
      <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">{t('resolution.history')}</h3>
      <ol className="relative ml-1.5 space-y-3 border-l border-border pl-4">
        {items.map((it, i) => (
          <li key={i} className="relative">
            <span className={cn('absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-background', it.tone)} />
            <p className="text-[12.5px]"><span className="font-semibold">{it.label}</span> <span className="text-muted-foreground">{t('common.by', { name: it.who })}</span></p>
            <p className="tnum text-[11px] text-muted-foreground">{fmt.dateTime(it.when)}</p>
            {it.note && (
              <p className="mt-1 rounded-md bg-muted/60 px-2.5 py-1.5 text-[12px]"><span className="font-medium">{it.note.label}:</span> {it.note.text}</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
