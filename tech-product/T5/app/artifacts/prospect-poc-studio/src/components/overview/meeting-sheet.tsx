import { Link } from 'wouter';
import { ArrowUpRight } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { InfoRow } from '@/components/common/info-row';
import { PrepControls } from '@/components/common/prep-controls';
import { StatusBadge } from '@/components/common/status-badge';
import { useI18n } from '@/i18n';
import { packFor, prospectById, versionsFor } from '@/store/selectors';
import { useAppState } from '@/store/store';

export function MeetingSheet({ prospectId, onClose }: { prospectId: string | null; onClose: () => void }) {
  const s = useAppState();
  const { t, fmtDate, configTitle, versionLabel } = useI18n();
  const p = prospectId ? prospectById(s, prospectId) : undefined;
  const pack = p ? packFor(s, p.id) : undefined;
  const versions = p ? versionsFor(s, p.id) : [];
  const working = p ? s.working[p.id] : undefined;
  return (
    <Sheet open={!!p} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-[440px] overflow-y-auto sm:max-w-[440px]">
        {p && (
          <>
            <SheetHeader className="space-y-1 text-left">
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{t('overview.meetingSummary')}</div>
              <SheetTitle className="text-[18px]">{p.name}</SheetTitle>
              <SheetDescription>{p.priority}</SheetDescription>
            </SheetHeader>
            <dl className="mt-5">
              <InfoRow label={t('field.meetingDate')}>{fmtDate(p.meetingDate)}</InfoRow>
              <InfoRow label={t('field.region')}>{p.region}</InfoRow>
              <InfoRow label={t('field.module')}>{t(`module.${p.moduleId}.name`)}</InfoRow>
              <InfoRow label={t('field.configuration')}>{working ? configTitle(working) : '—'}</InfoRow>
              <InfoRow label={t('field.latestVersion')}>{versions[0] ? versionLabel(versions[0]) : t('common.none')}</InfoRow>
              <InfoRow label={t('field.status')}>{pack ? <StatusBadge status={pack.status} /> : '—'}</InfoRow>
            </dl>
            <div className="mt-5 rounded-lg border border-border bg-muted/40 p-3.5">
              <div className="mb-3 text-[12px] font-semibold">{t('overview.preparation')}</div>
              <PrepControls prospect={p} />
            </div>
            <Button asChild className="mt-5 w-full" data-testid="link-open-builder">
              <Link href={`/builder?prospect=${p.id}`} onClick={onClose}>
                {t('overview.openInBuilder')}<ArrowUpRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
