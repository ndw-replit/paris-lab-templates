import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { ArrowUpRight, Database, Sparkles, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Guard } from '@/components/common/guard';
import { InfoRow } from '@/components/common/info-row';
import { PrepControls } from '@/components/common/prep-controls';
import { StatusBadge } from '@/components/common/status-badge';
import { MODULE_IDS } from '@/data/modules';
import type { ModuleId } from '@/data/types';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { updatePreparation } from '@/store/actions';
import { packFor, prospectById, versionsFor } from '@/store/selectors';
import { useAppState } from '@/store/store';
import { CreatePocDialog } from './create-poc-dialog';

export function ProspectSheet({ prospectId, onClose }: { prospectId: string | null; onClose: () => void }) {
  const s = useAppState();
  const { t, fmtDate, configTitle, versionLabel } = useI18n();
  const { can, reason } = usePermissions();
  const { toast } = useToast();
  const p = prospectId ? prospectById(s, prospectId) : undefined;
  const [notes, setNotes] = useState('');
  const [tab, setTab] = useState('requirements');
  const [createOpen, setCreateOpen] = useState(false);
  useEffect(() => {
    if (p) setNotes(p.notes);
  }, [p?.id, p?.notes]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setTab('requirements'), [prospectId]);

  const pack = p ? packFor(s, p.id) : undefined;
  const versions = p ? versionsFor(s, p.id) : [];
  const working = p ? s.working[p.id] : undefined;
  const editable = can('editPreparation');

  return (
    <Sheet open={!!p} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-[520px] overflow-y-auto sm:max-w-[520px]">
        {p && (
          <>
            <SheetHeader className="space-y-1 text-left">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{p.region}</span>
                {pack && <StatusBadge status={pack.status} />}
              </div>
              <SheetTitle className="text-[19px]" data-testid="text-prospect-name">{p.name}</SheetTitle>
              <SheetDescription>{t('pipeline.meetingOn', { date: fmtDate(p.meetingDate) })}</SheetDescription>
            </SheetHeader>
            <Tabs value={tab} onValueChange={setTab} className="mt-5">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="requirements" data-testid="tab-requirements">{t('pipeline.tabRequirements')}</TabsTrigger>
                <TabsTrigger value="preparation" data-testid="tab-preparation">{t('pipeline.tabPreparation')}</TabsTrigger>
              </TabsList>
              <TabsContent value="requirements" className="mt-4 animate-in fade-in-50 slide-in-from-bottom-1 duration-300">
                <div className="rounded-lg border border-accent/60 bg-[hsl(var(--accent-soft))] p-3.5">
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-accent-foreground/70">{t('field.priority')}</div>
                  <p className="mt-1 text-[15px] font-medium leading-snug text-accent-foreground" data-testid="text-priority">{p.priority}</p>
                </div>
                <dl className="mt-4">
                  <InfoRow label={t('field.region')}>{p.region}</InfoRow>
                  <InfoRow label={t('field.meetingDate')}>{fmtDate(p.meetingDate)}</InfoRow>
                  <InfoRow label={t('field.source')}>
                    <span className="inline-flex items-center gap-1.5"><Database className="h-3.5 w-3.5 text-muted-foreground" />{p.source}</span>
                  </InfoRow>
                  <InfoRow label={t('field.contacts')}>
                    <ul className="space-y-1.5">
                      {p.contacts.map((c) => (
                        <li key={c.name} className="flex items-center gap-2">
                          <UserRound className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-medium">{c.name}</span>
                          <span className="text-muted-foreground">· {c.title}</span>
                        </li>
                      ))}
                    </ul>
                  </InfoRow>
                  <InfoRow label={t('field.notes')}><span className="whitespace-pre-wrap">{p.notes}</span></InfoRow>
                </dl>
              </TabsContent>
              <TabsContent value="preparation" className="mt-4 space-y-4 animate-in fade-in-50 slide-in-from-bottom-1 duration-300">
                <PrepControls prospect={p} />
                <div className="space-y-1.5">
                  <Label className="text-[11.5px] text-muted-foreground">{t('field.module')}</Label>
                  <Guard blocked={!editable} reason={reason('editPreparation')}>
                    <div className="w-full">
                      <Select value={p.moduleId} disabled={!editable} onValueChange={(v) => {
                        updatePreparation(p.id, { moduleId: v as ModuleId });
                        toast({ title: t('toast.moduleChosen'), description: `${p.name} · ${t(`module.${v as ModuleId}.name`)}` });
                      }}>
                        <SelectTrigger className="h-8 bg-card text-[12.5px]" data-testid="select-prep-module"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {MODULE_IDS.map((m) => <SelectItem key={m} value={m}>{t(`module.${m}.name`)}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </Guard>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[12px] font-semibold">{t('pipeline.configSummary')}</span>
                    <Link href={`/builder?prospect=${p.id}`} className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline" data-testid="link-builder">
                      {t('pipeline.openBuilder')}<ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  <dl>
                    <InfoRow label={t('field.title')}>{working ? configTitle(working) : '—'}</InfoRow>
                    <InfoRow label={t('field.module')}>{working ? t(`module.${working.moduleId}.name`) : '—'}</InfoRow>
                    <InfoRow label={t('field.widgets')}>{working ? `${Object.values(working.widgets).filter(Boolean).length} / ${Object.keys(working.widgets).length}` : '—'}</InfoRow>
                    <InfoRow label={t('field.steps')}>{working?.steps.length ?? 0}</InfoRow>
                    <InfoRow label={t('field.versions')}>{versions.length ? versions.map((v) => versionLabel(v)).join(' · ') : t('common.none')}</InfoRow>
                  </dl>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[11.5px] text-muted-foreground">{t('field.notes')}</Label>
                  <Guard blocked={!editable} reason={reason('editPreparation')}>
                    <div className="w-full">
                      <Textarea value={notes} disabled={!editable} onChange={(e) => setNotes(e.target.value)} rows={3} className="bg-card text-[12.5px]" data-testid="input-prep-notes" />
                    </div>
                  </Guard>
                  <div className="flex justify-end">
                    <Button size="sm" variant="outline" disabled={!editable || notes === p.notes} data-testid="button-save-notes"
                      onClick={() => {
                        updatePreparation(p.id, { notes });
                        toast({ title: t('toast.notesSaved'), description: p.name });
                      }}
                    >
                      {t('common.saveNotes')}
                    </Button>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-dashed border-primary/30 p-3.5">
                  <div>
                    <div className="text-[12.5px] font-semibold">{t('pipeline.createPocTitle')}</div>
                    <div className="text-[11.5px] text-muted-foreground">{t('pipeline.createPocBody')}</div>
                  </div>
                  <Guard blocked={!can('createPoc')} reason={reason('createPoc')}>
                    <Button size="sm" disabled={!can('createPoc')} onClick={() => setCreateOpen(true)} data-testid="button-create-poc">
                      <Sparkles className="mr-1.5 h-3.5 w-3.5" />{t('pipeline.createPoc')}
                    </Button>
                  </Guard>
                </div>
              </TabsContent>
            </Tabs>
            <CreatePocDialog prospect={p} open={createOpen} onOpenChange={setCreateOpen} />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
