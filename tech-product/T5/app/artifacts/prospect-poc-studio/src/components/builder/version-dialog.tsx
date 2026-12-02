import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ModuleScreen } from '@/components/previews/module-screen';
import { TourPlayer } from '@/components/tour/tour-player';
import type { ConfigVersion } from '@/data/types';
import { useI18n } from '@/i18n';
import { personName } from '@/store/selectors';

export function VersionDialog({ version, prospectName, onClose }: { version: ConfigVersion | null; prospectName: string; onClose: () => void }) {
  const { t, versionLabel, fmtDateTime } = useI18n();
  return (
    <Dialog open={!!version} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-[1100px] overflow-y-auto">
        {version && (
          <>
            <DialogHeader>
              <DialogTitle>{prospectName} · {versionLabel(version)}</DialogTitle>
              <DialogDescription>{t('builder.versionMeta', { name: personName(version.createdBy), date: fmtDateTime(version.createdAt) })}</DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="screen">
              <TabsList>
                <TabsTrigger value="screen">{t('builder.tabScreen')}</TabsTrigger>
                <TabsTrigger value="tour">{t('builder.tabTour')}</TabsTrigger>
              </TabsList>
              <TabsContent value="screen" className="mt-3"><ModuleScreen config={version.config} prospectName={prospectName} /></TabsContent>
              <TabsContent value="tour" className="mt-3"><TourPlayer config={version.config} prospectName={prospectName} /></TabsContent>
            </Tabs>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
