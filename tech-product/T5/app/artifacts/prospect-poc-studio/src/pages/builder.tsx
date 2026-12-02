import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { BookmarkPlus, Library, Lock, MonitorPlay, PanelsTopLeft } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ConfigEditor } from '@/components/builder/config-editor';
import { SaveVersionDialog } from '@/components/builder/save-version-dialog';
import { StepsEditor } from '@/components/builder/steps-editor';
import { VersionDialog } from '@/components/builder/version-dialog';
import { VersionsPanel } from '@/components/builder/versions-panel';
import { Guard } from '@/components/common/guard';
import { PageHeader } from '@/components/common/page-header';
import { Panel } from '@/components/common/panel';
import { ModuleScreen } from '@/components/previews/module-screen';
import { TourPlayer } from '@/components/tour/tour-player';
import { MODULE_IDS } from '@/data/modules';
import type { ConfigVersion, ModuleId } from '@/data/types';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { changeModule, saveAsModuleDefault, saveVersion } from '@/store/actions';
import { packFor, versionsFor } from '@/store/selectors';
import { useAppState } from '@/store/store';

export default function BuilderPage() {
  const s = useAppState();
  const { t } = useI18n();
  const { can, reason } = usePermissions();
  const { toast } = useToast();
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = new URLSearchParams(search);
  const prospectId = params.get('prospect') && s.prospects.some((p) => p.id === params.get('prospect')) ? params.get('prospect')! : s.prospects[0].id;
  const highlightVersion = params.get('version');
  const prospect = s.prospects.find((p) => p.id === prospectId)!;
  const config = s.working[prospectId];
  const versions = useMemo(() => versionsFor(s, prospectId), [s, prospectId]);
  const pack = packFor(s, prospectId);

  const [pendingModule, setPendingModule] = useState<ModuleId | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [viewing, setViewing] = useState<ConfigVersion | null>(null);
  const [tab, setTab] = useState('screen');

  useEffect(() => {
    if (highlightVersion) {
      const v = s.versions.find((x) => x.id === highlightVersion);
      if (v) setViewing(v);
    }
  }, [highlightVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  const canEdit = can('editConfig');
  const editReason = reason('editConfig');
  const nextNumber = Math.max(0, ...versions.map((v) => v.number)) + 1;

  if (!config) return null;

  return (
    <div>
      <PageHeader
        eyebrow={t('builder.eyebrow')}
        title={t('nav.builder')}
        description={t('builder.description')}
        actions={
          <>
            <Guard blocked={!can('maintainModules')} reason={reason('maintainModules')}>
              <Button variant="outline" size="sm" disabled={!can('maintainModules')} data-testid="button-save-module-default"
                onClick={() => {
                  saveAsModuleDefault(prospectId);
                  toast({ title: t('toast.moduleDefaultSaved'), description: t(`module.${config.moduleId}.name`) });
                }}
              >
                <Library className="mr-1.5 h-3.5 w-3.5" />{t('builder.saveAsDefault')}
              </Button>
            </Guard>
            <Guard blocked={!can('saveVersion')} reason={reason('saveVersion')}>
              <Button size="sm" disabled={!can('saveVersion')} onClick={() => setSaveOpen(true)} data-testid="button-save-version">
                <BookmarkPlus className="mr-1.5 h-3.5 w-3.5" />{t('builder.saveVersion')}
              </Button>
            </Guard>
          </>
        }
      />
      {!canEdit && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3.5 py-2 text-[12.5px] text-muted-foreground" data-testid="notice-read-only">
          <Lock className="h-3.5 w-3.5" />{t('builder.readOnly', { reason: editReason })}
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-[330px_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title={t('builder.target')}>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-[11.5px] text-muted-foreground">{t('field.prospect')}</Label>
                <Select value={prospectId} onValueChange={(v) => navigate(`/builder?prospect=${v}`)}>
                  <SelectTrigger className="h-8 bg-card text-[12.5px]" data-testid="select-builder-prospect"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {s.prospects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <p className="text-[11.5px] leading-snug text-muted-foreground" data-testid="text-builder-priority">{prospect.priority}</p>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11.5px] text-muted-foreground">{t('field.module')}</Label>
                <Guard blocked={!canEdit} reason={editReason}>
                  <div className="w-full">
                    <Select value={config.moduleId} disabled={!canEdit} onValueChange={(v) => v !== config.moduleId && setPendingModule(v as ModuleId)}>
                      <SelectTrigger className="h-8 bg-card text-[12.5px]" data-testid="select-builder-module"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {MODULE_IDS.map((m) => <SelectItem key={m} value={m}>{t(`module.${m}.name`)}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </Guard>
              </div>
            </div>
          </Panel>
          <Panel title={t('builder.configuration')}>
            <ConfigEditor prospectId={prospectId} config={config} allowed={canEdit} reason={editReason} />
          </Panel>
          <Panel title={t('builder.tourSteps')} subtitle={t('builder.stepCount', { n: config.steps.length })}>
            <StepsEditor prospectId={prospectId} config={config} allowed={canEdit} reason={editReason} />
          </Panel>
        </div>
        <div className="min-w-0 space-y-4">
          <Panel
            title={t('builder.preview')}
            subtitle={t('builder.previewSub')}
            actions={
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="h-8">
                  <TabsTrigger value="screen" className="h-6 gap-1.5 text-[12px]" data-testid="tab-preview-screen"><PanelsTopLeft className="h-3.5 w-3.5" />{t('builder.tabScreen')}</TabsTrigger>
                  <TabsTrigger value="tour" className="h-6 gap-1.5 text-[12px]" data-testid="tab-preview-tour"><MonitorPlay className="h-3.5 w-3.5" />{t('builder.tabTour')}</TabsTrigger>
                </TabsList>
              </Tabs>
            }
            bodyClassName="bg-muted/30 rounded-b-xl"
          >
            <div key={tab + prospectId} className="animate-in fade-in-50 duration-300">
              {tab === 'screen' ? <ModuleScreen config={config} prospectName={prospect.name} /> : <TourPlayer config={config} prospectName={prospect.name} />}
            </div>
          </Panel>
          <Panel title={t('builder.versions')} subtitle={t('builder.versionsSub', { n: versions.length })}>
            <VersionsPanel versions={versions} highlight={highlightVersion} fixedId={pack?.versionId} onView={setViewing} />
          </Panel>
        </div>
      </div>

      <AlertDialog open={!!pendingModule} onOpenChange={(o) => !o && setPendingModule(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('builder.changeModuleTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingModule && t('builder.changeModuleBody', { module: t(`module.${pendingModule}.name`), prospect: prospect.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction data-testid="button-confirm-module"
              onClick={() => {
                if (!pendingModule) return;
                changeModule(prospectId, pendingModule);
                toast({ title: t('toast.moduleChanged'), description: `${prospect.name} · ${t(`module.${pendingModule}.name`)}` });
                setPendingModule(null);
              }}
            >
              {t('builder.changeModuleConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SaveVersionDialog open={saveOpen} onOpenChange={setSaveOpen} nextNumber={nextNumber}
        onSave={(name) => {
          const n = saveVersion(prospectId, name);
          setSaveOpen(false);
          toast({ title: t('toast.versionSaved', { n }), description: `${prospect.name} · ${name}` });
        }}
      />
      <VersionDialog version={viewing} prospectName={prospect.name} onClose={() => { setViewing(null); if (highlightVersion) navigate(`/builder?prospect=${prospectId}`, { replace: true }); }} />
    </div>
  );
}
