import { useState } from 'react';
import { Link, useParams } from 'wouter';
import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, Lock, MonitorPlay } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState } from '@/components/common/empty-state';
import { Guard } from '@/components/common/guard';
import { StatusBadge } from '@/components/common/status-badge';
import { ReviewTab } from '@/components/packs/review-tab';
import { TalkTrackTab } from '@/components/packs/talk-track-tab';
import { TourTab } from '@/components/packs/tour-tab';
import { WalkthroughOverlay } from '@/components/tour/walkthrough-overlay';
import { useI18n } from '@/i18n';
import { isLocked, lockReason } from '@/lib/pack-rules';
import { usePermissions } from '@/lib/permissions';
import { versionById } from '@/store/selectors';
import { useAppState } from '@/store/store';

export default function PackDetailPage() {
  const { id } = useParams<{ id: string }>();
  const s = useAppState();
  const i18n = useI18n();
  const { t, fmtDate, versionLabel } = i18n;
  const { can, reason } = usePermissions();
  const [tab, setTab] = useState('tour');
  const [presenting, setPresenting] = useState(false);
  const pack = s.packs.find((p) => p.id === id);
  if (!pack) {
    return <EmptyState icon={Lock} title={t('packs.notFound')} action={<Button asChild size="sm" variant="outline"><Link href="/packs">{t('packs.back')}</Link></Button>} />;
  }
  const prospect = s.prospects.find((p) => p.id === pack.prospectId)!;
  const fixed = versionById(s, pack.versionId);
  const startBlock = !can('startWalkthrough') ? reason('startWalkthrough') : pack.status !== 'approved' ? t('walkthrough.onlyApproved', { status: t(`status.${pack.status}`) }) : !fixed ? t('pack.missingVersion') : null;

  return (
    <div>
      <Link href="/packs" className="mb-3 inline-flex items-center gap-1 text-[12px] font-medium text-muted-foreground hover:text-foreground" data-testid="link-back-packs">
        <ArrowLeft className="h-3.5 w-3.5" />{t('nav.packs')}
      </Link>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4 rounded-xl border border-card-border bg-card p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[20px] font-semibold tracking-tight" data-testid="text-pack-title">{prospect.name}</h1>
            <StatusBadge status={pack.status} />
            {isLocked(pack) && <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground"><Lock className="h-3 w-3" />{lockReason(pack, i18n)}</span>}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
            <span>{t('field.meetingDate')}: <b className="font-medium text-foreground">{fmtDate(prospect.meetingDate)}</b></span>
            <span>{t('field.version')}: <b className="font-medium text-foreground">{fixed ? versionLabel(fixed) : t('pack.noVersion')}</b></span>
            <span>{t('field.module')}: <b className="font-medium text-foreground">{t(`module.${prospect.moduleId}.name`)}</b></span>
            <span className="max-w-[420px] truncate">{t('field.priority')}: <b className="font-medium text-foreground">{prospect.priority}</b></span>
          </div>
        </div>
        <Guard blocked={!!startBlock} reason={startBlock ?? undefined}>
          <Button disabled={!!startBlock} onClick={() => setPresenting(true)} data-testid="button-start-walkthrough" className="bg-primary">
            <MonitorPlay className="mr-1.5 h-4 w-4" />{t('walkthrough.start')}
          </Button>
        </Guard>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="tour" data-testid="tab-tour">{t('pack.tabTour')}</TabsTrigger>
          <TabsTrigger value="talk" data-testid="tab-talk">{t('pack.tabTalk')}</TabsTrigger>
          <TabsTrigger value="review" data-testid="tab-review">{t('pack.tabReview')}</TabsTrigger>
        </TabsList>
        <TabsContent value="tour" className="animate-in fade-in-50 slide-in-from-bottom-1 duration-300"><TourTab pack={pack} prospect={prospect} /></TabsContent>
        <TabsContent value="talk" className="animate-in fade-in-50 slide-in-from-bottom-1 duration-300"><TalkTrackTab pack={pack} prospect={prospect} /></TabsContent>
        <TabsContent value="review" className="animate-in fade-in-50 slide-in-from-bottom-1 duration-300"><ReviewTab pack={pack} prospect={prospect} /></TabsContent>
      </Tabs>
      <AnimatePresence>
        {presenting && fixed && <WalkthroughOverlay config={fixed.config} prospectName={prospect.name} versionLabel={versionLabel(fixed)} onExit={() => setPresenting(false)} />}
      </AnimatePresence>
    </div>
  );
}
