import { ChevronLeft, ChevronRight, MapPin, Inbox } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MustHaveBadge, RecBadge, StatusBadge } from '@/components/badges';
import { EvidenceTab } from '@/components/evidence-tab';
import { AssessmentTab } from '@/components/assessment-tab';
import { DecisionPanel } from '@/components/decision-panel';
import { useI18n } from '@/i18n/i18n';
import { evaluate } from '@/lib/criteria';
import { fmtDate } from '@/lib/format';
import { useStore, type DrawerTab } from '@/store/store';

export function ApplicationDrawer() {
  const { t, lang } = useI18n();
  const { drawer, closeDrawer, setDrawerTab, appById, ws, openApp, applications } = useStore();
  const app = drawer.appId ? appById(drawer.appId) : undefined;
  const decision = app ? ws.decisions[app.id] : undefined;
  const idx = app ? applications.findIndex((a) => a.id === app.id) : -1;
  const ev = app ? evaluate(app) : null;
  const notesCount = app ? ws.notes.filter((n) => n.appId === app.id).length : 0;

  return (
    <Sheet open={!!app} onOpenChange={(o) => !o && closeDrawer()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 border-l border-border bg-background p-0 sm:max-w-[780px]" data-testid="drawer-application">
        {app && decision && ev && (
          <>
            <div className="border-b border-border bg-card px-6 pb-0 pt-5">
              <div className="flex items-start justify-between gap-4 pr-8">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary-foreground" data-testid="text-drawer-id">
                      {app.id}
                    </span>
                    <RecBadge rec={decision.recommendation} />
                    <StatusBadge status={decision.status} />
                  </div>
                  <SheetTitle className="mt-2 text-[19px] font-semibold tracking-tight" data-testid="text-drawer-candidate">
                    {app.candidate}
                  </SheetTitle>
                  <SheetDescription className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {app.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Inbox className="h-3 w-3" />
                      {t('drawer.received', { date: fmtDate(app.receivedDate, lang), source: app.source })}
                    </span>
                    <MustHaveBadge met={ev.mustHavesMet} missed={ev.missedMustHaves.length} />
                  </SheetDescription>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    disabled={idx <= 0}
                    onClick={() => openApp(applications[idx - 1].id, drawer.tab)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                    aria-label={t('drawer.prev')}
                    data-testid="button-drawer-prev"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="w-12 text-center font-mono text-[10.5px] text-muted-foreground tabular">
                    {idx + 1}/{applications.length}
                  </span>
                  <button
                    disabled={idx >= applications.length - 1}
                    onClick={() => openApp(applications[idx + 1].id, drawer.tab)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                    aria-label={t('drawer.next')}
                    data-testid="button-drawer-next"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <Tabs value={drawer.tab} onValueChange={(v) => setDrawerTab(v as DrawerTab)}>
                <TabsList className="mt-4 h-auto gap-5 rounded-none bg-transparent p-0">
                  {(['evidence', 'assessment', 'decision'] as const).map((tab) => (
                    <TabsTrigger
                      key={tab}
                      value={tab}
                      data-testid={`tab-${tab}`}
                      className="relative rounded-none border-b-2 border-transparent px-0 pb-2.5 pt-0 text-[13px] font-medium text-muted-foreground shadow-none transition-colors data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
                    >
                      {t(`drawer.tab.${tab}`)}
                      {tab === 'evidence' && notesCount > 0 && (
                        <span className="ml-1.5 rounded-full bg-secondary px-1.5 text-[10px] text-primary tabular">{notesCount}</span>
                      )}
                      {tab === 'decision' && decision.status === 'submitted' && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-warning" />}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <Tabs value={drawer.tab}>
                <TabsContent value="evidence" className="mt-0 rise-in">
                  <EvidenceTab app={app} />
                </TabsContent>
                <TabsContent value="assessment" className="mt-0 rise-in">
                  <AssessmentTab key={`${app.id}-${decision.status}-${decision.lastEditedAt}`} app={app} decision={decision} />
                </TabsContent>
                <TabsContent value="decision" className="mt-0 rise-in">
                  <DecisionPanel key={`${app.id}-${decision.status}-${decision.lastEditedAt}`} app={app} decision={decision} />
                </TabsContent>
              </Tabs>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
